import copy
import hashlib
import json
from pathlib import Path
import runpy
import unittest

HERE = Path(__file__).resolve().parent


class TimingPreview(unittest.TestCase):
    def setUp(self):
        def p(i, s, text, block=7):
            return {"id": i, "sceneNumber": s, "blockNumber": block,
                    "miniBlockNumber": 1, "type": "action", "text": text}

        source = json.dumps({"id": "qa-timing", "revision": 3, "sourceEvidence": {"screenplay": {"passages": [
            p("drawer", 1, "The attendant checks the locked drawer."),
            p("ticket", 2, "A second ticket lies inside the drawer."),
            p("turned", 2, "The attendant is facing away."),
            p("closeup", 3, "In close-up, the same second ticket fills the frame."),
            p("stamp", 3, "The close-up reveals a midnight stamp on the ticket."),
            p("conflict", 3, "A later shot may depict a different ticket."),
            p("admit", 4, "At the gate the second ticket admits another passenger."),
            p("outside", 4, "The ticket is scanned again.", 8),
            p("empty", 5, "An empty dock."),
        ]}}})
        digest = hashlib.sha256(source.encode()).hexdigest()
        self.state = {"project": {"id": "qa-timing", "sourceRevision": 3, "ppfSha256": digest},
                      "revision": 2, "sourceDocument": source}
        self.cp = {"schema": "plotpickle.continue-checkpoint.v1", "active": {
            "projectId": "qa-timing", "sourceRevision": 3, "ppfSha256": digest, "studioRevision": 2}}
        def e(i, s, kind, detail, passage, review="supported"):
            return {"id": i, "sceneId": f"scene-{s}", "kind": kind, "detail": detail,
                    "passageIds": [passage] if passage else [], "review": review, "confirmed": False}
        self.notes = {"project": {"id": "qa-timing", "revision": 3, "sha256": digest},
                      "sequenceLens": "nonlinear", "informationTiming": {
            "question": "What is the second ticket for?",
            "events": [
                e("clue", 1, "clue", "The locked drawer draws attention", "drawer"),
                e("reveal", 2, "reveal", "Second ticket in drawer", "ticket"),
                e("repeat", 3, "repeat", "Second ticket in drawer", "closeup"),
                e("new-detail", 3, "reveal", "Midnight stamp on second ticket", "stamp"),
                e("conflict", 3, "reveal", "Ticket continuity not confirmed", "conflict", "contradictory"),
                e("payoff", 4, "payoff", "Ticket admits another passenger", "admit"),
            ],
            "hypotheses": [
                {"kind": "dramatic-irony", "eventId": "reveal", "label": "The audience may know before the attendant.",
                 "character": "The attendant", "characterPassageIds": ["turned"]},
                {"kind": "intended-ambiguity", "eventId": "clue", "label": "The question may stay open."},
                {"kind": "possible-confusion", "eventId": "conflict", "label": "The tickets might be mistaken for each other."},
            ]}}
        self.audit = runpy.run_path(str(HERE / "studio-scene-audit.py"))["audit"]

    def run_audit(self, **kwargs):
        return self.audit(self.cp, self.state, self.notes, kwargs.pop("after", self.cp), **kwargs)

    def test_trace_distinguishes_repeat_new_reveal_and_unknown(self):
        pin = copy.deepcopy((self.state, self.notes, self.cp))
        out = self.run_audit(block=7)
        trace = out["informationTiming"]
        self.assertEqual([e["kind"] for e in trace["events"]],
                         ["clue", "reveal", "repeat", "reveal", "unknown", "payoff"])
        self.assertEqual(trace["events"][2]["repeatsEventId"], "reveal")
        self.assertNotIn("detail", trace["events"][4])
        self.assertEqual([h["status"] for h in trace["hypotheses"]], ["hypothesis", "hypothesis", "unknown"])
        self.assertEqual(trace["unreviewedSceneIds"], ["scene-5"])
        self.assertEqual(trace["order"], "saved-presentation-not-story-chronology")
        self.assertFalse(trace["projectMutated"])
        self.assertEqual(pin, (self.state, self.notes, self.cp))
        self.assertEqual(out, self.run_audit(block=7))

    def test_repeat_without_an_earlier_reveal_stays_unknown(self):
        r = self.notes["informationTiming"]
        r["events"][1]["review"] = "incomplete"
        r["events"][1]["passageIds"] = []
        out = self.run_audit(block=7)["informationTiming"]
        self.assertEqual(out["events"][2]["review"], "no-earlier-reveal-in-block")
        self.assertEqual(out["hypotheses"][0]["status"], "unknown")

    def test_wrong_block_order_and_duplicate_reveal(self):
        events = self.notes["informationTiming"]["events"]
        events[-1]["passageIds"] = ["outside"]
        with self.assertRaisesRegex(ValueError, "outside the selected Block"):
            self.run_audit(block=7)
        events[-1]["passageIds"] = ["admit"]
        events[2]["kind"] = "reveal"
        with self.assertRaisesRegex(ValueError, "already revealed"):
            self.run_audit(block=7)
        events[2]["kind"] = "repeat"
        events[2], events[3] = events[3], events[2]
        with self.assertRaisesRegex(ValueError, "saved presentation order"):
            self.run_audit(block=7)

    def test_scope_stale_and_wrong_project(self):
        stale = copy.deepcopy(self.cp); stale["active"]["sourceRevision"] -= 1
        with self.assertRaisesRegex(ValueError, "Studio changed"):
            self.run_audit(block=7, after=stale)
        wrong = copy.deepcopy(self.cp); wrong["active"]["projectId"] = "wrong"
        with self.assertRaisesRegex(ValueError, "Studio changed"):
            self.run_audit(block=7, after=wrong)
        self.notes["scenes"] = [{"id": "scene-1", "passageIds": ["drawer"], "confirmed": False}]
        with self.assertRaisesRegex(ValueError, "information timing requires one selected Block"):
            self.run_audit(block=None)

    def test_missing_character_evidence_is_not_dramatic_irony(self):
        del self.notes["informationTiming"]["hypotheses"][0]["characterPassageIds"]
        self.assertEqual(self.run_audit(block=7)["informationTiming"]["hypotheses"][0]["status"], "unknown")


if __name__ == "__main__":
    unittest.main()
