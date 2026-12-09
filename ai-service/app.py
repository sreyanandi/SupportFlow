"""Local-only SupportFlow classifier. No remote API, logging of complaints or Salesforce writes."""
import json
import re
from pathlib import Path
from functools import lru_cache
from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from dataset import CATEGORY, PRIORITY, SENTIMENT

ROOT = Path(__file__).resolve().parent
RULES = json.loads((ROOT / 'rules.json').read_text(encoding='utf-8'))
TARGETS = RULES['targets']
DEPARTMENTS = {r['category']: r['department'] for r in RULES['rules']}
DEPARTMENTS['General Inquiry'] = 'Customer Support'
VERSION = 'supportflow-tfidf-lr-1'
THRESHOLD = 0.55

def normalize(text):
    return ' '.join(''.join(c if c.isalnum() or c.isspace() else ' ' for c in text.lower()).split())

def has_word(text, keyword):
    return f' {keyword} ' in f' {text} '

def rule_classify(complaint):
    text = normalize(complaint)
    rules = RULES['rules']
    security = any(has_word(text, k) for k in rules[0]['keywords'])
    scores = [sum(len(k.split()) for k in r['keywords'] if has_word(text, k)) for r in rules[1:]]
    category = 'Security' if security else rules[1 + scores.index(max(scores))]['category'] if max(scores) > 0 else 'General Inquiry'
    if security or any(has_word(text, k) for k in RULES['criticalWords']):
        priority = 'Critical'
    elif any(has_word(text, k) for k in RULES['highWords']):
        priority = 'High'
    else:
        priority = 'Low' if category == 'General Inquiry' else 'Medium'
    return category, priority

def rows(data):
    pairs = [(text, label) for label, lines in data.items() for text in lines.splitlines() if text.strip()]
    return [p[0] for p in pairs], [p[1] for p in pairs]

def new_model():
    return make_pipeline(TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True), LogisticRegression(C=8, max_iter=1000, random_state=42))

@lru_cache(maxsize=1)
def models():
    return {name: new_model().fit(*rows(data)) for name, data in [('category', CATEGORY), ('priority', PRIORITY), ('sentiment', SENTIMENT)]}

def predict(model, text):
    probs = model.predict_proba([text])[0]
    i = int(probs.argmax())
    return str(model.classes_[i]), float(probs[i])

class Complaint(BaseModel):
    model_config = ConfigDict(extra='forbid')
    complaint: str = Field(min_length=15, max_length=1000)

    @field_validator('complaint')
    @classmethod
    def valid(cls, value):
        value = value.strip()
        words = re.findall(r'[^\W\d_]+', value.lower(), flags=re.UNICODE)
        if len(value) < 15 or len(words) < 3 or len(set(words)) < 2:
            raise ValueError('Complaint requires 15–1000 characters, three words and two distinct words.')
        return value

def classify(text):
    m = models()
    base_category, base_priority = rule_classify(text)
    pc, cc = predict(m['category'], text)
    pp, cp = predict(m['priority'], text)
    sentiment, cs = predict(m['sentiment'], text)
    category, priority = base_category, base_priority
    used = False
    # Never override existing security or specific deterministic routing with a conflicting prediction.
    if cc >= THRESHOLD and (pc == base_category or base_category == 'General Inquiry'):
        category = pc
        used = True
    if category == 'Security':
        priority = 'Critical'
    elif category != 'General Inquiry' and priority == 'Low':
        priority = 'Medium'
    # An ML prediction may raise urgency, never reduce the previous rule-based urgency.
    if cp >= THRESHOLD and TARGETS[pp] < TARGETS[priority]:
        priority = pp
        used = True
    return {'category': category, 'department': DEPARTMENTS[category], 'priority': priority,
            'resolutionHours': TARGETS[priority], 'escalationRequired': priority in ('Critical', 'High'),
            'classificationMode': 'ml' if used else 'rule-based', 'modelVersion': VERSION,
            'sentiment': sentiment if cs >= THRESHOLD else 'uncertain',
            'predictions': {'category': pc, 'categoryConfidence': round(cc, 4), 'priority': pp,
                            'priorityConfidence': round(cp, 4), 'sentiment': sentiment, 'sentimentConfidence': round(cs, 4)},
            'datasetType': 'synthetic-demo'}

app = FastAPI(title='SupportFlow Intelligence Service', version='1.0')

@app.get('/health')
def health():
    models()
    return {'status': 'UP', 'service': 'SupportFlow Intelligence', 'modelVersion': VERSION, 'datasetType': 'synthetic-demo'}

@app.post('/classify')
def classify_endpoint(request: Complaint):
    return classify(request.complaint)
