"""Real Firebase sign-in and read-only isolation test. Optional create is explicitly requested."""
import argparse,getpass,os,re
import httpx
BASE='http://127.0.0.1:8090/api/v1'
OLD=os.environ.get('SF_LEGACY_TEST_TICKET_ID','')
if not re.fullmatch(r'SF-[A-F0-9]{16}', OLD): raise SystemExit('Set SF_LEGACY_TEST_TICKET_ID to an authorized staging test ticket.')
p=argparse.ArgumentParser(); p.add_argument('--create',action='store_true'); p.add_argument('--run-key'); a=p.parse_args()
if a.create and not a.run_key: p.error('--create requires a stable --run-key (8–100 characters)')
key=os.environ['SF_FIREBASE_WEB_API_KEY']
with httpx.Client(timeout=120,follow_redirects=False,trust_env=False) as c:
    def login(label):
        email=input(label+' email: ').strip(); password=getpass.getpass(label+' password: ')
        result=c.post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',params={'key':key},json={'email':email,'password':password,'returnSecureToken':True})
        if result.status_code!=200: raise SystemExit('Firebase sign-in failed. Check email/password and project.')
        headers={'Authorization':'Bearer '+result.json()['idToken']}
        me=c.get(BASE+'/me',headers=headers)
        if me.status_code!=200: raise SystemExit('Gateway rejected Firebase sign-in: '+str(me.status_code))
        return headers,me.json()
    def expect(r,statuses,label):
        if r.status_code not in statuses: raise SystemExit(f'FAIL {label}: HTTP {r.status_code}')
        print('PASS '+label)
    expect(c.get(BASE+'/health'),[200],'Mule health through gateway')
    expect(c.get(BASE+'/tickets'),[401],'unauthenticated requests rejected')
    h1,m1=login('Customer A'); h2,m2=login('Customer B')
    if m1['role']!='customer' or m2['role']!='customer' or m1['uid']==m2['uid']: raise SystemExit('Use two distinct customer accounts.')
    expect(c.get(BASE+'/tickets/'+OLD,headers=h1),[404],'legacy ticket is not assigned to Customer A')
    expect(c.get(BASE+'/analytics',headers=h1),[403],'customer cannot access analytics')
    for h,label in [(h1,'A'),(h2,'B')]: expect(c.get(BASE+'/tickets',headers=h),[200],'customer '+label+' list')
    if a.create:
        r=c.post(BASE+'/tickets',headers={**h1,'Idempotency-Key':a.run_key},json={'complaint':'I was charged twice for my subscription. Please refund the duplicate payment.'})
        expect(r,[200,201],'new or replayed authenticated test ticket'); ticket=r.json()['id']; assert re.fullmatch(r'SF-[A-F0-9]{16}',ticket)
        print('New test ticket:',ticket,'RunKey:',a.run_key)
        expect(c.get(BASE+'/tickets/'+ticket,headers=h1),[200],'owner can read own ticket')
        for suffix in ('','/events','/messages'): expect(c.get(BASE+'/tickets/'+ticket+suffix,headers=h2),[404],'non-owner denied '+(suffix or 'ticket'))
        expect(c.patch(BASE+'/tickets/'+ticket+'/status',headers=h1,json={'status':'Escalated'}),[403],'customer cannot escalate directly')
        r=c.get(BASE+'/tickets',headers=h2); expect(r,[200],'other customer archive'); assert ticket not in [x['id'] for x in r.json()['items']]
    if input('Verify a staff account as well? [y/N]: ').strip().lower()=='y':
        h,m=login('Staff'); assert m['role'] in ('agent','admin'),'Staff custom claim missing'
        expect(c.get(BASE+'/tickets/'+OLD,headers=h),[200],'staff can read existing live ticket')
    print('PASS: Firebase gateway smoke checks. This does not prove production hardening or previous escalation/SLA tests.')
