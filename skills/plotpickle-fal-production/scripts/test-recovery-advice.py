import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location('handoff',Path(__file__).with_name('fal-handoff.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class RecoveryTests(unittest.TestCase):
 def setUp(self):
  self.job={'projectId':'fictional','sourceSha256':'a'*64,'shotAddress':[1,1,1],'model':'fictional-model','duration':3,'resolution':'1280x720','audioMode':'silent','priceEstimate':0}
  self.pin=m.recovery_advice(self.job)['jobFingerprint']
  self.receipt={'requestId':'fictional-request','jobFingerprint':self.pin}
 def test_missing_receipt_is_not_permission(self):
  self.assertEqual(m.recovery_advice(self.job)['action'],'reconcile-existing-history-before-new-submit')
 def test_existing_request_check_before_duplicate(self):
  r=m.recovery_advice(self.job,self.receipt)
  self.assertEqual(r['action'],'check-existing-request');self.assertFalse(r['retryAuthorized'])
 def test_changed_spec_reviews_existing_request(self):
  self.assertEqual(m.recovery_advice({**self.job,'duration':4},self.receipt)['action'],'review-existing-request-and-changed-spec')
 def test_provider_status_must_match_id_and_spec(self):
  r=m.recovery_advice(self.job,self.receipt,{'requestId':'other','jobFingerprint':self.pin,'status':'completed'})
  self.assertEqual(r['action'],'check-existing-request')
 def test_pending_and_completed_collect_without_resubmit(self):
  for status,action in [('running','resume-status-check'),('completed','collect-existing-result')]:
   r=m.recovery_advice(self.job,self.receipt,{**self.receipt,'status':status})
   self.assertEqual(r['action'],action);self.assertFalse(r['generationSubmitted']);self.assertFalse(r['mediaVerified'])
 def test_terminal_failure_still_requires_new_approval(self):
  r=m.recovery_advice(self.job,self.receipt,{**self.receipt,'status':'failed','recoverableResult':False})
  self.assertEqual(r['action'],'review-failure-and-request-new-specific-approval');self.assertFalse(r['retryAuthorized'])
  self.assertEqual(m.recovery_advice(self.job,self.receipt,{**self.receipt,'status':'failed'})['action'],'check-and-reconcile-existing-request')
if __name__=='__main__':unittest.main(verbosity=2)
