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

 def test_preview_scene_audit(self):
  passages=[{"id":"p1","text":"The clerk pockets the last key.","sceneNumber":1},
            {"id":"p2","text":"With that key, the clerk opens the locked booth.","sceneNumber":2},
            {"id":"p3","text":"A bell rings outside.","sceneNumber":3}]
  b=json.dumps({"id":"test","revision":3,"sourceEvidence":{"screenplay":{"passages":passages}}}).encode()
  e=lambda *ids: {"passageIds":list(ids),"confirmed":False}
  a={"project":{"id":"test","revision":3,"sha256":hashlib.sha256(b).hexdigest()},
     "scenes":[{"id":f"scene-{i}",**e(f"p{i}")} for i in (1,2,3)],
     "transitions":[{"from":"scene-1","to":"scene-2","relation":"cause",**e("p1","p2")}],
     "setups":[{"id":"key","sceneId":"scene-1",**e("p1")},
               {"id":"bell","sceneId":"scene-3",**e("p3")}],
     "payoffs":[{"setupId":"key","sceneId":"scene-2",**e("p2")}]}
  original=json.dumps(a,sort_keys=True)
  result=m.analyze(b,a,preview=True)
  audit=result["sceneAudit"]
  self.assertEqual(audit["transitions"],[
    {"from":"scene-1","to":"scene-2","relation":"cause","status":"annotated","passageIds":["p1","p2"]},
    {"from":"scene-2","to":"scene-3","relation":"unknown","status":"unknown","passageIds":[]}])
  self.assertEqual(audit["setupPayoffs"],[
    {"setupId":"bell","sceneId":"scene-3","passageIds":["p3"],"status":"unknown_in_slice","payoffs":[]},
    {"setupId":"key","sceneId":"scene-1","passageIds":["p1"],"status":"observed_in_slice",
     "payoffs":[{"sceneId":"scene-2","passageIds":["p2"]}]}])
  self.assertFalse(result["projectMutated"])
  self.assertEqual(original,json.dumps(a,sort_keys=True))
  self.assertEqual(result,m.analyze(b,a,preview=True))
  a["project"]["revision"]=2
  with self.assertRaisesRegex(ValueError,"Source revision/hash mismatch"):m.analyze(b,a,preview=True)
  a["project"]["revision"]=3
  a["setups"][0]["passageIds"]=["p2"]
  with self.assertRaisesRegex(ValueError,"Setup passage"):m.analyze(b,a,preview=True)
  a["setups"][0]["passageIds"]=["p1"]
  a["payoffs"][0]["passageIds"]=["p1"]
  with self.assertRaisesRegex(ValueError,"Payoff passage"):m.analyze(b,a,preview=True)
 def test_active_studio_handoff(self):
  import copy,runpy
  audit=runpy.run_path(str(Path(__file__).with_name("studio-scene-audit.py")))["audit"]
  p={"id":"fictional","revision":8,"sourceEvidence":{"screenplay":{"passages":[
      {"id":"a","sceneNumber":1,"text":"A key is hidden."},{"id":"b","sceneNumber":2,"text":"The key opens the door."}]}}}
  doc=json.dumps(p);digest=hashlib.sha256(doc.encode()).hexdigest()
  active={"projectId":"fictional","sourceRevision":8,"ppfSha256":digest,"studioRevision":2}
  checkpoint={"schema":"plotpickle.continue-checkpoint.v1","active":active}
  state={"project":{"id":"fictional","sourceRevision":8,"ppfSha256":digest},"revision":2,"sourceDocument":doc}
  a={"project":{"id":"fictional","revision":8,"sha256":digest},
     "scenes":[{"id":"scene-1","confirmed":False,"passageIds":["a"]},
               {"id":"scene-2","confirmed":False,"passageIds":["b"]}],
     "transitions":[{"from":"scene-1","to":"scene-2","relation":"cause","confirmed":False,"passageIds":["a","b"]}]}
  result=audit(checkpoint,state,a,checkpoint)
  self.assertEqual(result["sceneAudit"]["transitions"][0]["passageIds"],["a","b"])
  self.assertFalse(result["projectMutated"])
  stale=copy.deepcopy(checkpoint);stale["active"]["studioRevision"]=3
  with self.assertRaisesRegex(ValueError,"Studio changed"): audit(checkpoint,state,a,stale)
  wrong=copy.deepcopy(state);wrong["project"]["id"]="other"
  with self.assertRaisesRegex(ValueError,"does not match checkpoint"): audit(checkpoint,wrong,a,checkpoint)
  wrong=copy.deepcopy(state);wrong["sourceDocument"]+=" "
  with self.assertRaisesRegex(ValueError,"bytes unavailable or changed"): audit(checkpoint,wrong,a,checkpoint)
 def test_sequence_coverage_and_long_payoff(self):
  import copy,runpy
  audit=runpy.run_path(str(Path(__file__).with_name("studio-scene-audit.py")))["audit"]
  p={"id":"sequence","revision":9,"sourceEvidence":{"screenplay":{"passages":[
      {"id":"p1","sceneNumber":1,"text":"Mara straps a spare lantern outside the ferry cabin."},
      {"id":"p2","sceneNumber":2,"text":"The wind snuffs the cabin light."},
      {"id":"p3","sceneNumber":3,"text":"The crew hears an unexplained bell."},
      {"id":"p4","sceneNumber":4,"text":"Mara relights the cabin with the spare lantern."},
      {"id":"p5","sceneNumber":5,"text":"The ferry vanishes into fog."},
      {"id":"p6","sceneNumber":6,"text":"A different summer."}]}}}
  doc=json.dumps(p);digest=hashlib.sha256(doc.encode()).hexdigest()
  checkpoint={"schema":"plotpickle.continue-checkpoint.v1","active":{
      "projectId":"sequence","sourceRevision":9,"ppfSha256":digest,"studioRevision":1}}
  state={"project":{"id":"sequence","sourceRevision":9,"ppfSha256":digest},"revision":1,"sourceDocument":doc}
  evidence=lambda *ids: {"passageIds":list(ids),"confirmed":False}
  a={"project":{"id":"sequence","revision":9,"sha256":digest},"sequenceLens":"observational",
     "scenes":[{"id":f"scene-{i}",**evidence(f"p{i}")} for i in range(1,5)],
     "transitions":[{"from":"scene-1","to":"scene-2","relation":"sequence",**evidence("p1","p2")}],
     "setups":[{"id":"lantern","sceneId":"scene-1",**evidence("p1")},
               {"id":"bell","sceneId":"scene-3",**evidence("p3")}],
     "payoffs":[{"setupId":"lantern","sceneId":"scene-4",**evidence("p4")}]}
  a["scenes"][0]["functions"]=["setup"]
  a["scenes"][2]["functions"]=[]
  snapshot=copy.deepcopy((state,a,checkpoint))
  out=audit(checkpoint,state,a,checkpoint,sequence=True)
  self.assertEqual(out["sceneAudit"]["setupPayoffs"][0]["status"],"unknown_in_slice")
  self.assertEqual(out["sceneAudit"]["setupPayoffs"][1]["payoffs"],[{"sceneId":"scene-4","passageIds":["p4"]}])
  self.assertEqual(out["sequenceAudit"]["coverage"],{
   "scenesWithProposedContribution":1,"scenesInSelection":4,
   "transitionsWithProposedLink":1,"adjacentTransitionsInSelection":3,
   "setupsWithObservedPayoff":1,"setupsReviewed":2})
  self.assertEqual(out["sequenceAudit"]["sceneContributions"][2]["status"],"unknown")
  self.assertEqual(out["sequenceAudit"]["lens"],"observational")
  self.assertEqual(out["sceneAudit"]["transitions"][0]["relation"],"sequence")
  self.assertNotIn("causalBinding",out)
  self.assertFalse(out["projectMutated"])
  self.assertEqual(snapshot,(state,a,checkpoint))
  self.assertEqual(out,audit(checkpoint,state,a,checkpoint,sequence=True))
  changed=copy.deepcopy(checkpoint);changed["active"]["studioRevision"]=2
  with self.assertRaisesRegex(ValueError,"Studio changed"):audit(checkpoint,state,a,changed,sequence=True)
  wrong=copy.deepcopy(a);wrong["payoffs"][0]["passageIds"]=["p3"]
  with self.assertRaisesRegex(ValueError,"Payoff passage"):audit(checkpoint,state,wrong,checkpoint,sequence=True)
  gap=copy.deepcopy(a);gap["scenes"].pop(1)
  with self.assertRaisesRegex(ValueError,"consecutive canonical"):audit(checkpoint,state,gap,checkpoint,sequence=True)
  with self.assertRaisesRegex(ValueError,"one scene"):audit(checkpoint,state,a,checkpoint)
  short=copy.deepcopy(a);short["scenes"]=short["scenes"][:2]
  with self.assertRaisesRegex(ValueError,"3–5"):audit(checkpoint,state,short,checkpoint,sequence=True)
  long=copy.deepcopy(a);long["scenes"].append({"id":"scene-5",**evidence("p5")})
  self.assertEqual(audit(checkpoint,state,long,checkpoint,sequence=True)["sequenceAudit"]["coverage"]["scenesInSelection"],5)
  long["scenes"].append({"id":"scene-6",**evidence("p6")})
  with self.assertRaisesRegex(ValueError,"3–5"):audit(checkpoint,state,long,checkpoint,sequence=True)
if __name__=="__main__":unittest.main()
