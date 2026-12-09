import json
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix
from app import new_model, rows
from dataset import CATEGORY, PRIORITY, SENTIMENT

report = {'warning': 'Small manually authored synthetic dataset. Split performance is not real-world accuracy. No actual customer records.', 'randomSeed':42, 'tasks':{}}
for name, data in [('category', CATEGORY), ('priority', PRIORITY), ('sentiment', SENTIMENT)]:
    X, y = rows(data)
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)
    model = new_model().fit(Xtr, ytr)
    pred = model.predict(Xte)
    labels = sorted(data)
    report['tasks'][name] = dict(total=len(X), train=len(Xtr), test=len(Xte), accuracy=accuracy_score(yte,pred), macroF1=f1_score(yte,pred,average='macro',zero_division=0), labels=labels, confusionMatrix=confusion_matrix(yte,pred,labels=labels).tolist(), classificationReport=classification_report(yte,pred,labels=labels,zero_division=0,output_dict=True))
print(json.dumps(report, indent=2))
