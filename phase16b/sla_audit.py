"""Read-only audit of one existing ticket using the existing Firebase gateway."""
import argparse, getpass, os, re, sys
from datetime import datetime, timezone
import httpx

ID=re.compile(r'SF-[A-F0-9]{16}\Z')
def parse_date(s):
    if not isinstance(s,str): raise ValueError('Missing deadline')
    dt=datetime.fromisoformat(s.replace('Z','+00:00'))
    if dt.tzinfo is None: raise ValueError('Deadline lacks timezone')
    return dt

def evaluate(ticket,now):
    due=parse_date(ticket.get('resolutionDueAt'))
    status=ticket.get('status')
    if status not in ('Open','In Progress','Escalated','Resolved','Closed'): raise ValueError('Unexpected ticket status')
    return {'overdue':due<now,'status':status,'candidate':status in ('Open','In Progress') and due<now,'due':due.isoformat()}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--ticket',required=True);p.add_argument('--port',type=int,choices=(8090,8091),default=8091);a=p.parse_args()
    if not ID.fullmatch(a.ticket): raise ValueError('Invalid ticket ID')
    key=os.getenv('SF_FIREBASE_WEB_API_KEY') or getpass.getpass('Firebase Web API key: ')
    email=input('Staff email: ').strip(); pw=getpass.getpass('Staff password: ')
    with httpx.Client(timeout=125,trust_env=False,follow_redirects=False) as c:
        r=c.post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',params={'key':key},json={'email':email,'password':pw,'returnSecureToken':True})
        if r.status_code!=200: raise ValueError('Firebase sign-in failed')
        h={'Authorization':'Bearer '+r.json()['idToken']};base=f'http://127.0.0.1:{a.port}/api/v1'
        def get(path,params=None):
            r=c.get(base+path,headers=h,params=params)
            if r.status_code!=200: raise ValueError('Read failed: '+path+' HTTP '+str(r.status_code))
            return r.json()
        if get('/me').get('role') not in ('agent','admin'): raise ValueError('Staff role required')
        t=get('/tickets/'+a.ticket)
        if t.get('id')!=a.ticket or t.get('processingMode')!='live': raise ValueError('Unexpected ticket record')
        result=evaluate(t,datetime.now(timezone.utc)); print('Ticket:',a.ticket,'Status:',result['status'],'Deadline:',result['due'])
        print('Deadline elapsed:',result['overdue'],'Status/deadline candidate:',result['candidate'])
        hist=t.get('history',[]); print('Recorded escalations:',sum(x.get('type')=='status' and x.get('status')=='Escalated' for x in hist))
        count=0; offset=0; total=None; seen=set(); counts={}
        while True:
            page=get('/tickets/'+a.ticket+'/events',{'limit':100,'offset':offset}); items=page.get('items'); n=page.get('total')
            if not isinstance(items,list) or type(n)!=int or n<0 or (total is not None and n!=total): raise ValueError('Changing or invalid event pagination; rerun')
            total=n
            if total>1000: raise ValueError('Event count exceeds audit limit')
            for e in items:
                if e.get('ticketId')!=a.ticket or not e.get('id') or e['id'] in seen: raise ValueError('Unexpected or duplicate event')
                seen.add(e['id']); k=(e.get('stage'),e.get('state')); counts[k]=counts.get(k,0)+1
            count+=len(items)
            if count==total: break
            if not items or count>total: raise ValueError('Incomplete pagination')
            offset=count
        print('Events:',count,'JMS queued:',counts.get(('jms','queued'),0),'Notification completed:',counts.get(('notification','completed'),0),'Notification failed:',counts.get(('notification','failed'),0))
        print('Eligibility flag and pending status are internal; this audit cannot prove scheduler eligibility or automatic escalation.')
        print('No business writes performed. Correlate history, scheduler logs and Mailpit by ticket/job ID.')
if __name__=='__main__':
    try: main()
    except (ValueError,KeyError,TypeError,httpx.HTTPError):
        # Never emit HTTP exception URLs (may contain API key) or response bodies.
        print('Audit failed: verify ticket, staff login, services and pagination. No credentials printed.',file=sys.stderr);sys.exit(1)
