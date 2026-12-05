"""Validate provisional character readings against one saved Block, not story canon."""
import re
import unicodedata

KINDS = ("goal", "obstacle", "choice")
BASES = {
    "goal": {"stated", "inferred", "reported-claim"},
    "obstacle": {"depicted", "inferred", "reported-claim"},
    "choice": {"depicted", "inferred", "reported-claim"},
}

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def name(text):
    # Strip delivery suffixes only; do not equate nicknames or distinct roles.
    text = unicodedata.normalize("NFC", text).strip()
    text = re.sub(r"(?:\s*\((?:CONT['’]D|V\.?O\.?|O\.?S\.?)\))+\s*$", "", text, flags=re.I)
    return " ".join(text.casefold().split())

def label(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 400, "Invalid character reading label")
    return value.strip()

def preview_trace(document, block, request, selected_scenes):
    require(isinstance(request, dict), "Select one character cue and provide provisional notes")
    passages = document["sourceEvidence"]["screenplay"]["passages"]
    by_id = {p["id"]: p for p in passages}
    index = {p["id"]: i for i, p in enumerate(passages)}

    def get(ref, scene=None):
        p = by_id.get(ref) if isinstance(ref, str) else None
        require(p is not None and type(p.get("blockNumber")) is int and p["blockNumber"] == block,
                "Character evidence falls outside the selected Block")
        require(scene is None or scene == f"scene-{p.get('sceneNumber')}",
                "Character passage does not belong to the cited scene")
        return p

    def refs(values, scene):
        require(isinstance(values, list) and 1 <= len(values) <= 12, "Cite 1–12 saved passages")
        for ref in values:
            get(ref, scene)
        require(len(set(values)) == len(values), "Duplicate character evidence")
        return values

    def speaker(ref):
        p = get(ref)
        require(p.get("type") in ("dialogue", "parenthetical"), "A stated goal or claim needs dialogue evidence")
        for i in range(index[ref] - 1, -1, -1):
            prior = passages[i]
            if prior.get("sceneNumber") != p.get("sceneNumber") or prior.get("blockNumber") != block:
                break
            if prior.get("type") == "character":
                return {"cuePassageId": prior["id"], "name": prior["text"]}
            if prior.get("type") not in ("dialogue", "parenthetical"):
                break
        raise ValueError("Dialogue speaker is not evidenced within this Block")

    anchor = request.get("cuePassageId")
    cue = get(anchor)
    require(cue.get("type") == "character" and name(cue["text"]), "Select a saved character cue")
    rows = request.get("scenes", [])
    require(isinstance(rows, list) and len(rows) <= len(selected_scenes), "Invalid character-scene list")
    by_scene = {}
    for row in rows:
        require(isinstance(row, dict), "Invalid character-scene row")
        scene = row.get("sceneId")
        require(isinstance(scene, str) and scene in selected_scenes and scene not in by_scene,
                "Invalid or duplicate character scene")
        identity_ref = row.get("identityCuePassageId")
        identity = get(identity_ref, scene)
        require(identity.get("type") == "character" and name(identity["text"]) == name(cue["text"]),
                "Do not merge distinct character cues")
        status = row.get("identityStatus")
        require(status in ("provisional-match", "ambiguous"), "State whether the character identity is ambiguous")
        supplied = row.get("readings", [])
        require(isinstance(supplied, list) and len(supplied) <= 12, "Invalid character readings")
        require(status != "ambiguous" or not supplied, "Resolve ambiguous identity before assigning readings")
        readings = []
        for reading in supplied:
            require(isinstance(reading, dict) and reading.get("confirmed") is False,
                    "Character trace accepts only provisional readings")
            kind, basis = reading.get("kind"), reading.get("basis")
            require(isinstance(kind, str) and kind in BASES and isinstance(basis, str) and basis in BASES[kind],
                    "Invalid character reading type or evidence basis")
            evidence = refs(reading.get("passageIds"), scene)
            speakers = []
            if basis in ("stated", "reported-claim"):
                speakers = [speaker(ref) for ref in evidence]
                if basis == "stated":
                    require(all(name(x["name"]) == name(cue["text"]) for x in speakers),
                            "Another speaker's claim is not the selected character's stated goal")
            elif basis == "depicted":
                require(all(get(ref, scene).get("type") == "action" for ref in evidence),
                        "Depicted choices or obstacles need action, not claims")
            item = {"kind": kind, "basis": basis, "label": label(reading.get("label")),
                    "passageIds": evidence, "status": "provisional"}
            if speakers:
                item["speakers"] = speakers
            require(item not in readings, "Duplicate character reading")
            readings.append(item)
        by_scene[scene] = {"sceneId": scene, "identityCuePassageId": identity_ref,
                           "identityStatus": status, "readings": readings,
                           "unknownKinds": [kind for kind in KINDS if not any(x["kind"] == kind and x["basis"] != "reported-claim" for x in readings)]}

    points = request.get("turningPoints", [])
    require(isinstance(points, list) and len(points) <= 20, "Invalid turning-point list")
    turns = []
    for point in points:
        require(isinstance(point, dict) and point.get("confirmed") is False,
                "Turning points must remain provisional")
        ends = []
        for side in ("before", "after"):
            end = point.get(side)
            require(isinstance(end, dict) and isinstance(end.get("sceneId"), str),
                    "A turning point needs before and after evidence")
            scene = end["sceneId"]
            require(by_scene.get(scene, {}).get("identityStatus") == "provisional-match",
                    "Turning point identity is unresolved or not reviewed")
            evidence = refs(end.get("passageIds"), scene)
            require(all(get(ref, scene).get("type") == "action" for ref in evidence),
                    "Turning points require depicted before/after evidence, not dialogue claims")
            ends.append({"sceneId": scene, "passageIds": evidence})
        before, after = ends
        steps = int(after["sceneId"][6:]) - int(before["sceneId"][6:])
        require(steps in (0, 1), "Do not infer a turning point across an offscreen gap")
        require(max(index[r] for r in before["passageIds"]) < min(index[r] for r in after["passageIds"]),
                "Turning point evidence must be distinct and in source order")
        turn = {"label": label(point.get("label")), "status": "provisional", "before": before, "after": after}
        require(turn not in turns, "Duplicate turning point")
        turns.append(turn)
    return {"block": block, "cue": {"passageId": anchor, "label": cue["text"]},
            "scenes": [by_scene.get(scene, {"sceneId": scene, "identityStatus": "unknown",
                         "readings": [], "unknownKinds": list(KINDS)}) for scene in selected_scenes],
            "turningPoints": turns, "projectMutated": False,
            "limits": ["Same cue spelling is a provisional match, not global identity proof.",
                       "A stated goal or reported claim is speech, not proof of an event.",
                       "Citations and labels are proposals, not canon. Corrections rerun the preview only."]}
