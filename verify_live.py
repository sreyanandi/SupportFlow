"""Read-only acceptance probe; never creates or modifies a Case or message."""
import os, getpass, re, sys, argparse
import httpx

def main():
    p=argparse.ArgumentParser();p.add_argument('--port',type=int,choices=[8090,8091],default=8091);p.add_argument('--ticket',required=True);a=p.parse_args()
    if not re.fullmatch(r'SF-[A-F0-9]{16}',a.ticket): sys.exit('Invalid ticket ID')
    key=os.getenv('SF_FIREBASE_WEB_API_KEY') or getpass.getpass('Firebase Web API key: ')
    base=f'http://127.0.0.1:{a.port}/api/v1'; failures=[]; pending=[]
    with httpx.Client(timeout=125,trust_env=False,follow_redirects=False) as c:
        def check(r,status,label):
            ok=r.status_code==status; print(('PASS ' if ok else 'FAIL ')+label+f' (HTTP {r.status_code})');
            if not ok: failures.append(label)
            return ok
        def login(label):
            email=input(label+' email: ').strip(); password=getpass.getpass(label+' password: ')
            r=c.post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',params={'key':key},json={'email':email,'password':password,'returnSecureToken':True})
            if r.status_code!=200: sys.exit('Firebase sign-in failed; no credentials printed.')
            h={'Authorization':'Bearer '+r.json()['idToken']};me=c.get(base+'/me',headers=h)
            if not check(me,200,label+' identity'): sys.exit(1)
            return h,me.json()
        check(c.get(base+'/health'),200,'gateway health');check(c.get(base+'/tickets'),401,'anonymous denied')
        h1,m1=login('Customer A');h2,m2=login('Customer B');hs,ms=login('Staff')
        if m1['uid']==m2['uid'] or m1['role']!='customer' or m2['role']!='customer' or ms['role'] not in ('agent','admin'): sys.exit('Unexpected account roles; choose distinct existing accounts.')
        for h,label in [(h1,'A'),(h2,'B')]:
            check(c.get(base+'/analytics',headers=h),403,'customer '+label+' analytics denied')
            check(c.get(base+'/tickets/'+a.ticket,headers=h),404,'legacy staff-only ticket hidden from '+label)
        for suffix in ('','/events','/messages'):
            r=c.get(base+'/tickets/'+a.ticket+suffix,headers=hs);check(r,200,'staff existing ticket '+(suffix or 'record'))
            if r.status_code==200 and suffix=='/events':
                items=r.json().get('items',[]); print('Recorded event page contains',len(items),'events; notification completion count:',sum(x.get('stage')=='notification' and x.get('state')=='completed' for x in items));print('Counts are page-level evidence, not proof of escalation delivery.')
        check(c.get(base+'/analytics',params={'days':7,'timeZone':'Asia/Kolkata'},headers=hs),200,'staff analytics')
        r=c.get(base+'/tickets',params={'limit':100},headers=h1); check(r,200,'customer A archive')
        check(c.get(base+'/tickets',params={'limit':100},headers=h2),200,'customer B archive')
        if r.status_code==200 and r.json().get('items'):
            tid=r.json()['items'][0].get('id','')
            if not re.fullmatch(r'SF-[A-F0-9]{16}$',tid): sys.exit('Unexpected live record.')
            for suffix in ('','/events','/messages'):
                check(c.get(base+'/tickets/'+tid+suffix,headers=h1),200,'owner '+(suffix or 'record'))
                check(c.get(base+'/tickets/'+tid+suffix,headers=h2),404,'non-owner denied '+(suffix or 'record'))
        else: pending.append('ownership: no existing customer A ticket verified')
    print('Read-only checks failed:',len(failures),'Pending:',len(pending))
    for v in pending: print('PENDING',v)
    print('No writes performed. This does not certify production readiness.')
    return 1 if failures else 2 if pending else 0
if __name__=='__main__':
    try: sys.exit(main())
    except httpx.HTTPError: sys.exit('Network request failed; check services. No credentials printed.')
