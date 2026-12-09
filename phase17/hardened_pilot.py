"""Single-process loopback hardening wrapper for the unchanged Phase 15 pilot."""
import argparse
import hashlib
import importlib.util
import json
import logging
from logging.handlers import RotatingFileHandler
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
import re
import time
import uuid
from starlette.responses import JSONResponse

PILOT_SHA = '4734c9852ac45c4da52a6678b1d139c01d61f89324fe87984d6c295f9b1c0c57'
TICKET = r'SF-[A-F0-9]{16}'

def load_pilot(path):
    path = Path(path).resolve()
    if hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest() != PILOT_SHA:
        raise RuntimeError('Phase 15 pilot source differs from the verified version; no files changed.')
    spec = importlib.util.spec_from_file_location('sf_original_pilot', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def route_label(path):
    if path in ('/api/v1/health', '/api/v1/me', '/api/v1/tickets', '/api/v1/analytics'):
        return path.removeprefix('/api/v1/')
    m = re.fullmatch(r'/api/v1/tickets/'+TICKET+r'(/status|/events|/messages|/messages/read)?', path)
    return 'ticket'+(m[1] or '') if m else 'unknown'

class Limits:
    def __init__(self, reads=180, writes=20, concurrent=8, clock=time.monotonic):
        if not all(isinstance(x,int) and 1 <= x <= 10000 for x in (reads,writes,concurrent)):
            raise ValueError('Limits must be positive integers <=10000')
        self.caps={'read':reads,'write':writes}; self.queues={k:deque() for k in self.caps}
        self.concurrent=concurrent; self.active=0; self.clock=clock
    def acquire(self, method):
        kind='read' if method in ('GET','HEAD','OPTIONS') else 'write'
        now=self.clock(); q=self.queues[kind]
        while q and q[0]<=now-60: q.popleft()
        if len(q)>=self.caps[kind]:
            return max(1, int(q[0]+60-now)+1)
        if self.active>=self.concurrent: return 2
        q.append(now); self.active+=1; return None
    def release(self): self.active-=1

class HardenedPilot:
    def __init__(self, app, emit, limits=None):
        self.app=app; self.emit=emit; self.limits=limits or Limits()
    async def __call__(self, scope, receive, send):
        path=scope.get('path','')
        if scope['type']!='http' or not (path=='/api' or path.startswith('/api/')):
            return await self.app(scope, receive, send)
        method=scope.get('method','')
        safe_method=method if method in ('GET','POST','PATCH','HEAD','OPTIONS','PUT','DELETE') else 'OTHER'
        request_id=str(uuid.uuid4()); start=time.monotonic(); status=500; acquired=False
        async def traced(message):
            nonlocal status
            if message['type']=='http.response.start':
                status=message['status']; headers=list(message.get('headers',[]))
                headers=[(k,v) for k,v in headers if k.lower()!=b'x-request-id']
                headers.append((b'x-request-id',request_id.encode('ascii')))
                message={**message,'headers':headers}
            await send(message)
        try:
            retry=self.limits.acquire(method)
            if retry is not None:
                response=JSONResponse({'code':'RATE_LIMITED','message':'Too many requests. Retry after the indicated interval; reuse the same request key for writes.','correlationId':request_id},status_code=429,headers={'Retry-After':str(retry),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
                await response(scope,receive,traced)
            else:
                acquired=True
                await self.app(scope,receive,traced)
        finally:
            if acquired: self.limits.release()
            event={'time':datetime.now(timezone.utc).isoformat(),'requestId':request_id,'route':route_label(path),'method':safe_method,'status':status,'durationMs':round((time.monotonic()-start)*1000,2)}
            self.emit(event)

def logger_for(path):
    path=Path(path).resolve(); path.parent.mkdir(parents=True,exist_ok=True)
    logger=logging.getLogger('supportflow.phase17'); logger.setLevel(logging.INFO); logger.propagate=False
    if logger.handlers: raise RuntimeError('Configure one log handler per server process.')
    handler=RotatingFileHandler(path,maxBytes=2*1024*1024,backupCount=3,encoding='utf-8')
    handler.setFormatter(logging.Formatter('%(message)s')); logger.addHandler(handler)
    return lambda event: logger.info(json.dumps(event,separators=(',',':')))

def main():
    import uvicorn
    p=argparse.ArgumentParser(); p.add_argument('--release',required=True,type=Path);p.add_argument('--log-dir',required=True,type=Path)
    p.add_argument('--reads',type=int,default=180);p.add_argument('--writes',type=int,default=20);p.add_argument('--concurrent',type=int,default=8)
    a=p.parse_args(); root=a.release.resolve(); log_dir=a.log_dir.resolve()
    if log_dir==root or root in log_dir.parents: p.error('Logs must be outside the release folder.')
    original=load_pilot(root/'pilot.py'); app=original.create_app(root/'frontend'/'dist')
    wrapper=HardenedPilot(app,logger_for(log_dir/'requests.jsonl'),Limits(a.reads,a.writes,a.concurrent))
    uvicorn.run(wrapper,host='127.0.0.1',port=8091,workers=1,access_log=False,proxy_headers=False)
if __name__=='__main__': main()
