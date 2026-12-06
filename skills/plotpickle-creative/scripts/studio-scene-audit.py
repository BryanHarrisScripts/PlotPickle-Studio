"""Read-only scene audit for an explicitly selected active Studio source."""
import argparse
import hashlib
import json
import re
import runpy
from pathlib import Path

analyze = runpy.run_path(str(Path(__file__).with_name("narrative-intelligence.py")))["analyze"]

preview_trace = runpy.run_path(str(Path(__file__).with_name("character-turns-preview.py")))["preview_trace"]

preview_information_timing = runpy.run_path(str(Path(__file__).with_name("audience-timing-preview.py")))["preview_information_timing"]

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

def block_notes(document, notes, block):
    if type(block) is not int or not 1 <= block <= 24:
        raise ValueError("Select one Story Map Block (1–24)")
    passages = json.loads(document).get("sourceEvidence", {}).get("screenplay", {}).get("passages", [])
    by_scene = {}
    scope, seen = set(), set()
    unscened_count = 0
    for passage in passages:
        if not isinstance(passage, dict) or type(passage.get("blockNumber")) is not int or passage["blockNumber"] != block:
            continue
        number, ref = passage.get("sceneNumber"), passage.get("id")
        if type(number) is not int or number < 0 or not isinstance(ref, str) or not ref or ref in seen:
            raise ValueError("Selected Block has invalid saved passage mapping")
        seen.add(ref)
        # Imported sources can contain material before the first numbered scene.
        # Keep it in the Block total, but do not turn it into a scene or allow it as scene evidence.
        if number == 0:
            unscened_count += 1
            continue
        by_scene.setdefault(f"scene-{number}", []).append(ref)
        scope.add(ref)
    if not scope:
        raise ValueError("No saved passages assigned to a numbered scene in the selected Block")

    def validate_row(row, allowed):
        refs = row.get("passageIds") if isinstance(row, dict) else None
        if not isinstance(refs, list) or not refs or any(not isinstance(ref, str) or ref not in allowed for ref in refs):
            raise ValueError("Evidence falls outside the selected Block")

    supplied = {}
    for key in ("scenes", "transitions", "setups", "payoffs", "characterStates"):
        rows = notes.get(key, [])
        if not isinstance(rows, list):
            raise ValueError("Expected annotation lists")
        for row in rows:
            validate_row(row, scope)
            if key == "scenes":
                scene = row.get("id")
                if not isinstance(scene, str) or scene not in by_scene or scene in supplied:
                    raise ValueError("Invalid or repeated scene for selected Block")
                validate_row(row, set(by_scene[scene]))
                supplied[scene] = row
    ordered = sorted(by_scene, key=lambda scene: int(scene[6:]))
    return {**notes, "scenes": [
        supplied[scene] if scene in supplied else
        {"id": scene, "confirmed": False, "passageIds": by_scene[scene]}
        for scene in ordered
    ]}, len(seen), unscened_count

def audit(before, studio, notes, after, *, block=None, compare_blocks=None, evidence_dashboard=False, sequence_handoff=None):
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
    if sequence_handoff is not None:
        if block is not None or compare_blocks is not None or evidence_dashboard or set(notes) - {"project", "sequenceHandoff"}:
            raise ValueError("Sequence handoff is separate from other audits")
        if notes.get("project") != {"id": project, "revision": revision, "sha256": digest}:
            raise ValueError("Handoff notes do not match the saved source")
        preview = runpy.run_path(str(Path(__file__).with_name("sequence-handoff-preview.py")))
        result = preview["preview_sequence_handoff"](json.loads(document), sequence_handoff, notes.get("sequenceHandoff"))
        return {"mode": "outline-sequence-handoff", "sequenceHandoff": result,
                "projectMutated": False, "timelineMutated": False}
    if evidence_dashboard:
        if block is not None or compare_blocks is not None or set(notes) - {"project", "evidenceDashboard"}:
            raise ValueError("Evidence dashboard is separate from an individual audit")
        if notes.get("project") != {"id": project, "revision": revision, "sha256": digest}:
            raise ValueError("Dashboard notes do not match the saved source")
        dashboard = runpy.run_path(str(Path(__file__).with_name("evidence-dashboard.py")))
        report = dashboard["preview_evidence_dashboard"](json.loads(document), notes.get("evidenceDashboard"))
        return {"mode": "structural-report-card", "evidenceDashboard": report,
                "reportMarkdown": dashboard["render_dashboard"](report),
                "projectMutated": False, "timelineMutated": False}
    if compare_blocks is not None:
        if block is not None or set(notes) - {"project", "blockReorder"}:
            raise ValueError("Block comparison is separate from a one-Block audit")
        if notes.get("project") != {"id": project, "revision": revision, "sha256": digest}:
            raise ValueError("Block comparison notes do not match the saved source")
        preview = runpy.run_path(str(Path(__file__).with_name("block-order-preview.py")))["preview_block_order"]
        return {"mode": "block-reorder-preview", "blockOrderComparison": preview(
            json.loads(document), compare_blocks, notes.get("blockReorder")),
            "projectMutated": False, "timelineMutated": False}
    if block is not None:
        notes, passage_count, unscened_count = block_notes(document, notes, block)
        lens = notes.get("sequenceLens", "cause-and-effect")
        if lens not in ("cause-and-effect", "observational", "nonlinear"):
            raise ValueError("Unsupported sequence lens")
    else:
        if not isinstance(notes.get("scenes"), list) or not 1 <= len(notes["scenes"]) <= 3:
            raise ValueError("Review one scene and at most two adjacent scenes")
    numbers = [row.get("id", "") if isinstance(row, dict) else "" for row in notes["scenes"]]
    if block is None and (not all(isinstance(n, str) and re.fullmatch(r"scene-[0-9]+", n) for n in numbers)
            or any(int(b[6:]) != int(a[6:]) + 1 for a, b in zip(numbers, numbers[1:]))):
        raise ValueError("Review consecutive canonical Studio scenes")
    if "characterTrace" in notes and block is None:
        raise ValueError("Character trace requires one selected Block")
    if "informationTiming" in notes and block is None:
        raise ValueError("Audience information timing requires one selected Block")
    output = analyze(source, notes, preview=True)
    result = {"project": output["project"], "mode": output["mode"], "approvalStatus": output["approvalStatus"],
            "sceneAudit": output["sceneAudit"], "coordinates": output["coordinates"],
            "sourceEvidence": output["sourceEvidence"], "projectMutated": False, "limits": output["limits"]}

    if block is not None:
        links = output["sceneAudit"]
        contributions = [
            {"sceneId": row["id"], "functions": row.get("functions") or [],
             "status": "proposed" if row.get("functions") else "unknown",
             "passageIds": row["passageIds"]}
            for row in notes["scenes"]
        ]
        result["sequenceAudit"] = {
            "block": block,
            "lens": lens,
            "sourceOrder": numbers,
            "sceneContributions": contributions,
            "coverage": {
                "scenesWithProposedContribution": sum(row["status"] == "proposed" for row in contributions),
                "scenesInSelection": len(contributions),
                "savedPassagesInBlock": passage_count,
                "sceneBoundPassages": passage_count - unscened_count,
                "unscenedPassagesExcluded": unscened_count,
                "transitionsWithProposedLink": sum(row["status"] == "annotated" for row in links["transitions"]),
                "adjacentTransitionsInSelection": len(links["transitions"]),
                "setupsWithObservedPayoff": sum(row["status"] == "observed_in_slice" for row in links["setupPayoffs"]),
                "setupsReviewed": len(links["setupPayoffs"]),
            },
            "scope": "Only passages assigned to this saved Block; a scene can extend beyond it. Source order is not necessarily story chronology.",
            "interpretation": "Coverage counts are not a quality score. Unknown is not a defect.",
        }
    if "characterTrace" in notes:
        result["characterTrace"] = preview_trace(json.loads(document), block, notes["characterTrace"], numbers)
    if "informationTiming" in notes:
        result["informationTiming"] = preview_information_timing(json.loads(document), block, notes["informationTiming"], numbers)
    return result

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ("before", "state", "annotations", "after"):
        p.add_argument("--"+arg, type=Path, required=True)
    scope = p.add_mutually_exclusive_group()
    scope.add_argument("--block", type=int, help="Review one saved Story Map Block (1–24)")
    scope.add_argument("--compare-blocks", type=int, nargs=2, metavar=("FIRST", "SECOND"),
                       help="Compare two adjacent saved Blocks in the given alternate order")
    scope.add_argument("--evidence-dashboard", action="store_true", help="Preview structural evidence and Block completion")
    scope.add_argument("--sequence-handoff", type=int, help="Review the handoff to the next saved Sequence")
    a = p.parse_args()
    try:
        records = [json.loads(path.read_text(encoding="utf-8")) for path in (a.before, a.state, a.annotations, a.after)]
        if any(not isinstance(record, dict) for record in records):
            raise ValueError("Expected four verified JSON objects")
        print(json.dumps(audit(*records, block=a.block, compare_blocks=a.compare_blocks,
                               evidence_dashboard=a.evidence_dashboard, sequence_handoff=a.sequence_handoff), indent=2))
    except (OSError, ValueError, TypeError, KeyError) as e:
        p.exit(1, f"BLOCKED: {e}\n")

if __name__ == "__main__":
    main()
