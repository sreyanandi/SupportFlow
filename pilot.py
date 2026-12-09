"""Loopback-only release preview. Same-origin gateway proxy; NOT a public production server."""
import argparse, re, uuid
from contextlib import asynccontextmanager
from pathlib import Path
import httpx
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from starlette.middleware.trustedhost import TrustedHostMiddleware

ID=r'SF-[A-F0-9]{16}'
GATEWAY='http://127.0.0.1:8090/api/v1/'

def permitted(method,path):
    if path in ('health','me','analytics'): return method=='GET'
    if path=='tickets': return method in ('GET','POST')
    m=re.fullmatch(r'tickets/'+ID+r'(/status|/events|/messages|/messages/read)?',path)
    return bool(m and (method,m[1] or '') in {('GET',''),('GET','/events'),('GET','/messages'),('POST','/messages'),('PATCH','/messages/read'),('PATCH','/status')})

def create_app(dist, transport=None):
    dist=Path(dist).resolve()
    if not (dist/'index.html').is_file(): raise RuntimeError('Build staged frontend first: npm ci; npm run build')
    @asynccontextmanager
    async def lifespan(app):
        async with httpx.AsyncClient(timeout=httpx.Timeout(130,connect=5),trust_env=False,follow_redirects=False,transport=transport) as c:
            app.state.client=c; yield
    app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None,lifespan=lifespan)
    app.add_middleware(TrustedHostMiddleware,allowed_hosts=['127.0.0.1','localhost','testserver'])
    def problem(status,message): return JSONResponse({'code':'PILOT_ERROR','message':message,'correlationId':str(uuid.uuid4())},status_code=status)
    @app.middleware('http')
    async def headers(request,call_next):
        response=await call_next(request)
        response.headers['X-Content-Type-Options']='nosniff'; response.headers['X-Frame-Options']='DENY';response.headers['Referrer-Policy']='no-referrer';response.headers['Cache-Control']='no-store'
        return response
    @app.api_route('/api/v1/{path:path}',methods=['GET','POST','PATCH'])
    async def proxy(path:str,request:Request):
        if not permitted(request.method,path): return problem(404,'Endpoint not found.')
        if request.method!='GET' and request.headers.get('origin') not in (None,str(request.base_url).rstrip('/')): return problem(403,'Cross-origin write denied.')
        raw=bytearray()
        async for chunk in request.stream():
            raw.extend(chunk)
            if len(raw)>32768: return problem(413,'Request too large.')
        if request.method=='GET' and raw: return problem(400,'GET body not allowed.')
        h={k:v for k,v in request.headers.items() if k.lower() in ('authorization','content-type','idempotency-key','accept')}
        try:
            r=await app.state.client.request(request.method,GATEWAY+path,params=list(request.query_params.multi_items()),headers=h,content=bytes(raw) if raw else None)
            data=r.json()
            if not isinstance(data,dict) or r.status_code>=300 and r.status_code<400: return problem(503,'Unexpected gateway response.')
            return JSONResponse(data,status_code=r.status_code)
        except (httpx.HTTPError,ValueError): return problem(503,'Security gateway unavailable. Retry uncertain writes with the same request key.')
    @app.get('/{path:path}')
    async def static(path:str):
        if path.startswith('api/') or path=='api' or any(x.startswith('.') for x in path.split('/')): return problem(404,'Not found.')
        p=(dist/path).resolve()
        if p!=dist and dist not in p.parents: return problem(404,'Not found.')
        if p.is_file(): return FileResponse(p)
        if path in ('','archive','integration','communication','mission-control') or re.fullmatch(r'ticket/'+ID,path): return FileResponse(dist/'index.html')
        return problem(404,'Not found.')
    return app

if __name__=='__main__':
    import uvicorn
    p=argparse.ArgumentParser();p.add_argument('--dist',required=True);p.add_argument('--port',type=int,default=8091);a=p.parse_args()
    uvicorn.run(create_app(a.dist),host='127.0.0.1',port=a.port,access_log=False,proxy_headers=False)
