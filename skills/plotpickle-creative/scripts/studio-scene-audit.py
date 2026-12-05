"""Read-only scene audit for an explicitly selected active Studio source."""
import argparse
import hashlib
import json
import re
import runpy
from pathlib import Path

analyze = runpy.run_path(str(Path(__file__).with_name("narrative-intelligence.py")))["analyze"]

def identity(checkpoint):
    active = checkpoint.get("active")
    if checkpoint.get("schema") != "plotpickle.continue-checkpoint.v1" or not isinstance(active, dict):
        raise ValueError("No verified active Studio source")
    project, revision, digest, workspace = (active.get(k) for k in (
        "projectId", "sourceRevision", "ppfSha256", "studioRevision"))
    if (not isinstance(project, str) or not project or type(revision) is not int or revision < 0
            or not isinstance(digest, str) or not re.fullmatch("[a-f0-9]{64}", digest)
            or type(workspace) is not int or workspace < 0):
        raise ValueError("Incomplete active Studio source pin")
    return (project, revision, digest, workspace)

def audit(before, studio, notes, after, *, sequence=False):
    project, revision, digest, workspace = identity(before)
    if identity(after) != (project, revision, digest, workspace):
        raise ValueError("Studio changed during audit; restart")
    pin = studio.get("project")
    document = studio.get("sourceDocument")
    if (not isinstance(pin, dict) or not isinstance(document, str)
            or (pin.get("id"), pin.get("sourceRevision"), pin.get("ppfSha256"), studio.get("revision"))
            != (project, revision, digest, workspace)):
        raise ValueError("Saved Studio result does not match checkpoint")
    source = document.encode("utf-8")
    if hashlib.sha256(source).hexdigest() != digest:
        raise ValueError("Exact saved Studio bytes unavailable or changed")
    minimum, maximum = (3, 5) if sequence else (1, 3)
    if not isinstance(notes.get("scenes"), list) or not minimum <= len(notes["scenes"]) <= maximum:
        raise ValueError("Review 3–5 consecutive scenes" if sequence else
                         "Review one scene and at most two adjacent scenes")
    lens = notes.get("sequenceLens", "cause-and-effect") if sequence else None
    if sequence and lens not in ("cause-and-effect", "observational", "nonlinear"):
        raise ValueError("Unsupported sequence lens")
    numbers = [row.get("id", "") if isinstance(row, dict) else "" for row in notes["scenes"]]
    if not all(isinstance(n, str) and re.fullmatch(r"scene-[0-9]+", n) for n in numbers) or any(
            int(b[6:]) != int(a[6:]) + 1 for a, b in zip(numbers, numbers[1:])):
        raise ValueError("Review consecutive canonical Studio scenes")
    output = analyze(source, notes, preview=True)
    result = {"project": output["project"], "mode": output["mode"], "approvalStatus": output["approvalStatus"],
            "sceneAudit": output["sceneAudit"], "coordinates": output["coordinates"],
            "sourceEvidence": output["sourceEvidence"], "projectMutated": False, "limits": output["limits"]}

    if sequence:
        links = output["sceneAudit"]
        contributions = [
            {"sceneId": row["id"], "functions": row.get("functions") or [],
             "status": "proposed" if row.get("functions") else "unknown",
             "passageIds": row["passageIds"]}
            for row in notes["scenes"]
        ]
        result["sequenceAudit"] = {
            "lens": lens,
            "sourceOrder": numbers,
            "sceneContributions": contributions,
            "coverage": {
                "scenesWithProposedContribution": sum(row["status"] == "proposed" for row in contributions),
                "scenesInSelection": len(contributions),
                "transitionsWithProposedLink": sum(row["status"] == "annotated" for row in links["transitions"]),
                "adjacentTransitionsInSelection": len(numbers) - 1,
                "setupsWithObservedPayoff": sum(row["status"] == "observed_in_slice" for row in links["setupPayoffs"]),
                "setupsReviewed": len(links["setupPayoffs"]),
            },
            "scope": "Only these saved scenes; source order is not necessarily story chronology.",
            "interpretation": "Coverage counts are not a quality score. Unknown is not a defect.",
        }
    return result

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ("before", "state", "annotations", "after"):
        p.add_argument("--"+arg, type=Path, required=True)
    p.add_argument("--sequence", action="store_true", help="Review a short sequence of 3–5 scenes")
    a = p.parse_args()
    try:
        records = [json.loads(path.read_text(encoding="utf-8")) for path in (a.before, a.state, a.annotations, a.after)]
        if any(not isinstance(record, dict) for record in records):
            raise ValueError("Expected four verified JSON objects")
        print(json.dumps(audit(*records, sequence=a.sequence), indent=2))
    except (OSError, ValueError, TypeError, KeyError) as e:
        p.exit(1, f"BLOCKED: {e}\n")

if __name__ == "__main__":
    main()
