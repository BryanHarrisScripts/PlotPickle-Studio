"""Read-only Outline preview for one forward handoff between saved Sequences."""

def preview_sequence_handoff(document, first, notes):
    if type(first) is not int or not 1 <= first <= 11:
        raise ValueError("Select the first of two consecutive Sequences (1–11)")
    if not isinstance(notes, dict) or set(notes) - {"question", "findings"}:
        raise ValueError("Invalid handoff notes")
    question = notes.get("question")
    if not isinstance(question, str) or not question.strip():
        raise ValueError("Select one audience question")
    blocks = {n: [] for n in range(first * 2 - 1, first * 2 + 3)}
    meta = {}
    for row in document.get("structure", {}).get("blocks", []):
        n = row.get("number")
        if n in blocks:
            if n in meta or row.get("sequenceNumber") != (n + 1) // 2 or row.get("actNumber") != (n - 1) // 6 + 1:
                raise ValueError("Ambiguous or incompatible saved Sequence mapping")
            meta[n] = row
    if set(meta) != set(blocks):
        raise ValueError("Selected Sequences need four saved Story Map Blocks")
    script = document.get("sourceEvidence", {}).get("screenplay") or {}
    if script.get("passagesTruncated"):
        raise ValueError("Saved passage evidence is truncated")
    seen = set()
    last = min(blocks)
    for row in script.get("passages", []):
        n = row.get("blockNumber")
        if type(n) is not int or n not in blocks:
            continue
        ref = row.get("id")
        if n < last or not isinstance(ref, str) or not ref or ref in seen:
            raise ValueError("Invalid or out-of-order saved passage mapping")
        last = n
        seen.add(ref)
        if row.get("type") not in {"character", "parenthetical", "scene-heading", "transition"} and str(row.get("text") or "").strip():
            blocks[n].append(row)
    if any(not rows for rows in blocks.values()):
        raise ValueError("Each selected Block needs substantive saved passages")

    left = {r["id"]: r for n, rows in blocks.items() if n <= first * 2 for r in rows}
    right = {r["id"]: r for n, rows in blocks.items() if n > first * 2 for r in rows}
    def pin(ids, allowed):
        if not isinstance(ids, list) or not ids or any(not isinstance(x, str) or x not in allowed for x in ids):
            raise ValueError("Citation falls outside its side of the Sequence handoff")
        return [{"passageId": x, "block": allowed[x]["blockNumber"],
                 "sceneNumber": allowed[x].get("sceneNumber")} for x in dict.fromkeys(ids)]

    end, start = next(reversed(left.values())), next(iter(right.values()))
    same_scene = None
    if all(type(x.get("sceneNumber")) is int and x["sceneNumber"] > 0 for x in (end, start)):
        same_scene = end["sceneNumber"] == start["sceneNumber"]
    provisional = any(not row.get("planningLockedAt") or
                      "provisional" in str(row.get("title", "")).lower() for row in meta.values())
    findings = notes.get("findings", [])
    if not isinstance(findings, list) or len(findings) > 5:
        raise ValueError("Provide up to five evidence-linked findings")
    reviewed = []
    for item in findings:
        if not isinstance(item, dict) or set(item) - {"kind", "reading", "before", "after"}:
            raise ValueError("Invalid handoff finding")
        kind, reading = item.get("kind"), item.get("reading")
        if kind not in {"carry", "possible_gap", "open_question"} or not isinstance(reading, str) or not reading.strip():
            raise ValueError("Use carry, possible_gap or open_question with a provisional reading")
        reviewed.append({"kind": kind, "reading": reading.strip(), "status": "provisional",
                         "before": pin(item.get("before"), left), "after": pin(item.get("after"), right)})
    return {
        "question": question.strip(),
        "sequences": [first, first + 1],
        "blocks": list(blocks),
        "acts": [meta[min(blocks)]["actNumber"], meta[max(blocks)]["actNumber"]],
        "sourceOrderOnly": True,
        "boundary": {
            "sameScene": same_scene, "provisionalMap": provisional,
            "before": pin([end["id"]], left)[0], "after": pin([start["id"]], right)[0],
            "interpretation": "Do not treat a Story Map boundary as a cut or claim intentional ambiguity without creator confirmation.",
        },
        "reviewStatus": "provisional" if reviewed else "unknown",
        "findings": reviewed,
        "limits": "Selected Sequences only. An open question is not a defect; no audience reaction is measured.",
    }
