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
 def test_selected_block_boundaries_and_payoff(self):
  import copy,runpy
  audit=runpy.run_path(str(Path(__file__).with_name("studio-scene-audit.py")))["audit"]
  def passage(ref,scene,block,text):
   return {"id":ref,"sceneNumber":scene,"blockNumber":block,"miniBlockNumber":1,"text":text}
  passages=[passage("before",1,6,"Before the selected Block."),
    passage("key",1,7,"Mara hides a spare key."),passage("bell",1,7,"An unexplained bell rings."),
    passage("door",2,7,"Mara opens the door with the spare key."),
    passage("outside",2,8,"The source's next Block continues this same scene.")]
  passages.extend(passage("large-"+str(i),i,8,"Different saved scene.") for i in range(3,8))
  doc=json.dumps({"id":"blocks","revision":9,"sourceEvidence":{"screenplay":{"passages":passages}}})
  digest=hashlib.sha256(doc.encode()).hexdigest()
  checkpoint={"schema":"plotpickle.continue-checkpoint.v1","active":{
    "projectId":"blocks","sourceRevision":9,"ppfSha256":digest,"studioRevision":1}}
  state={"project":{"id":"blocks","sourceRevision":9,"ppfSha256":digest},"revision":1,"sourceDocument":doc}
  ev=lambda *ids: {"confirmed":False,"passageIds":list(ids)}
  q={"project":{"id":"blocks","revision":9,"sha256":digest},"sequenceLens":"observational",
     "scenes":[{"id":"scene-1","functions":["setup"],**ev("key","bell")}],
     "setups":[{"id":"key","sceneId":"scene-1",**ev("key")},{"id":"bell","sceneId":"scene-1",**ev("bell")}],
     "payoffs":[{"setupId":"key","sceneId":"scene-2",**ev("door")}]}
  initial=copy.deepcopy((state,q,checkpoint))
  out=audit(checkpoint,state,q,checkpoint,block=7)
  self.assertEqual(out["sequenceAudit"]["block"],7)
  self.assertEqual(out["sequenceAudit"]["sourceOrder"],["scene-1","scene-2"])
  self.assertEqual(out["sequenceAudit"]["coverage"]["savedPassagesInBlock"],3)
  self.assertEqual(out["sequenceAudit"]["sceneContributions"][1]["status"],"unknown")
  self.assertEqual(out["sceneAudit"]["setupPayoffs"][0]["status"],"unknown_in_slice")
  self.assertEqual(out["sceneAudit"]["setupPayoffs"][1]["payoffs"],[{"sceneId":"scene-2","passageIds":["door"]}])
  self.assertEqual({c["block"] for c in out["coordinates"]},{7})
  self.assertNotIn("outside",json.dumps(out))
  self.assertFalse(out["projectMutated"])
  self.assertEqual(initial,(state,q,checkpoint))
  self.assertEqual(out,audit(checkpoint,state,q,checkpoint,block=7))
  wrong=copy.deepcopy(q);wrong["payoffs"][0]["passageIds"]=["outside"]
  with self.assertRaisesRegex(ValueError,"outside the selected Block"):audit(checkpoint,state,wrong,checkpoint,block=7)
  changed=copy.deepcopy(checkpoint);changed["active"]["studioRevision"]=2
  with self.assertRaisesRegex(ValueError,"Studio changed"):audit(checkpoint,state,q,changed,block=7)
  large=audit(checkpoint,state,{"project":q["project"]},checkpoint,block=8)
  self.assertEqual(large["sequenceAudit"]["coverage"]["scenesInSelection"],6)
  self.assertEqual(large["sequenceAudit"]["coverage"]["scenesWithProposedContribution"],0)
  for bad in (0,25,True):
   with self.assertRaisesRegex(ValueError,"Select one Story Map Block"):audit(checkpoint,state,q,checkpoint,block=bad)
  with self.assertRaisesRegex(ValueError,"No saved passages"):audit(checkpoint,state,q,checkpoint,block=9)
if __name__=="__main__":unittest.main()
