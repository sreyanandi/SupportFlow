"""One-shot read-only health and aggregate request log report."""
import argparse, json, socket, math
from collections import Counter, deque
from pathlib import Path
import httpx

HEALTH={'AI':'http://127.0.0.1:8000/health','Mule':'http://127.0.0.1:8081/api/v1/health','Gateway':'http://127.0.0.1:8090/api/v1/health','Release':'http://127.0.0.1:8091/api/v1/health'}
PORTS={'ActiveMQ':61616,'SMTP':1025,'Mailpit UI':8025,'Messaging worker':8082}
def summarize(path):
    path=Path(path); rows=deque(maxlen=2000); invalid=0
    for f in [path.with_name(path.name+'.'+str(i)) for i in (3,2,1)]+[path]:
        if not f.is_file(): continue
        with f.open(encoding='utf-8') as src:
            for line in src:
                try:
                    row=json.loads(line); s=row['status']; d=row['durationMs']
                    if type(s)!=int or not 100<=s<=599 or type(d) not in (int,float) or not math.isfinite(d) or d<0: raise ValueError()
                    rows.append((s,d))
                except (ValueError,KeyError,TypeError): invalid+=1
    if not rows: return {'sample':0,'invalidLines':invalid}
    durations=sorted(d for _,d in rows); statuses=Counter(str(s) for s,_ in rows)
    return {'sample':len(rows),'statusCounts':dict(sorted(statuses.items())),'http5xx':sum(n for s,n in statuses.items() if s.startswith('5')),'rateLimited':statuses['429'],'p95Ms':durations[math.ceil(len(rows)*.95)-1],'invalidLines':invalid}

def main():
    p=argparse.ArgumentParser();p.add_argument('--log-dir',required=True,type=Path); a=p.parse_args(); failed=0
    with httpx.Client(timeout=10,trust_env=False,follow_redirects=False) as c:
        for name,url in HEALTH.items():
            try:
                r=c.get(url); ok=r.status_code==200 and isinstance(r.json(),dict)
                print(f'{"PASS" if ok else "FAIL"} {name} health HTTP {r.status_code}')
            except (httpx.HTTPError,ValueError): ok=False; print(f'FAIL {name} health unavailable')
            failed+=not ok
        try:
            r=c.get('http://127.0.0.1:8091/api/v1/tickets');ok=r.status_code==401;print(f'{"PASS" if ok else "FAIL"} anonymous denied HTTP {r.status_code}')
        except httpx.HTTPError: ok=False;print('FAIL anonymous denial probe unavailable')
        failed+=not ok
    for name,port in PORTS.items():
        try:
            with socket.create_connection(('127.0.0.1',port),timeout=2): pass
            ok=True
        except OSError: ok=False
        print(f'{"PASS" if ok else "FAIL"} {name} TCP {port} (connectivity only)');failed+=not ok
    print(json.dumps(summarize(a.log_dir/'requests.jsonl'),indent=2));print(f'Failed checks: {failed}. No business writes. HTTP health is not full dependency readiness.')
    return int(bool(failed))
if __name__=='__main__': raise SystemExit(main())
