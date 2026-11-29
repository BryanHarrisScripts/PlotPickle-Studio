import importlib.util,hashlib,unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("handoff",Path(__file__).with_name("neutral-handoff.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class MockHandoff(unittest.TestCase):
 def setUp(self):
  self.s={"projectId":"synthetic","shotId":"shot-1","revision":1,"sourceSha256":"a"*64,"correlationId":"request-1"}
  self.consent={**self.s,"destination":"mock","promptSha256":hashlib.sha256(b"synthetic prompt").hexdigest(),"referenceHashes":[],"approved":True}
  self.task=m.build_task(self.s,self.consent,"mock","synthetic prompt",[])
  self.media=b"\x89PNG\r\n\x1a\nsynthetic"
  self.receipt={**self.s,"destination":"mock","assetId":"mock-1","mediaType":"image/png","sha256":hashlib.sha256(self.media).hexdigest(),"rightsStatus":"review-required"}
 def test_valid(self):
  r=m.inspect_return(self.task,self.receipt,self.media,self.s,set());self.assertFalse(r["locked"]);self.assertFalse(r["projectMutated"])
 def test_no_consent(self):
  with self.assertRaises(ValueError):m.build_task(self.s,{},"mock","synthetic prompt",[])
 def test_wrong_project(self):
  with self.assertRaises(ValueError):m.inspect_return(self.task,self.receipt,self.media,{**self.s,"projectId":"other"},set())
 def test_duplicate(self):
  with self.assertRaises(ValueError):m.inspect_return(self.task,self.receipt,self.media,self.s,{"mock-1"})
 def test_wrong_bytes(self):
  with self.assertRaises(ValueError):m.inspect_return(self.task,self.receipt,self.media+b"bad",self.s,set())
if __name__=="__main__":unittest.main()
