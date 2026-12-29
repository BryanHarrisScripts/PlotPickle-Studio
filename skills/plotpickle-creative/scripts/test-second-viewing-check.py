import copy
import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location("second",Path(__file__).with_name("second-viewing-check.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

def fixture():
    pin={"projectId":"fictional-glove","sha256":"a"*64,"revision":2}
    source={"pin":pin,"passages":[
        {"id":"early","scene":"bench","presentation":0,"observation":"A woman moves a spare glove onto an empty place."},
        {"id":"context","scene":"walk","presentation":1,"observation":"A visitor searches for a familiar meeting place."},
        {"id":"later","scene":"return","presentation":2,"observation":"The visitor recognizes the glove as a meeting marker."}]}
    plan={"pin":dict(pin),"selectedScene":"bench",
          "first":{"evidence":["early"],"purpose":"Establish a waiting person and an open question.","readerType":"familiar-reader-simulation"},
          "reread":{"laterEvidence":["later"],"readingKind":"complicated","claimsEarlierClue":True,"earlierClue":["early"]},
          "ambiguity":{"essentialCauseUnresolved":False,"causalEvidence":[]},
          "motifs":[{"earlier":["early"],"later":["later"],"meaningChanged":True,"changedContext":"Object becomes a recognizable connection."}],
          "presentationOrder":{"current":["early","context","later"],"alternative":["context","early","later"],"state":"proposal"}}
    return source,plan

class Review(unittest.TestCase):
    def evaluate(self,change=lambda s,p:None):
        src,plan=fixture();change(src,plan);prior=copy.deepcopy((src,plan));r=m.inspect(src,plan)
        self.assertEqual((src,plan),prior)
        for k in ("sourceAuthenticated","actualAudienceResponseVerified","qualityScoreAssigned","projectWritten","generationAuthorized","saveLockVerified"):
            self.assertFalse(r[k])
        return {x["code"] for x in r["findings"]}
    def test_honest_reinterpretation(self):self.assertEqual(self.evaluate(),set())
    def test_first_read_can_remain(self):self.assertEqual(self.evaluate(lambda s,p:p["reread"].update(readingKind="retained")),set())
    def test_first_reread_do_not_conflate(self):self.assertIn("first-pass-leak",self.evaluate(lambda s,p:p["first"]["evidence"].append("later")))
    def test_fabricated_clue(self):
        codes=self.evaluate(lambda s,p:p["reread"].update(earlierClue=["invented"]))
        self.assertTrue({"unplanted-clue","unknown-evidence"}<=codes)
    def test_unknown_later_evidence(self):self.assertIn("later-unknown",self.evaluate(lambda s,p:p["reread"].update(laterEvidence=[])))
    def test_declared_proposal_not_source(self):
        self.assertEqual(self.evaluate(lambda s,p:p["reread"].update(readingKind="proposal",laterEvidence=[],claimsEarlierClue=False)),set())
    def test_intentional_ambiguity_not_error(self):
        self.assertEqual(self.evaluate(lambda s,p:p["ambiguity"].update(factualQuestionOpen=True)),set())
    def test_missing_causal_link_question(self):
        self.assertIn("cause-question",self.evaluate(lambda s,p:p["ambiguity"].update(essentialCauseUnresolved=True)))
    def test_literal_motif_not_defect(self):
        self.assertEqual(self.evaluate(lambda s,p:p["motifs"][0].update(meaningChanged=False,changedContext="")),set())
    def test_motif_changed_meaning_needs_context(self):
        self.assertIn("motif-context",self.evaluate(lambda s,p:p["motifs"][0].update(changedContext="")))
    def test_chronological_and_nonlinear_both_valid(self):
        self.assertEqual(self.evaluate(lambda s,p:p["presentationOrder"].update(alternative=["early","context","later"])),set())
    def test_order_not_a_license_to_invent(self):
        self.assertIn("order-scope",self.evaluate(lambda s,p:p["presentationOrder"].update(alternative=["early","later"])))
    def test_simulation_not_real_prediction(self):
        self.assertIn("no-prediction",self.evaluate(lambda s,p:p.update(claimsAudiencePrediction=True)))
        self.assertIn("reader-notes",self.evaluate(lambda s,p:p["first"].update(readerType="actual-notes")))
    def test_no_added_grade(self):self.assertIn("no-score",self.evaluate(lambda s,p:p.update(score=8)))
    def test_stale_source(self):self.assertEqual(self.evaluate(lambda s,p:p["pin"].update(revision=3)),{"source-pin"})

if __name__=="__main__":unittest.main()
