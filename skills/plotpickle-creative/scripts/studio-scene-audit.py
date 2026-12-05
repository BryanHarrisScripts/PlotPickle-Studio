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

def audit(before, studio, notes, after):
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
    if not isinstance(notes.get("scenes"), list) or not 1 <= len(notes["scenes"]) <= 3:
        raise ValueError("Review one scene and at most two adjacent scenes")
    numbers = [row.get("id", "") if isinstance(row, dict) else "" for row in notes["scenes"]]
    if not all(isinstance(n, str) and re.fullmatch(r"scene-[0-9]+", n) for n in numbers) or any(
            int(b[6:]) != int(a[6:]) + 1 for a, b in zip(numbers, numbers[1:])):
        raise ValueError("Review consecutive canonical Studio scenes")
    output = analyze(source, notes, preview=True)
    return {"project": output["project"], "mode": output["mode"], "approvalStatus": output["approvalStatus"],
            "sceneAudit": output["sceneAudit"], "coordinates": output["coordinates"],
            "sourceEvidence": output["sourceEvidence"], "projectMutated": False, "limits": output["limits"]}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ("before", "state", "annotations", "after"):
        p.add_argument("--"+arg, type=Path, required=True)
    a = p.parse_args()
    try:
        records = [json.loads(path.read_text(encoding="utf-8")) for path in (a.before, a.state, a.annotations, a.after)]
        if any(not isinstance(record, dict) for record in records):
            raise ValueError("Expected four verified JSON objects")
        print(json.dumps(audit(*records), indent=2))
    except (OSError, ValueError, TypeError, KeyError) as e:
        p.exit(1, f"BLOCKED: {e}\n")

if __name__ == "__main__":
    main()
