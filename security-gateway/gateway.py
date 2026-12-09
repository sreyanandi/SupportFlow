"""SupportFlow local Firebase gateway. Only the explicit public RAML operations are forwarded."""
import os, re, json, sqlite3, hashlib, uuid
from contextlib import closing, asynccontextmanager
from pathlib import Path
import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

ID = r'SF-[A-F0-9]{16}'
BASE = 'http://127.0.0.1:8081/api/v1'
FIELDS = {'category': {'Billing','Technical','Account','Delivery','Security','General Inquiry'},
          'priority': {'Critical','High','Medium','Low'},
          'status': {'Open','In Progress','Escalated','Resolved','Closed'},
          'department': {'Billing Team','Technical Support','Account Support','Logistics Team','Security Team','Customer Support'}}
class Problem(Exception):
    def __init__(self,status,message): self.status,self.message=status,message

def error(status,message):
    return JSONResponse(status_code=status,content={'code':{400:'BAD_REQUEST',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT',413:'BAD_REQUEST',429:'RATE_LIMITED',503:'SERVICE_UNAVAILABLE'}.get(status,'INTERNAL_ERROR'),'message':message,'correlationId':str(uuid.uuid4())})

class Registry:
    def __init__(self,path,namespace):
        self.path=str(path); Path(self.path).parent.mkdir(parents=True,exist_ok=True)
        with closing(self.connect()) as db, db:
            db.execute('CREATE TABLE IF NOT EXISTS scope (name TEXT PRIMARY KEY)')
            db.execute('CREATE TABLE IF NOT EXISTS owner (ticket TEXT PRIMARY KEY, uid TEXT NOT NULL)')
            rows=db.execute('SELECT name FROM scope').fetchall()
            if rows and rows != [(namespace,)]: raise RuntimeError('Ownership database belongs to another Firebase/Salesforce project.')
            db.execute('INSERT OR IGNORE INTO scope VALUES (?)',(namespace,))
    def connect(self): return sqlite3.connect(self.path,timeout=10)
    def owns(self,uid,ticket):
        with closing(self.connect()) as db:
            return db.execute('SELECT 1 FROM owner WHERE ticket=? AND uid=?',(ticket,uid)).fetchone() is not None
    def ids(self,uid):
        with closing(self.connect()) as db:
            return [r[0] for r in db.execute('SELECT ticket FROM owner WHERE uid=?',(uid,))]
    def register(self,uid,ticket):
        with closing(self.connect()) as db, db:
            db.execute('INSERT OR IGNORE INTO owner VALUES (?,?)',(ticket,uid))
            if db.execute('SELECT uid FROM owner WHERE ticket=?',(ticket,)).fetchone() != (uid,): raise Problem(409,'Ticket ownership conflict; contact support.')

def create_app(verify,registry,upstream,customer_token,agent_token):
    if len(customer_token)<32 or len(agent_token)<32 or customer_token==agent_token: raise RuntimeError('Invalid Mule service tokens.')
    @asynccontextmanager
    async def lifespan(app):
        try:
            yield
        finally:
            await upstream.aclose()
    api=FastAPI(title='SupportFlow Secure Gateway',docs_url=None,redoc_url=None,openapi_url=None,lifespan=lifespan)
    api.add_middleware(CORSMiddleware,allow_origins=['http://localhost:5173','http://127.0.0.1:5173'],allow_methods=['GET','POST','PATCH'],allow_headers=['Authorization','Content-Type','Idempotency-Key'],allow_credentials=False)
    @api.middleware('http')
    async def no_cache(request,call_next):
        response=await call_next(request); response.headers['Cache-Control']='no-store'; return response
    @api.exception_handler(Problem)
    async def handle(request,exc): return error(exc.status,exc.message)
    @api.exception_handler(sqlite3.Error)
    async def database_error(request,exc): return error(503,'Ticket ownership storage unavailable. Retry with the same request key.')
    async def call(method,path,role=None,query=None,body=None,key=None):
        headers={'Accept':'application/json'}
        if role: headers['Authorization']='Bearer '+(agent_token if role=='agent' else customer_token)
        if key: headers['Idempotency-Key']=key
        try:
            result=await upstream.request(method,BASE+path,headers=headers,params=query or {},json=body if body is not None else None)
            data=result.json()
        except (httpx.HTTPError,ValueError): raise Problem(503,'Enterprise backend unavailable. Retry safely using the same request key.')
        if not 200<=result.status_code<300:
            status=result.status_code
            # Mule authentication errors indicate service-token configuration, not user identity.
            if status==401 or status>=500: raise Problem(503,'Enterprise backend unavailable. Retry safely using the same request key.')
            if status not in (400,403,404,409,429): raise Problem(503,'Unexpected enterprise backend response.')
            raise Problem(status,{400:'Request validation failed.',403:'Operation not permitted.',404:'Ticket not found.',409:'Request conflicts with current ticket state or request key.',429:'Too many requests.'}[status])
        if not isinstance(data,dict): raise Problem(503,'Unexpected enterprise backend response.')
        return result.status_code,data
    async def identity(request):
        from starlette.concurrency import run_in_threadpool
        auth=request.headers.get('Authorization','')
        if not auth.startswith('Bearer ') or not auth[7:].strip() or len(auth)>10000: raise Problem(401,'Sign in to SupportFlow.')
        claims=await run_in_threadpool(verify,auth[7:])
        uid=claims.get('uid')
        if not isinstance(uid,str) or not uid or len(uid)>128: raise Problem(401,'Invalid account identity.')
        role=claims.get('supportflowRole','customer')
        if role not in ('customer','agent','admin'): raise Problem(403,'Account role not permitted.')
        return uid,role
    async def body_of(request,field):
        if request.headers.get('content-type','').split(';')[0].strip().lower()!='application/json': raise Problem(400,'JSON body required.')
        raw=bytearray()
        async for chunk in request.stream():
            raw.extend(chunk)
            if len(raw)>32768: raise Problem(413,'Request too large.')
        try: body=json.loads(raw)
        except (ValueError,UnicodeError): raise Problem(400,'Invalid JSON body.')
        if not isinstance(body,dict) or set(body)!={field}: raise Problem(400,'Only the documented request field is accepted.')
        return body
    def request_key(request,uid,path):
        key=request.headers.get('Idempotency-Key','')
        if not 8<=len(key)<=100: raise Problem(400,'Idempotency-Key must contain 8–100 characters.')
        return 'sf14-'+hashlib.sha256(json.dumps([uid,path,key],separators=(',',':')).encode()).hexdigest()
    def page_query(q,allowed):
        if set(q)-allowed: raise Problem(400,'Unsupported query parameter.')
        try: limit,offset=int(q.get('limit',50)),int(q.get('offset',0))
        except ValueError: raise Problem(400,'Invalid pagination.')
        if not 1<=limit<=100 or offset<0: raise Problem(400,'Invalid pagination.')
        return limit,offset
    @api.get('/api/v1/health')
    async def health():
        _,data=await call('GET','/health'); return data
    @api.get('/api/v1/me')
    async def me(request:Request):
        uid,role=await identity(request); return {'uid':uid,'role':role}
    @api.api_route('/api/v1/{path:path}',methods=['GET','POST','PATCH'])
    async def dispatch(path:str,request:Request):
        method=request.method; full='/'+path
        match=re.fullmatch(r'tickets/('+ID+r')(/status|/events|/messages|/messages/read)?',path)
        allowed= (path=='tickets' and method in ('GET','POST')) or (path=='analytics' and method=='GET') or (match and (method,match[2] or '') in {('GET',''),('PATCH','/status'),('GET','/events'),('GET','/messages'),('POST','/messages'),('PATCH','/messages/read')})
        if not allowed: raise Problem(404,'Endpoint not found.')
        uid,role=await identity(request); staff=role in ('agent','admin'); mule_role='agent' if staff else 'customer'
        q=dict(request.query_params)
        if len(q)!=len(request.query_params.multi_items()): raise Problem(400,'Duplicate query parameter.')
        if path=='analytics' and not staff: raise Problem(403,'Agent access required.')
        if match:
            if not staff and not registry.owns(uid,match[1]): raise Problem(404,'Ticket not found.')
            if match[2]=='/status' and not staff: raise Problem(403,'Agent access required.')
        if path=='tickets' and method=='GET':
            limit,offset=page_query(q,{'q','limit','offset','sort',*FIELDS})
            if q.get('sort','newest') not in ('newest','oldest','priority') or ('q' in q and not 1<=len(q['q'])<=200) or any(k in q and q[k] not in values for k,values in FIELDS.items()): raise Problem(400,'Invalid ticket filter.')
            if not staff:
                # Fetch only IDs owned by this UID. Never send an unfiltered global list to a customer.
                rows=[]
                for ticket in registry.ids(uid):
                    try: _,item=await call('GET','/tickets/'+ticket,mule_role)
                    except Problem as exc:
                        if exc.status==404: continue
                        raise
                    if item.get('id')!=ticket: raise Problem(503,'Unexpected ticket response.')
                    rows.append(item)
                needle=q.get('q','').lower()
                rows=[r for r in rows if needle in ' '.join(str(r.get(k,'')) for k in ('id','complaint','department')).lower() and all(k not in q or r.get(k)==q[k] for k in FIELDS)]
                rows.sort(key=lambda r:(r.get('createdAt',''),r['id']),reverse=q.get('sort')!='oldest')
                if q.get('sort')=='priority': rows.sort(key=lambda r:['Critical','High','Medium','Low'].index(r['priority']) if r.get('priority') in FIELDS['priority'] else 4)
                return {'items':rows[offset:offset+limit],'total':len(rows),'limit':limit,'offset':offset}
        elif match and method=='GET' and match[2] in ('/events','/messages'): page_query(q,{'limit','offset'})
        elif path=='analytics':
            if set(q)-{'days','timeZone'}: raise Problem(400,'Unsupported query parameter.')
        elif q: raise Problem(400,'Unsupported query parameter.')
        body=key=None
        if method=='POST':
            body=await body_of(request,'complaint' if path=='tickets' else 'text'); key=request_key(request,uid,full)
        elif method=='PATCH': body=await body_of(request,'status' if match[2]=='/status' else 'messageIds')
        status,data=await call(method,full,mule_role,q,body,key)
        if path=='tickets' and method=='POST':
            ticket=data.get('id','')
            if not isinstance(ticket,str) or not re.fullmatch(ID,ticket) or data.get('processingMode')!='live' or not data.get('salesforceCaseId'): raise Problem(503,'Ticket creation not confirmed; retry with the same key.')
            registry.register(uid,ticket)
        return JSONResponse(status_code=status,content=data)
    return api

def build_app():
    import firebase_admin
    from firebase_admin import auth, credentials, exceptions
    project=os.environ['SF_FIREBASE_PROJECT_ID']; crm=os.environ['SF_HOST']
    if os.getenv('FIREBASE_AUTH_EMULATOR_HOST'): raise RuntimeError('Disable Firebase Auth emulator for this real-account gateway.')
    cred=credentials.Certificate(os.environ['GOOGLE_APPLICATION_CREDENTIALS'])
    if cred.project_id!=project: raise RuntimeError('Firebase project and service account do not match.')
    fb=firebase_admin.initialize_app(cred,{'projectId':project})
    def verify(token):
        try: return auth.verify_id_token(token,app=fb,check_revoked=True)
        except (auth.InvalidIdTokenError,auth.ExpiredIdTokenError,auth.RevokedIdTokenError,auth.UserDisabledError,auth.UserNotFoundError,ValueError): raise Problem(401,'Session invalid or expired. Sign in again.')
        except exceptions.FirebaseError: raise Problem(503,'Firebase authentication unavailable.')
    registry=Registry(Path(__file__).parent/'data'/'ownership.sqlite3',project+'|'+crm)
    client=httpx.AsyncClient(timeout=httpx.Timeout(120,connect=5),trust_env=False,follow_redirects=False)
    api=create_app(verify,registry,client,os.environ['SF_DEV_CUSTOMER_TOKEN'],os.environ['SF_DEV_AGENT_TOKEN'])
    return api
