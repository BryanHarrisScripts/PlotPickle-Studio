import copy
import hashlib
import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parent
audit = runpy.run_path(str(ROOT / "studio-scene-audit.py"))["audit"]


class DashboardTest(unittest.TestCase):
    def setUp(self):
        def p(i, b, m, s, kind="action"):
            return {"id": i, "blockNumber": b, "miniBlockNumber": m, "sceneNumber": s, "type": kind, "text": i}
        doc = json.dumps({"id": "qa-score", "revision": 4, "sourceEvidence": {"screenplay": {"passages": [
            p("opening-caption", 1, 1, 0), p("heading-only", 2, 1, 3, "scene-heading"),
            p("lead", 3, 1, 4), p("turn", 3, 2, 4), p("payoff", 4, 1, 5), p("unmapped", None, None, 6),
            p("reveal", 4, 3, 7),
        ]}}})
        digest = hashlib.sha256(doc.encode()).hexdigest()
        self.cp = {"schema": "plotpickle.continue-checkpoint.v1", "active": {
            "projectId": "qa-score", "sourceRevision": 4, "ppfSha256": digest, "studioRevision": 2}}
        self.state = {"project": {"id": "qa-score", "sourceRevision": 4, "ppfSha256": digest},
                      "revision": 2, "sourceDocument": doc}
        def finding(p, i, blocks, status, authority, refs):
            return dict(panel=p,id=i,blocks=blocks,status=status,authority=authority,passageIds=refs,label=i)
        self.notes = {"project": {"id": "qa-score", "revision": 4, "sha256": digest}, "evidenceDashboard": {
            "lens": "nonlinear", "blockReviews": [
                dict(block=3,status="complete",authority="creator-confirmed",passageIds=["turn"],label="Creator considers this Block done"),
                dict(block=4,status="complete",authority="provisional",passageIds=["payoff"],label="Tentatively complete")],
            "findings": [
                finding("observed-links","link-1",[3,4],"supported","creator-confirmed",["turn","payoff"]),
                finding("observed-links","link-2",[3],"unknown","provisional",[]),
                finding("scene-contributions","contribution",[3],"supported","provisional",["lead","turn"]),
                finding("reviewed-information","gap-in-reveal",[4],"gap","provisional",["reveal"])]}}

    def run_dashboard(self, after=None):
        return audit(self.cp, self.state, self.notes, after or self.cp, evidence_dashboard=True)

    def test_mapped_coverage_is_not_confirmed_completion(self):
        initial = copy.deepcopy((self.cp, self.state, self.notes))
        r = self.run_dashboard()
        d = r["evidenceDashboard"]
        self.assertEqual(d["blockCompletion"]["confirmedComplete"], {"numerator": 1, "denominator": 24, "percent": 4.2})
        self.assertEqual(d["blockCompletion"]["status"], "partial-review")
        self.assertEqual(d["blockCompletion"]["provisionalCompleteBlockIds"], [4])
        self.assertEqual(len(d["blockCompletion"]["notCreatorReviewedBlockIds"]), 23)
        self.assertEqual(d["mappedDraftCoverage"]["blocks"]["numerator"], 2)
        self.assertEqual(d["mappedDraftCoverage"]["miniBlocks"], {"numerator": 4, "denominator": 96, "percent": 4.2})
        self.assertEqual(d["mappedDraftCoverage"]["draftPassagesWithoutBlock"], 1)
        self.assertIn(2, d["mappedDraftCoverage"]["emptyOnSavedMap"])
        self.assertEqual(len(d["blocks"]), 24)
        self.assertFalse(r["projectMutated"] or r["timelineMutated"])
        self.assertEqual(initial, (self.cp, self.state, self.notes))
        self.assertEqual(r, self.run_dashboard())

    def test_unknown_no_grade_separate_sources_and_citations(self):
        d = self.run_dashboard()["evidenceDashboard"]
        link = d["evidencePanels"]["observed-links"]
        self.assertEqual((link["supported"],link["unknown"],link["creatorConfirmed"],link["provisional"]), (1,1,1,1))
        self.assertEqual(link["supportAmongResolved"]["denominator"], 1)
        self.assertIsNone(link["reportCardRate"])
        self.assertEqual(d["evidencePanels"]["reviewed-information"]["checks"][0]["evidence"][0]["passageId"], "reveal")
        self.assertEqual(d["evidencePanels"]["reviewed-information"]["gaps"], 1)
        self.assertNotIn("overallScore", d)

    def test_no_review_not_zero_or_perfect_and_opt_out(self):
        self.notes["evidenceDashboard"] = {"panels":[]}
        d = self.run_dashboard()["evidenceDashboard"]
        self.assertEqual(d["evidencePanels"], {})
        self.assertIsNone(d["blockCompletion"]["confirmedComplete"]["percent"])
        self.assertEqual(d["blockCompletion"]["status"], "not-assessed")

    def test_report_card_discloses_sample_and_source(self):
        md = self.run_dashboard()["reportMarkdown"]
        self.assertIn("1/24 (4.2%)", md)
        self.assertIn("No panel grade while checks remain unknown", md)
        self.assertIn("Block 4 / reveal", md)
        self.assertIn("No combined grade", md)

    def pin_mini_story(self):
        d = {"id": "qa-score", "revision": 4, "sourceEvidence": {"screenplay": {"passages": [
            {"id": f"b{b}m{m}", "text": f"Draft beat {b}-{m}", "blockNumber": b,
             "miniBlockNumber": m, "sceneNumber": b, "type": "action"}
            for b in range(1, 25) for m in range(1, 5)]}}}
        raw = json.dumps(d)
        digest = hashlib.sha256(raw.encode()).hexdigest()
        self.state["sourceDocument"] = raw
        self.cp["active"]["ppfSha256"] = digest
        self.state["project"]["ppfSha256"] = digest
        self.notes["project"]["sha256"] = digest

    @staticmethod
    def mini(b, m, status="complete", authority="creator-confirmed"):
        return dict(block=b, miniBlock=m, status=status, authority=authority,
                    passageIds=[f"b{b}m{m}"], label="Fictional Mini-Block review")

    def test_equal_block_mean_and_120_page_equivalent(self):
        self.pin_mini_story()
        self.notes["evidenceDashboard"] = {"panels": [], "miniBlockReviews": [
            self.mini(b, m, "complete" if b <= 12 or m <= 2 else "needs-work")
            for b in range(1, 25) for m in range(1, 5)]}
        out = self.run_dashboard()
        d = out["evidenceDashboard"]
        self.assertEqual([row["progress"]["percent"] for row in d["blocks"]], [100]*12+[50]*12)
        self.assertEqual(d["scriptProgress"]["averagePercent"], 75)
        self.assertEqual(d["blockCompletion"]["confirmedComplete"]["percent"],50)
        self.assertEqual(d["scriptProgress"]["plannedPages"], 120)
        self.assertEqual(d["scriptProgress"]["plannedPageEquivalent"], 90)
        self.assertIn("90.0 of 120 planned-page equivalents", out["reportMarkdown"])
        self.assertFalse(out["projectMutated"] or out["timelineMutated"])

    def test_unreviewed_and_provisional_are_not_zero_or_complete(self):
        self.pin_mini_story()
        self.notes["evidenceDashboard"] = {"miniBlockReviews": [
            self.mini(1, 1), self.mini(1, 2), self.mini(1, 3, "needs-work"),
            self.mini(1, 4, authority="provisional")]}
        d = self.run_dashboard()["evidenceDashboard"]
        first = d["blocks"][0]["progress"]
        self.assertEqual((first["confirmedMinimumPercent"],first["possibleMaximumPercent"]), (50,75))
        self.assertIsNone(first["percent"])
        self.assertIsNone(d["scriptProgress"]["averagePercent"])
        self.assertEqual(d["scriptProgress"]["confirmedMinimumPageEquivalent"], 2.5)
        self.assertEqual(d["scriptProgress"]["possibleMaximumPageEquivalent"], 118.8)
        self.assertEqual(d["mappedDraftCoverage"]["blocks"]["percent"], 100)

    def test_wrong_mini_block_and_contradictory_confirmation_fail_closed(self):
        self.pin_mini_story()
        row = self.mini(1, 2); row["passageIds"] = ["b1m1"]
        self.notes["evidenceDashboard"] = {"miniBlockReviews":[row]}
        with self.assertRaisesRegex(ValueError, "outside the reviewed Mini-Block"):
            self.run_dashboard()
        row.update(passageIds=["b1m2"], status="needs-work")
        self.notes["evidenceDashboard"]["blockReviews"] = [
            dict(block=1,status="complete",authority="creator-confirmed",passageIds=["b1m1"],label="Contradictory")]
        with self.assertRaisesRegex(ValueError, "conflicts"):
            self.run_dashboard()
        self.notes["evidenceDashboard"]={"plannedPages":True}
        with self.assertRaisesRegex(ValueError, "page target"):
            self.run_dashboard()

    def test_invalid_completion_scope_repeated_evidence_and_stale_fail_closed(self):
        raw = self.notes["evidenceDashboard"]
        raw["blockReviews"][0]["passageIds"] = ["payoff"]
        with self.assertRaisesRegex(ValueError, "outside the reviewed Blocks"):
            self.run_dashboard()
        raw["blockReviews"][0]["passageIds"] = ["turn"]
        dup = copy.deepcopy(raw["findings"][0]);dup["id"]="new-id"
        raw["findings"].append(dup)
        with self.assertRaisesRegex(ValueError, "counted twice"):
            self.run_dashboard()
        stale=copy.deepcopy(self.cp);stale["active"]["sourceRevision"] -= 1
        with self.assertRaisesRegex(ValueError, "Studio changed"):
            self.run_dashboard(stale)
        raw["findings"].pop()
        self.notes["project"]["revision"]=3
        with self.assertRaisesRegex(ValueError, "do not match"):
            self.run_dashboard()


if __name__ == "__main__":
    unittest.main()
