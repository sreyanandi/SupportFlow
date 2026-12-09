"""Generate a review-only, single-ticket SLA staging patch. Never edits installed source."""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

REL = Path('backend/src/main/mule/supportflow-api.xml')
CORE = '{http://www.mulesoft.org/schema/mule/core}'
SELECT = '(vars.rows filter ((t) -> (["Open","In Progress"] contains t.status)'
SELECT_NEW = '(vars.rows filter ((t) -> t.id == Mule::p("SF_SLA_TEST_TICKET_ID") and (["Open","In Progress"] contains t.status)'
FLAG = '<when expression=\'#[((Mule::p("SF_SLA_ENABLED") default "false") as String) == "true"]\'>'
FLAG_NEW = '<when expression=\'#[((Mule::p("SF_SLA_ENABLED") default "false") as String) == "true" and ((Mule::p("SF_SLA_TEST_TICKET_ID") default "") as String) matches /SF-[A-F0-9]{16}/]\'>'
RECHECK = 'if (vars.phase12Auto default false) (not (["Open","In Progress"] contains vars.caseRecord.Status)'
RECHECK_NEW = 'if (vars.phase12Auto default false) (vars.ticketId != (Mule::p("SF_SLA_TEST_TICKET_ID") default "") or not (["Open","In Progress"] contains vars.caseRecord.Status)'

def sha(b): return hashlib.sha256(b).hexdigest()
def patch(s):
    if 'SF_SLA_TEST_TICKET_ID' in s: raise ValueError('Staging guard already present; do not patch twice.')
    for old,new in ((FLAG,FLAG_NEW),(SELECT,SELECT_NEW),(RECHECK,RECHECK_NEW)):
        if s.count(old)!=1: raise ValueError('Missing or ambiguous combined checkpoint anchor; no changes made.')
        s=s.replace(old,new,1)
    root=ET.fromstring(s)
    for name in ('sf12-sla','sf-status-core'):
        nodes=[n for n in root if n.tag==CORE+'sub-flow' and n.get('name')==name]
        if len(nodes)!=1: raise ValueError('Expected one '+name)
        expected=2 if name=='sf12-sla' else 1
        if sum(v.count('SF_SLA_TEST_TICKET_ID') for e in nodes[0].iter() for v in e.attrib.values())!=expected: raise ValueError('Guard placement mismatch')
    return s

def prepare(root,output):
    root=root.resolve(); output=output.resolve()
    if output.exists() or output==root or root in output.parents: raise ValueError('Choose a NEW output folder outside the installed project.')
    source=root/REL; raw=source.read_bytes()
    candidate=patch(raw.decode('utf-8-sig'))
    output.mkdir(parents=True,exist_ok=False)
    b=candidate.encode('utf-8'); (output/'supportflow-api.xml').write_bytes(b)
    (output/'manifest.json').write_text(json.dumps({'source':str(REL),'sourceSha256':sha(raw),'candidateSha256':sha(b),'purpose':'single-ticket isolated staging only'},indent=2),encoding='utf-8')
    print('PASS staging candidate generated:',output)
    print('No installed files changed. Keep SF_SLA_ENABLED=false on the working environment.')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--root',required=True,type=Path);p.add_argument('--output',required=True,type=Path);a=p.parse_args()
    try: prepare(a.root,a.output)
    except (OSError,ValueError,ET.ParseError) as e: raise SystemExit(str(e))
