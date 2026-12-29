import copy
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("preflight", Path(__file__).with_name("short-form-preflight.py"))
preflight = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preflight)

def fixture():
    pin = {"projectId": "fictional-umbrella", "sha256": "a"*64, "revision": 1}
    refs = {"umbrella": {"sha256": "b"*64, "approved": True, "bytesVerified": True}}
    source = {"pin": pin, "positions": {str(i): {"passages": [f"p{i}"], "speakers": ["sibling"],
              "supportedChanges": ["umbrella-holder"] if i == 4 else []} for i in range(1, 26)}, "references": refs}
    shots = [{"position": i, "passage": f"p{i}", "in": 72*(i-1), "out": 72*i,
              "opening": "Ferry landing", "action": "Offer the umbrella" if i == 4 else "Hold",
              "ending": "Owner holds umbrella" if i >= 4 else "Sibling holds umbrella",
              "cameraPurpose": "Reveal the choice", "camera": ["static"],
              "soundIntent": "ambience", "speech": False,
              "references": [{"id": "umbrella", "sha256": "b"*64}],
              "continuity": {"umbrella-holder": "owner" if i >= 4 else "sibling"}}
             for i in range(1, 7)]
    cues = [{"id": "line", "lane": "dialogue", "position": 4, "speaker": "sibling", "in": 216, "out": 288},
            {"id": "handle", "lane": "foley", "position": 4, "in": 235, "out": 249},
            {"id": "landing", "lane": "ambience", "position": 1, "in": 0, "out": 432}]
    return {"pin": dict(pin), "fps": 24, "endFrame": 432, "shots": shots, "cues": cues}, source

class Guard(unittest.TestCase):
    def review(self, change):
        p, s = fixture()
        change(p, s)
        before = copy.deepcopy((p, s))
        result = preflight.compare(p, s)
        self.assertEqual((p, s), before)
        for name in ("mediaVerified", "saveLockVerified", "generationAuthorized", "projectWritten"):
            self.assertFalse(result[name])
        return result

    def codes(self, change):
        return {x["code"] for x in self.review(change)["findings"]}

    def test_fictional_subset_clear_cross_lane_overlap_and_supported_change(self):
        r = self.review(lambda p, s: None)
        self.assertEqual(r["status"], "plan-check-clear")
        self.assertEqual(r["selectedPositions"], list(range(1, 7)))
        self.assertEqual(r["unselectedPositions"], 19)

    def test_stale_source(self):
        self.assertIn("source-pin", self.codes(lambda p, s: p["pin"].update(revision=2)))

    def test_unpinned_passage(self):
        self.assertIn("passage", self.codes(lambda p, s: p["shots"][0].update(passage="missing")))

    def test_reference_bytes_missing(self):
        self.assertIn("reference", self.codes(lambda p, s: s["references"]["umbrella"].update(bytesVerified=False)))

    def test_wrong_prop_change(self):
        self.assertIn("continuity-change", self.codes(lambda p, s: p["shots"][1]["continuity"].update({"umbrella-holder":"owner"})))

    def test_camera_and_sound_conflicts(self):
        self.assertEqual(self.codes(lambda p, s: p["shots"][0].update(camera=["static","push"], soundIntent="silent", speech=True)),
                         {"camera-conflict","sound-conflict"})

    def test_unsupported_72_vs_96(self):
        self.assertIn("duration", self.codes(lambda p, s: p["shots"][0].update(motionRequested=True, capability={
            "confirmed":True,"model":"fictional","mode":"image-to-video","surface":"fixture","evidence":"fixture only","minFrames":96})))

    def test_unknown_capability(self):
        self.assertIn("capability", self.codes(lambda p, s: p["shots"][0].update(motionRequested=True)))

    def test_overlapping_picture(self):
        self.assertIn("picture-overlap", self.codes(lambda p, s: p["shots"][1].update({"in":60})))

    def test_cue_wrong_speaker(self):
        self.assertIn("cue-speaker", self.codes(lambda p, s: p["cues"][0].update(speaker="unknown")))

    def test_cue_outside_bounds(self):
        self.assertIn("cue-interval", self.codes(lambda p, s: p["cues"][0].update({"out":433})))

    def test_caption_overlap(self):
        self.assertIn("caption-overlap", self.codes(lambda p,s: p["cues"].extend([
            {"id":"a","lane":"captions","position":1,"in":0,"out":64},
            {"id":"b","lane":"captions","position":1,"in":48,"out":72}
        ])))

    def test_duplicate_position(self):
        self.assertIn("duplicate-position", self.codes(lambda p, s: p["shots"].append(copy.deepcopy(p["shots"][0]))))

if __name__ == "__main__":
    unittest.main()
