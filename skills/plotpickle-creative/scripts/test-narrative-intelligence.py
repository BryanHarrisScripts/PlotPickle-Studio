import importlib.util, hashlib, json, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("native",Path(__file__).with_name("narrative-intelligence.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class TestNative(unittest.TestCase):
 def setUp(self):
  self.b=json.dumps({"id":"synthetic","revision":1,"sourceEvidence":{"screenplay":{"passages":[{"id":"p","text":"Synthetic"}]}}}).encode()
  self.e={"confirmed":True,"passageIds":["p"]}
  self.a={"project":{"id":"synthetic","revision":1,"sha256":hashlib.sha256(self.b).hexdigest()},"scenes":[{"id":"a","u":0,"functions":["setup"],**self.e},{"id":"b","u":1,"functions":["payoff"],**self.e}]}
 def test_unknown(self):
  r=m.analyze(self.b,self.a);self.assertIsNone(r["causalBinding"]["ratio"]);self.assertEqual(r["transitionCoverage"]["ratio"],0);self.assertEqual(r["coordinates"][-1]["miniBlock"],96);self.assertFalse(r["projectMutated"])
 def test_confirmed(self):
  self.a.update(transitions=[{"from":"a","to":"b","relation":"cause",**self.e}],setups=[{"id":"s","sceneId":"a",**self.e}],payoffs=[{"setupId":"s","sceneId":"b",**self.e}],characterStates=[{"characterId":"c","sceneId":"a","state":"afraid",**self.e},{"characterId":"c","sceneId":"b","state":"brave",**self.e}])
  r=m.analyze(self.b,self.a);self.assertEqual(r["causalBinding"]["ratio"],1);self.assertEqual(r["observedSetupPayoff"]["ratio"],1);self.assertEqual(r["characterProgression"][0]["changes"]["ratio"],1);self.assertEqual(r,m.analyze(self.b,self.a))
 def test_stale(self):
  self.a["project"]["revision"]=2
  with self.assertRaises(ValueError):m.analyze(self.b,self.a)
 def test_invalid(self):
  self.a["scenes"][0]["passageIds"]=["foreign"]
  with self.assertRaises(ValueError):m.analyze(self.b,self.a)
 def test_unconfirmed(self):
  self.a["scenes"][0]["confirmed"]=False
  with self.assertRaises(ValueError):m.analyze(self.b,self.a)
 def test_source_bound_preview(self):
  data={"id":"synthetic","revision":1,"sourceEvidence":{"screenplay":{"passages":[{"id":"p1","text":"A","sceneNumber":1,"blockNumber":3,"miniBlockNumber":2},{"id":"p2","text":"B","sceneNumber":2,"blockNumber":3,"miniBlockNumber":3}]}}}
  b=json.dumps(data).encode()
  a={"project":{"id":"synthetic","revision":1,"sha256":hashlib.sha256(b).hexdigest()},"scenes":[{"id":"scene-1","passageIds":["p1"],"confirmed":False},{"id":"scene-2","passageIds":["p2"],"confirmed":False}],"transitions":[{"from":"scene-1","to":"scene-2","relation":"cause","passageIds":["p1","p2"],"confirmed":False}]}
  r=m.analyze(b,a,preview=True)
  self.assertEqual(r["approvalStatus"],"unconfirmed-preview")
  self.assertEqual(r["coordinates"][0]["globalMiniBlock"],10)
  self.assertEqual(r["coordinates"][0]["miniBlock"],2)
  self.assertEqual(r,m.analyze(b,a,preview=True))
  with self.assertRaises(ValueError):m.analyze(b,a)
  a["scenes"][0]["passageIds"]=["p2"]
  with self.assertRaises(ValueError):m.analyze(b,a,preview=True)
if __name__=="__main__":unittest.main()
