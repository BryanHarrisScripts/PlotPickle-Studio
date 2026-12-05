import copy
import hashlib
import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parent
audit = runpy.run_path(str(ROOT / "studio-scene-audit.py"))["audit"]


def sentence(ref, block, scene):
    return dict(id=ref, blockNumber=block, sceneNumber=scene, miniBlockNumber=1, text=ref)


class WholeBlockPreview(unittest.TestCase):
    def setUp(self):
        self.passages = [sentence("previous", 6, 1), sentence("lead-in", 7, 1), sentence("setup", 7, 2),
                         sentence("payoff", 8, 2), sentence("exit", 8, 3), sentence("following", 9, 3)]
        self.notes = {"blockReorder": {"lens": "reveal-first", "dependencies": [{
            "relation": "setup-payoff", "first": {"block": 7, "passageId": "setup"},
            "second": {"block": 8, "passageId": "payoff"}, "label": "Setup supports payoff", "confirmed": False}],
            "hypotheses": [{"direction": "possible-gain", "evidence": {"block": 8, "passageId": "payoff"},
                            "label": "An earlier outcome could raise a new question."}]}}
        self.pin()

    def pin(self):
        doc = json.dumps({"id": "fictional", "revision": 1, "sourceEvidence": {"screenplay": {"passages": self.passages}}})
        digest = hashlib.sha256(doc.encode()).hexdigest()
        self.state = {"project": {"id": "fictional", "sourceRevision": 1, "ppfSha256": digest},
                      "revision": 2, "sourceDocument": doc}
        self.cp = {"schema": "plotpickle.continue-checkpoint.v1", "active": {
            "projectId": "fictional", "sourceRevision": 1, "ppfSha256": digest, "studioRevision": 2}}
        self.notes["project"] = {"id": "fictional", "revision": 1, "sha256": digest}

    def compare(self, pair=(8, 7), final=None):
        return audit(self.cp, self.state, self.notes, final or self.cp, compare_blocks=pair)

    def test_flags_dependency_and_split_scene_without_edits(self):
        before = copy.deepcopy((self.cp, self.notes, self.state))
        out = self.compare()
        c = out["blockOrderComparison"]
        self.assertEqual(c["savedLocalWindow"], [6, 7, 8, 9])
        self.assertEqual(c["alternateLocalWindow"], [6, 8, 7, 9])
        self.assertEqual([x["sceneId"] for x in c["sceneBoundaryChanges"]], ["scene-1", "scene-2", "scene-3"])
        self.assertTrue(c["sceneBoundaryChanges"][1]["reversedFragments"])
        self.assertEqual(c["reviewedDependencies"][0]["status"], "order-reversed")
        self.assertEqual(c["hypotheses"][0]["status"], "hypothesis")
        self.assertFalse(out["projectMutated"] or out["timelineMutated"])
        self.assertEqual(out, self.compare())
        self.assertEqual(before, (self.cp, self.notes, self.state))

    def test_independent_move_is_not_reported_as_broken(self):
        self.passages = [sentence("setup", 7, 1), sentence("payoff", 8, 2)]
        self.pin()
        self.notes["blockReorder"]["dependencies"][0]["relation"] = "independent"
        c = self.compare()["blockOrderComparison"]
        self.assertEqual(c["sceneBoundaryChanges"], [])
        self.assertEqual(c["reviewedDependencies"][0]["status"], "independent-as-reviewed")
        self.assertIn("unknown", c["limits"][-1])

    def test_front_matter_is_counted_but_not_treated_as_a_scene(self):
        self.passages.insert(0, sentence("opening without heading", 7, 0))
        self.pin()
        row = self.compare()["blockOrderComparison"]["blocks"][0]
        self.assertEqual(row["unscenedPassageCount"], 1)
        self.assertNotIn("scene-0", row["sceneIds"])

    def test_nonadjacent_saved_order_or_empty_block_rejected(self):
        with self.assertRaisesRegex(ValueError, "adjacent"):
            self.compare((9, 7))
        with self.assertRaisesRegex(ValueError, "not the saved order"):
            self.compare((7, 8))
        self.passages = [sentence("setup", 7, 1)]
        self.pin()
        with self.assertRaisesRegex(ValueError, "Both selected Blocks"):
            self.compare()

    def test_cross_block_wrong_pin_and_stale_rejected(self):
        self.notes["blockReorder"]["dependencies"][0]["second"]["passageId"] = "following"
        with self.assertRaisesRegex(ValueError, "does not belong"):
            self.compare()
        self.notes["project"]["revision"] = 0
        with self.assertRaisesRegex(ValueError, "notes do not match"):
            self.compare()
        changed = copy.deepcopy(self.cp)
        changed["active"]["studioRevision"] += 1
        with self.assertRaisesRegex(ValueError, "Studio changed"):
            self.compare(final=changed)


if __name__ == "__main__":
    unittest.main()
