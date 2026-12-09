import unittest
from fastapi.testclient import TestClient
from app import app, rule_classify, TARGETS, DEPARTMENTS, classify

class Tests(unittest.TestCase):
    def setUp(self): self.client = TestClient(app)
    def test_health(self): self.assertEqual(self.client.get('/health').json()['status'], 'UP')
    def test_original_sample(self):
        r = self.client.post('/classify', json={'complaint':'I was charged twice for my subscription. Please refund the duplicate payment.'})
        self.assertEqual(r.status_code, 200)
        x = r.json()
        self.assertEqual((x['category'],x['priority'],x['department'],x['resolutionHours']),('Billing','High','Billing Team',8))
    def test_security_floor(self):
        x = classify('My account was hacked and an unauthorized transaction appeared.')
        self.assertEqual((x['category'],x['priority'],x['resolutionHours']),('Security','Critical',2))
    def test_invalid(self):
        for t in ['short', 'aaaaaaaa aaaaaaaa aaaaaaaa', 'a '*501]:
            self.assertEqual(self.client.post('/classify',json={'complaint':t}).status_code,422)
        self.assertEqual(self.client.post('/classify',json={'complaint':'Please return my duplicate payment','priority':'Low'}).status_code,422)
    def test_contract_and_floor(self):
        for text in ['The merchandise never reached my home','I would like to know more about your company','My account is locked and I cannot log in','The screen turns blank after clicking save','I am disappointed about the delayed parcel']:
            x=classify(text); basec,basep=rule_classify(text)
            self.assertEqual(x['department'],DEPARTMENTS[x['category']]); self.assertEqual(x['resolutionHours'],TARGETS[x['priority']]); self.assertLessEqual(x['resolutionHours'],TARGETS[basep]); self.assertIn(x['classificationMode'],('ml','rule-based')); self.assertIn(x['sentiment'],('positive','negative','neutral','uncertain'))
            if basec != 'General Inquiry': self.assertEqual(x['category'],basec)
    def test_ml_on_training_text(self):
        x=classify('The merchandise never reached my home')
        self.assertEqual(x['category'],'Delivery'); self.assertEqual(x['classificationMode'],'ml')

if __name__=='__main__': unittest.main()
