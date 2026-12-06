import copy
import json
from pathlib import Path
import runpy
import unittest

impl = runpy.run_path(str(Path(__file__).with_name("studio-storyboard-audience.py")))
review,digest = impl["pair_review"],impl["digest"]


class StoryboardReviewTests(unittest.TestCase):
    def setUp(self):
        self.bytes={1:b"fictional-frame-one",2:b"fictional-frame-two"}
        document={"id":"fixture","revision":5,"sourceEvidence":{"screenplay":{"passages":[
          {"id":"p1","blockNumber":1,"miniBlockNumber":1},{"id":"p2","blockNumber":1,"miniBlockNumber":1},
          {"id":"elsewhere","blockNumber":1,"miniBlockNumber":2}]}}}
        raw=json.dumps(document); h=digest(raw.encode())
        self.b={"schema":"plotpickle.continue-checkpoint.v1","fingerprint":"fixture-pin","active":{
          "projectId":"fixture","sourceRevision":5,"ppfSha256":h,"studioRevision":7}}
        self.a=copy.deepcopy(self.b)
        self.s={"project":{"id":"fixture","sourceRevision":5,"ppfSha256":h},"sourceDocument":raw,"revision":7,
                "shots":[{"shot":n,"address":{"block":1,"miniBlock":1,"shot":n},"mediaVerified":True,
                          "passageIds":[f"p{n}"],"sha256":digest(self.bytes[n])} for n in (1,2)]}
        self.n={"project":{"id":"fixture","revision":5,"sha256":h},"question":"Where are we?",
                "observations":[{"shot":i,"sha256":digest(self.bytes[i]),"passageIds":[f"p{i}"],
                                 "detail":"Visible sign."} for i in (1,2)],"reading":"Could be one place."}

    def run_review(self, order=(1,2)):
        return review(self.b,self.s,self.a,order,self.bytes,self.n)

    def test_pass_read_only(self):
        b=copy.deepcopy((self.b,self.s,self.a,self.bytes,self.n))
        r=self.run_review()
        self.assertEqual(r["status"],"provisional")
        self.assertEqual([f["passageIds"] for f in r["frames"]],[["p1"],["p2"]])
        self.assertFalse(r["projectMutated"] or r["timelineMutated"])
        self.assertEqual((self.b,self.s,self.a,self.bytes,self.n),b)

    def test_unknown_if_either_frame_unreviewed(self):
        del self.n["reading"]
        self.n["observations"].pop()
        self.assertEqual(self.run_review()["status"],"unknown")

    def test_rejects_reading_for_unreviewed_pair(self):
        self.n["observations"].pop()
        with self.assertRaisesRegex(ValueError,"both frames"):self.run_review()

    def test_stale_and_wrong_project(self):
        self.a["active"]["studioRevision"]+=1
        with self.assertRaisesRegex(ValueError,"changed"):self.run_review()
        self.a=copy.deepcopy(self.b); self.s["project"]["id"]="wrong"
        with self.assertRaisesRegex(ValueError,"wrong project"):self.run_review()

    def test_denied_checkpoint(self):
        self.b["active"]=None
        with self.assertRaisesRegex(ValueError,"authorized"):self.run_review()

    def test_drifted_bytes(self):
        self.bytes[2]+=b"?"
        with self.assertRaisesRegex(ValueError,"mismatched"):self.run_review()

    def test_mini_block_and_wrong_link(self):
        self.s["shots"][1]["address"]["miniBlock"]=2
        with self.assertRaisesRegex(ValueError,"passage"):self.run_review()
        self.s["shots"][1]["passageIds"]=["elsewhere"]
        with self.assertRaisesRegex(ValueError,"same Mini-Block"):self.run_review()

    def test_wrong_frame_citation(self):
        self.n["observations"][0]["passageIds"]=["p2"]
        with self.assertRaisesRegex(ValueError,"Observation"):self.run_review()

    def test_ambiguous_and_reversed_shots(self):
        with self.assertRaisesRegex(ValueError,"order"):self.run_review((2,1))
        self.s["shots"].append(self.s["shots"][1])
        with self.assertRaisesRegex(ValueError,"ambiguous"):self.run_review()


if __name__ == "__main__":
    unittest.main(verbosity=2)
