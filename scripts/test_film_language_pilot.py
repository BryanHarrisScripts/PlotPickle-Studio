"""Development-only #43 contract check. No network, media, or Studio state."""
from copy import deepcopy
import unittest


def check(packet, source, clips, *, viewer_reports=()):
    """Validate a synthetic evidence packet; does not inspect media or verify prose."""
    if packet.get("source") != source:
        raise ValueError("source pin")
    if packet.get("actions") != []:
        raise ValueError("read-only")
    rows = packet["rows"]
    known = {}
    for row in rows:
        key, kind = row["id"], row["kind"]
        if key in known:
            raise ValueError("duplicate id")
        if kind not in {"intent", "planned", "observed", "inferred", "unknown", "decision"}:
            raise ValueError("label")
        if "locator" in row and kind != "observed":
            raise ValueError("locator on non-observation")
        if "supports" in row and kind != "inferred":
            raise ValueError("supports on non-inference")
        if kind == "observed":
            loc = row.get("locator", {})
            channel = loc.get("channel")
            if channel == "viewer":
                if loc.get("report") not in viewer_reports:
                    raise ValueError("viewer report unavailable")
            else:
                clip = clips.get(loc.get("candidate"))
                if not clip or clip["hash"] != loc.get("hash") or channel not in clip["channels"]:
                    raise ValueError("candidate or modality unavailable")
                start, end = loc.get("startFrame"), loc.get("endFrame")
                if type(start) is not int or type(end) is not int or not 0 <= start < end <= clip["frames"]:
                    raise ValueError("unverified interval")
        if kind == "inferred":
            refs = row.get("supports", [])
            if not refs or any(known.get(ref) != "observed" for ref in refs):
                raise ValueError("inference lacks observation")
        if kind == "unknown" and not str(row.get("missing", "")).strip():
            raise ValueError("say what is missing")
        if kind == "decision" and row.get("value") != "unrecorded":
            raise ValueError("no creator decision in fixture")
        known[key] = kind
    return known


PIN = {"account": "qa", "story": "cup-and-coin", "rev": 1, "hash": "fixture-source-1"}
CLIPS = {
    "mix-a": {"hash": "fixture-a", "channels": {"picture", "audio"}, "frames": 144},
    "still": {"hash": "fixture-still", "channels": {"picture"}, "frames": 1},
}


def row(kind="observed", **kwargs):
    if kind == "observed" and "locator" not in kwargs:
        kwargs["locator"] = dict(candidate="mix-a", hash="fixture-a", channel="audio",
                                 startFrame=60, endFrame=84)
    return dict(id=kwargs.pop("id", "one"), kind=kind, **kwargs)


def loc(**kwargs):
    return row()["locator"] | kwargs


def packet(*rows):
    return {"source": deepcopy(PIN), "actions": [], "rows": list(rows)}


class EvidenceContract(unittest.TestCase):
    def test_accepted_cases(self):
        cases = [
            ("intent", packet(row("intent"))),
            ("two proposed onsets", packet(row("planned", frame=60), row("planned", id="two", frame=72))),
            ("no clip", packet(row("unknown", missing="audio"))),
            ("actual audio", packet(row())),
            ("exact interval end", packet(row(locator=loc(endFrame=144)))),
            ("picture", packet(row(locator=loc(channel="picture")))),
            ("still composition", packet(row(locator=loc(candidate="still", hash="fixture-still",
                                                      channel="picture", startFrame=0, endFrame=1)))),
            ("grounded inference", packet(row(), row("inferred", id="two", supports=["one"]))),
            ("future audition", packet(row("planned", audition="Ask a viewer"))),
            ("creator unrecorded", packet(row("decision", value="unrecorded"))),
            ("named viewer report", packet(row(locator={"channel": "viewer", "report": "qa-response"}))),
            ("keep unknown and plan separate", packet(row("planned"), row("unknown", id="two", missing="mix"))),
        ]
        for name, data in cases:
            with self.subTest(name=name):
                before = deepcopy(data)
                self.assertTrue(check(data, PIN, CLIPS, viewer_reports={"qa-response"}))
                self.assertEqual(data, before)

    def test_rejected_cases(self):
        cases = [
            ("stale", packet(row()) | {"source": PIN | {"rev": 0}}, "source pin"),
            ("wrong account", packet(row()) | {"source": PIN | {"account": "other"}}, "source pin"),
            ("write", packet(row()) | {"actions": ["save"]}, "read-only"),
            ("spend", packet(row()) | {"actions": ["render"]}, "read-only"),
            ("duplicate", packet(row(), row("planned")), "duplicate id"),
            ("still-as-audio", packet(row(locator=loc(candidate="still", hash="fixture-still"))), "modality"),
            ("wrong asset hash", packet(row(locator=loc(hash="different"))), "candidate"),
            ("time overflow", packet(row(locator=loc(endFrame=145))), "interval"),
            ("noninteger time", packet(row(locator=loc(startFrame=60.5))), "interval"),
            ("audience response guessed", packet(row(locator={"channel": "viewer", "report": "missing"})), "report"),
            ("inference from a plan", packet(row("planned"), row("inferred", id="two", supports=["one"])), "inference"),
            ("approval invented", packet(row("decision", value="approved")), "no creator decision"),
        ]
        for name, data, reason in cases:
            with self.subTest(name=name):
                before = deepcopy(data)
                with self.assertRaisesRegex(ValueError, reason):
                    check(data, PIN, CLIPS)
                self.assertEqual(data, before)


if __name__ == "__main__":
    unittest.main(verbosity=2)
