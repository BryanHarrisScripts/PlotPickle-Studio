import copy
import hashlib
import json
from pathlib import Path
import runpy
import unittest

audit = runpy.run_path(str(Path(__file__).with_name("studio-scene-audit.py")))["audit"]


class HandoffTests(unittest.TestCase):
    def setUp(self):
        self.document = {
            "structure": {"blocks": [{"number": n, "sequenceNumber": (n + 1) // 2,
                                      "actNumber": (n - 1) // 6 + 1, "planningLockedAt": "fixture"}
                                     for n in range(1, 9)]},
            "sourceEvidence": {"screenplay": {"passages": [
                {"id": f"p{n}", "blockNumber": n, "sceneNumber": 2 if n == 3 else n,
                 "type": "action", "text": "Fictional beat."} for n in range(1, 9)]}},
        }
        self.notes = {"sequenceHandoff": {
            "question": "What should viewers know?",
            "findings": [{"kind": "open_question", "reading": "A possibility, not a defect.",
                          "before": ["p2"], "after": ["p3"]}]}}

    def review(self, first=1, *, stale=False, wrong=False, denied=False, drift=False):
        raw = json.dumps(self.document)
        digest = hashlib.sha256(raw.encode()).hexdigest()
        self.notes["project"] = {"id": "qa", "revision": 7, "sha256": digest}
        active = {"projectId": "qa", "sourceRevision": 7, "ppfSha256": digest, "studioRevision": 2}
        before = {"schema": "plotpickle.continue-checkpoint.v1", "active": active}
        after = copy.deepcopy(before)
        if denied:
            before["active"] = None
        if stale:
            after["active"]["studioRevision"] += 1
        state = {"project": {"id": "other" if wrong else "qa", "sourceRevision": 7, "ppfSha256": digest},
                 "revision": 2, "sourceDocument": raw + (" " if drift else "")}
        original = copy.deepcopy((before, state, self.notes, after))
        out = audit(before, state, self.notes, after, sequence_handoff=first)
        self.assertEqual(original, (before, state, self.notes, after))
        self.assertFalse(out["projectMutated"] or out["timelineMutated"])
        return out["sequenceHandoff"]

    def test_two_sequences_split_scene(self):
        self.document["structure"]["blocks"][0]["title"] = "Provisional"
        out = self.review()
        self.assertEqual(out["blocks"], [1, 2, 3, 4])
        self.assertTrue(out["boundary"]["sameScene"])
        self.assertTrue(out["boundary"]["provisionalMap"])
        self.assertEqual(out["findings"][0]["status"], "provisional")

    def test_cross_act_unknown_without_findings(self):
        self.notes["sequenceHandoff"]["findings"] = []
        out = self.review(3)
        self.assertEqual(out["acts"], [1, 2])
        self.assertEqual(out["reviewStatus"], "unknown")
        self.assertFalse(out["boundary"]["sameScene"])

    def test_rejects_cross_scope_citations(self):
        for ref in ("p3", "p5", "fabricated"):
            with self.subTest(ref=ref), self.assertRaisesRegex(ValueError, "Citation"):
                self.notes["sequenceHandoff"]["findings"][0]["before"] = [ref]
                self.review()

    def test_fails_closed_on_bad_source(self):
        for key in ("stale", "wrong", "denied", "drift"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                self.review(**{key: True})

    def test_rejects_bad_map_and_missing_evidence(self):
        with self.assertRaisesRegex(ValueError, "consecutive"):
            self.review(12)
        script = self.document["sourceEvidence"]["screenplay"]
        script["passagesTruncated"] = True
        with self.assertRaisesRegex(ValueError, "truncated"):
            self.review()
        script["passagesTruncated"] = False
        script["passages"] = script["passages"][1:]
        with self.assertRaisesRegex(ValueError, "substantive"):
            self.review()
        self.document["structure"]["blocks"][1]["sequenceNumber"] = 4
        with self.assertRaisesRegex(ValueError, "mapping"):
            self.review()


if __name__ == "__main__":
    unittest.main()
