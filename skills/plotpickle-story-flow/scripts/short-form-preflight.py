#!/usr/bin/env python3
"""Read-only check of a short-form editorial plan against supplied source context.
A passing report is not media, provider, persistence or approval verification.
"""
import json
import re
import sys
from pathlib import Path

FPS = 24
HASH = re.compile(r"^[0-9a-f]{64}$")
LANES = {"dialogue", "narration", "foley", "ambience", "music", "captions"}

def compare(plan, source):
    findings = []
    def flag(code, item, message, severity="block"):
        findings.append({"code": code, "item": item, "message": message, "severity": severity})
    def ident(value):
        return isinstance(value, str) and bool(value.strip())
    def sha(value):
        return isinstance(value, str) and bool(HASH.fullmatch(value))
    def frame(value):
        return type(value) is int and value >= 0
    def interval(row, end):
        start, stop = row.get("in"), row.get("out")
        return frame(start) and frame(stop) and start < stop <= end
    pin = source.get("pin", {})
    if (not isinstance(pin, dict) or not ident(pin.get("projectId")) or not sha(pin.get("sha256"))
            or type(pin.get("revision")) is not int or pin["revision"] < 0
            or plan.get("pin") != pin):
        flag("source-pin", "plan", "Reopen the selected source; exact project, hash and revision must match.")
    end = plan.get("endFrame")
    if plan.get("fps") != FPS or not frame(end) or not end:
        flag("timeline", "plan", "Provide a positive integer 24 fps editorial end frame.")
        end = 0
    positions = source.get("positions", {})
    refs = source.get("references", {})
    if not isinstance(positions, dict) or not isinstance(refs, dict):
        flag("source-context", "plan", "Source position map and reference records are required.")
        positions, refs = {}, {}
    seen = set()
    used = []
    last_states = {}
    shots = plan.get("shots", [])
    if not isinstance(shots, list) or not shots:
        flag("shots", "plan", "No selected shots to review.")
        shots = []
    for shot in shots:
        if not isinstance(shot, dict):
            flag("shot-shape", "shot", "Invalid plan record.")
            continue
        num = shot.get("position")
        label = str(num)
        if type(num) is not int or not 1 <= num <= 25:
            flag("position", label, "Selected source position must be 1–25.")
            continue
        if num in seen:
            flag("duplicate-position", label, "This source position appears twice.")
        seen.add(num)
        record = positions.get(label, {})
        if not isinstance(record, dict):
            record = {}
        passage = shot.get("passage")
        if not ident(passage) or passage not in record.get("passages", []):
            flag("passage", label, "No matching passage in supplied selected source.")
        if not interval(shot, end):
            flag("shot-interval", label, "Require integer in/out within the editorial range.")
        else:
            used.append((shot["in"], shot["out"], label))
        for field in ("opening", "action", "ending", "cameraPurpose"):
            if not ident(shot.get(field)):
                flag("shot-brief", label, f"Missing {field}.")
        camera = shot.get("camera")
        if not isinstance(camera, list) or not camera or not all(ident(x) for x in camera):
            flag("camera", label, "Specify an intended camera action.")
        elif "static" in camera and any(x != "static" for x in camera):
            flag("camera-conflict", label, "Static and moving camera directions conflict in one beat.")
        if shot.get("soundIntent") == "silent" and shot.get("speech") is True:
            flag("sound-conflict", label, "Speech conflicts with the stated silent intention.")
        for binding in shot.get("references", []):
            if not isinstance(binding, dict):
                flag("reference", label, "Invalid reference assignment.")
                continue
            ref = refs.get(binding.get("id"), {}) if ident(binding.get("id")) else {}
            if (not isinstance(ref, dict) or ref.get("approved") is not True
                    or ref.get("bytesVerified") is not True or not sha(ref.get("sha256"))
                    or binding.get("sha256") != ref.get("sha256")):
                flag("reference", label, "Missing independent approved-reference byte receipt; reopen original.")
        if not shot.get("references"):
            flag("reference", label, "No reference binding; ask whether an approved reference is required.", "check")
        state = shot.get("continuity", {})
        if not isinstance(state, dict):
            flag("continuity", label, "Continuity must be keyed by stable subject.")
            continue
        for subject, value in state.items():
            if not ident(subject) or not ident(value):
                flag("continuity", label, "Continuity value is unknown.")
                continue
            previous = last_states.get(subject)
            if previous is not None and previous != value and subject not in record.get("supportedChanges", []):
                flag("continuity-change", label, f"Check unsupported change for {subject}.")
            last_states[subject] = value
        if shot.get("motionRequested") is True:
            cap = shot.get("capability", {})
            if (not isinstance(cap, dict) or not ident(cap.get("model")) or not ident(cap.get("mode"))
                    or not ident(cap.get("surface")) or not ident(cap.get("evidence"))
                    or cap.get("confirmed") is not True or not frame(cap.get("minFrames"))):
                flag("capability", label, "Provider/mode/surface and current evidence unknown; plan only.", "check")
            elif interval(shot, end) and (shot["out"] - shot["in"] < cap["minFrames"]):
                flag("duration", label, "Provider minimum exceeds editorial duration; do not retime or pad.")
    def overlaps(rows, code):
        prev = None
        for current in sorted(rows):
            if prev and current[0] < prev[1]:
                flag(code, current[2], f"Check overlapping interval with {prev[2]}.")
            if prev is None or current[1] > prev[1]:
                prev = current
    overlaps(used, "picture-overlap")
    by_lane = {}
    cues = plan.get("cues", [])
    if not isinstance(cues, list):
        flag("cue-list", "plan", "Cue list is invalid.")
        cues = []
    for cue in cues:
        if not isinstance(cue, dict):
            flag("cue", "cue", "Invalid cue record.")
            continue
        label = str(cue.get("id", "cue"))
        lane = cue.get("lane")
        num = cue.get("position")
        if lane not in LANES or not interval(cue, end):
            flag("cue-interval", label, "Unknown lane or out-of-range integer cue interval.")
            continue
        if type(num) is not int or num not in seen:
            flag("cue-position", label, "Cue isn't linked to a selected shot.")
            continue
        record = positions.get(str(num), {})
        if lane == "dialogue" and cue.get("speaker") not in record.get("speakers", []):
            flag("cue-speaker", label, "Verify speaker against scoped source.")
        by_lane.setdefault(lane, []).append((cue["in"], cue["out"], label))
    for lane, rows in by_lane.items():
        overlaps(rows, "caption-overlap" if lane == "captions" else "cue-overlap")
    return {"scope": "supplied-plan-only", "fps": FPS, "selectedPositions": sorted(seen),
            "unselectedPositions": 25 - len(seen), "findings": findings,
            "status": "review-required" if findings else "plan-check-clear",
            "mediaVerified": False, "saveLockVerified": False, "generationAuthorized": False,
            "projectWritten": False}

if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: short-form-preflight.py PLAN.json SOURCE-CONTEXT.json")
    try:
        p, s = (json.loads(Path(path).read_text(encoding="utf-8")) for path in sys.argv[1:])
        if not isinstance(p, dict) or not isinstance(s, dict):
            raise ValueError("Expected two JSON objects")
        result = compare(p, s)
    except (ValueError, TypeError, KeyError, OSError) as err:
        raise SystemExit(f"Cannot review supplied planning records: {err}")
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["status"] == "plan-check-clear" else 1)
