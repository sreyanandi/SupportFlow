import tempfile,unittest,sys
from pathlib import Path
import httpx
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from pilot import create_app
class PilotTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();root=Path(self.tmp.name);(root/'index.html').write_text('<html>original station</html>');(root/'pixel.svg').write_text('<svg/>');self.calls=[]
  def handler(request):
   self.calls.append(request);return httpx.Response(401 if 'authorization' not in request.headers else 200,json={'code':'TEST'})
  self.client=TestClient(create_app(root,httpx.MockTransport(handler)));self.client.__enter__()
 def tearDown(self):self.client.__exit__(None,None,None);self.tmp.cleanup()
 def test_routes(self):
  for path in ['','archive','integration','communication','mission-control','ticket/SF-AAAAAAAAAAAAAAAA']:self.assertEqual(self.client.get('/'+path).status_code,200)
 def test_static(self): self.assertEqual(self.client.get('/pixel.svg').text,'<svg/>');self.assertEqual(self.client.get('/assets/missing.js').status_code,404)
 def test_auth_passthrough(self): self.assertEqual(self.client.get('/api/v1/tickets').status_code,401);self.assertEqual(self.client.get('/api/v1/tickets',headers={'Authorization':'Bearer mock'}).status_code,200)
 def test_internal_block(self): self.assertEqual(self.client.get('/api/v1/internal/outbox').status_code,404);self.assertFalse(self.calls)
 def test_write_headers(self):
  h={'Authorization':'Bearer mock','Idempotency-Key':'test-123456','X-Forwarded-For':'fake'};r=self.client.post('/api/v1/tickets',headers=h,json={'complaint':'fictional complaint'});self.assertEqual(r.status_code,200);self.assertEqual(self.calls[-1].headers['Idempotency-Key'],'test-123456');self.assertNotIn('x-forwarded-for',self.calls[-1].headers)
 def test_cross_origin(self):self.assertEqual(self.client.post('/api/v1/tickets',headers={'Origin':'https://example.invalid'},json={}).status_code,403);self.assertFalse(self.calls)
 def test_size_limit(self):self.assertEqual(self.client.post('/api/v1/tickets',content='x'*33000).status_code,413);self.assertFalse(self.calls)
 def test_host(self):self.assertEqual(self.client.get('/',headers={'Host':'evil.example'}).status_code,400)
 def test_headers(self):self.assertEqual(self.client.get('/').headers['Cache-Control'],'no-store');self.assertEqual(self.client.get('/').headers['X-Frame-Options'],'DENY')
 def test_no_api_fallback(self):self.assertEqual(self.client.get('/api/v1/unknown').status_code,404);self.assertEqual(self.client.get('/.env.local').status_code,404)
if __name__=='__main__':unittest.main()
