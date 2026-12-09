import os, tempfile, unittest, json
from pathlib import Path
import httpx
from fastapi.testclient import TestClient
from hardened_pilot import load_pilot, Limits, HardenedPilot
from ops_check import summarize

class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.root=Path(self.tmp.name); (self.root/'index.html').write_text('original station');(self.root/'pixel.svg').write_text('<svg/>');self.events=[];self.calls=[];self.now=0
        def handler(req):
            self.calls.append(req); return httpx.Response(200 if 'authorization' in req.headers else 401,json={'code':'MOCK','correlationId':'upstream-id'})
        mod=load_pilot(os.getenv('SF_PILOT_FILE',str(Path(__file__).resolve().parents[1]/'release-v1-live'/'pilot.py')))
        self.limits=Limits(3,2,2,lambda:self.now);self.client=TestClient(HardenedPilot(mod.create_app(self.root,httpx.MockTransport(handler)),self.events.append,self.limits));self.client.__enter__()
    def tearDown(self): self.client.__exit__(None,None,None); self.tmp.cleanup()
    def test_routes(self):
        for path in ('/','/archive','/integration','/communication','/mission-control','/ticket/SF-AAAAAAAAAAAAAAAA','/pixel.svg'): self.assertEqual(self.client.get(path).status_code,200)
        self.assertFalse(self.events)
    def test_read_limit(self):
        for _ in range(3): self.assertEqual(self.client.get('/api/v1/tickets').status_code,401)
        r=self.client.get('/api/v1/tickets',headers={'X-Forwarded-For':'different'});self.assertEqual(r.status_code,429);self.assertIn('Retry-After',r.headers);self.assertEqual(len(self.calls),3)
        self.now=60;self.assertEqual(self.client.get('/api/v1/tickets').status_code,401)
    def test_write_limit(self):
        for _ in range(2): self.assertEqual(self.client.post('/api/v1/tickets',headers={'Authorization':'Bearer mock','Idempotency-Key':'same-key'},json={'complaint':'fictional'}).status_code,200)
        self.assertEqual(self.client.post('/api/v1/tickets',json={}).status_code,429);self.assertEqual(len(self.calls),2);self.assertEqual(self.calls[0].headers['idempotency-key'],'same-key');self.assertEqual(self.client.get('/api/v1/tickets').status_code,401)
    def test_trace_redaction(self):
        r=self.client.get('/api/v1/tickets/SF-AAAAAAAAAAAAAAAA/messages?q=private-complaint',headers={'Authorization':'Bearer secret-token','X-Request-ID':'fake-id'});self.assertEqual(r.json()['correlationId'],'upstream-id');self.assertEqual(r.headers['x-request-id'],self.events[-1]['requestId']);self.assertNotEqual(r.headers['x-request-id'],'fake-id');self.assertEqual(self.events[-1]['route'],'ticket/messages')
        for s in ('SF-AAAAAAAAAAAAAAAA','private-complaint','secret-token','fake-id'):self.assertNotIn(s,json.dumps(self.events))
    def test_concurrency(self):
        self.assertIsNone(self.limits.acquire('GET'));self.assertIsNone(self.limits.acquire('GET'));self.assertEqual(self.client.get('/api/v1/tickets').status_code,429);self.limits.release();self.limits.release();self.assertEqual(self.client.get('/api/v1/tickets').status_code,401);self.assertEqual(self.limits.active,0)
    def test_controls_retained(self):
        self.assertEqual(self.client.get('/api/v1/internal/outbox').status_code,404);self.assertEqual(self.client.post('/api/v1/tickets',headers={'Origin':'https://evil.invalid'},json={}).status_code,403);self.assertEqual(self.client.post('/api/v1/tickets',content='x'*33000).status_code,413);self.assertFalse(self.calls)
    def test_host(self): self.assertEqual(self.client.get('/',headers={'Host':'evil.invalid'}).status_code,400)
    def test_report(self):
        f=self.root/'requests.jsonl';f.write_text('{"status":200,"durationMs":1}\n{"status":503,"durationMs":20}\n{"status":429,"durationMs":2}\npartial');s=summarize(f);self.assertEqual((s['sample'],s['http5xx'],s['rateLimited'],s['p95Ms'],s['invalidLines']),(3,1,1,20,1))
    def test_hash_guard(self):
        f=self.root/'pilot.py';f.write_text('raise RuntimeError("not executed")');self.assertRaises(RuntimeError,load_pilot,f)
if __name__=='__main__': unittest.main()
