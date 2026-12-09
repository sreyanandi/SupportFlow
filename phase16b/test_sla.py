import unittest
from datetime import datetime, timezone, timedelta
from prepare_sla import patch, FLAG, SELECT, RECHECK
from sla_audit import evaluate

class Tests(unittest.TestCase):
    def setUp(self):
        self.xml='<mule xmlns="http://www.mulesoft.org/schema/mule/core"><sub-flow name="sf12-sla"><choice>'+FLAG+'<set-variable value=\'#[ '+SELECT+' and true))[0]]\'/></when></choice></sub-flow><sub-flow name="sf-status-core"><set-variable value=\'#[ '+RECHECK+' or false) else false]\'/></sub-flow></mule>'
        self.now=datetime(2026,12,9,tzinfo=timezone.utc)
    def test_patch(self): self.assertEqual(patch(self.xml).count('SF_SLA_TEST_TICKET_ID'),3)
    def test_missing_anchor(self):
        with self.assertRaises(ValueError): patch(self.xml.replace(SELECT,'other'))
    def test_duplicate(self):
        with self.assertRaises(ValueError): patch(patch(self.xml))
    def test_due(self):
        for status in ('Open','In Progress','Escalated','Resolved','Closed'):
            t={'status':status,'resolutionDueAt':(self.now-timedelta(seconds=1)).isoformat()}
            self.assertEqual(evaluate(t,self.now)['candidate'],status in ('Open','In Progress'))
    def test_boundary(self):
        for dt in (self.now,self.now+timedelta(hours=1)):
            self.assertFalse(evaluate({'status':'Open','resolutionDueAt':dt.isoformat()},self.now)['candidate'])
    def test_invalid(self):
        for dt in (None,'bad','2026-12-09T00:00:00'):
            with self.assertRaises(ValueError): evaluate({'status':'Open','resolutionDueAt':dt},self.now)
if __name__=='__main__': unittest.main()
