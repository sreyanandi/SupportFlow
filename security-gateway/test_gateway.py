import tempfile,unittest
import httpx
from fastapi.testclient import TestClient
from gateway import create_app,Registry,Problem
A='SF-AAAAAAAAAAAAAAAA'; B='SF-BBBBBBBBBBBBBBBB'; OLD='SF-0123456789ABCDEF'
class GatewayTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.registry=Registry(self.tmp.name+'/ownership.sqlite','test|crm'); self.calls=[]
        self.registry.register('alice',A); self.registry.register('bob',B)
        def verify(token):
            if token not in ('alice','bob','staff'): raise Problem(401,'Invalid token.')
            return {'uid':token,'supportflowRole':'agent' if token=='staff' else 'customer'}
        def fake(request):
            self.calls.append(request); path=request.url.path
            if path.endswith('/tickets') and request.method=='POST': return httpx.Response(201,json={'id':'SF-CCCCCCCCCCCCCCCC','processingMode':'live','salesforceCaseId':'fake'})
            if path.endswith('/tickets'): return httpx.Response(200,json={'items':[{'id':A},{'id':B},{'id':OLD}]})
            if path.endswith('/events'): return httpx.Response(503,json={'message':'private details'})
            return httpx.Response(200,json={'id':path.split('/')[-1],'category':'Billing','priority':'High','department':'Billing Team','createdAt':'2026-12-07T00:00:00Z'})
        self.up=httpx.AsyncClient(transport=httpx.MockTransport(fake))
        self.client=TestClient(create_app(verify,self.registry,self.up,'c'*32,'a'*32)); self.client.__enter__()
    def tearDown(self): self.client.__exit__(None,None,None); self.tmp.cleanup()
    def h(self,user): return {'Authorization':'Bearer '+user}
    def get(self,path,user): return self.client.get('/api/v1/'+path,headers=self.h(user))
    def test_unauthenticated(self): self.assertEqual(self.client.get('/api/v1/tickets').status_code,401); self.assertEqual(self.calls,[])
    def test_invalid_token(self): self.assertEqual(self.get('tickets','forged').status_code,401)
    def test_isolation(self):
        for suffix in ('','/events','/messages'): self.assertEqual(self.get('tickets/'+B+suffix,'alice').status_code,404)
        self.assertEqual(self.get('tickets/'+OLD,'alice').status_code,404); self.assertEqual(self.calls,[])
    def test_customer_list(self): self.assertEqual([x['id'] for x in self.get('tickets','alice').json()['items']],[A]); self.assertEqual(len(self.calls),1)
    def test_agent_list(self): self.assertEqual(len(self.get('tickets','staff').json()['items']),3); self.assertEqual(self.calls[-1].headers['Authorization'],'Bearer '+'a'*32)
    def test_role(self):
        self.assertEqual(self.get('analytics','alice').status_code,403)
        self.assertEqual(self.client.patch('/api/v1/tickets/'+A+'/status',headers=self.h('alice'),json={'status':'Closed'}).status_code,403)
        self.assertEqual(self.calls,[])
    def test_private_not_forwarded(self): self.assertEqual(self.get('internal/outbox','staff').status_code,404); self.assertEqual(self.calls,[])
    def test_create_binding_and_key(self):
        h={**self.h('alice'),'Idempotency-Key':'test-key-001'}
        r=self.client.post('/api/v1/tickets',headers=h,json={'complaint':'A fictional billing complaint for testing.'})
        self.assertEqual(r.status_code,201); self.assertTrue(self.registry.owns('alice',r.json()['id'])); self.assertFalse(self.registry.owns('bob',r.json()['id']))
        self.assertNotEqual(self.calls[-1].headers['Idempotency-Key'],'test-key-001'); self.assertEqual(self.calls[-1].headers['Authorization'],'Bearer '+'c'*32)
        self.assertEqual(self.client.post('/api/v1/tickets',headers={**h,**self.h('bob')},json={'complaint':'A fictional billing complaint for testing.'}).status_code,409)
    def test_role_injection(self): self.assertEqual(self.client.post('/api/v1/tickets',headers={**self.h('alice'),'Idempotency-Key':'test-key-001'},json={'complaint':'hello','role':'agent'}).status_code,400); self.assertEqual(self.calls,[])
    def test_503(self):
        r=self.get('tickets/'+A+'/events','alice'); self.assertEqual(r.status_code,503); self.assertNotIn('private details',r.text)
    def test_restart_scope(self):
        self.assertTrue(Registry(self.registry.path,'test|crm').owns('alice',A))
        with self.assertRaises(RuntimeError): Registry(self.registry.path,'other|crm')
if __name__=='__main__': unittest.main()
