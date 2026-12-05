"""Read-only one-unit preview of information in screenplay presentation order."""

KINDS = {"clue", "reveal", "repeat", "payoff"}
EXPERIENCE = {"intended-ambiguity", "dramatic-irony", "possible-confusion"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def label(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 400,
            "An information label must be 1–400 characters")
    return value.strip()


def preview_information_timing(document, block, request, selected_scenes):
    require(isinstance(request, dict) and set(request) <= {"question", "events", "hypotheses"},
            "Describe one reviewed information unit")
    question = label(request.get("question"))
    passages = document["sourceEvidence"]["screenplay"]["passages"]
    positions = {p["id"]: (i, p) for i, p in enumerate(passages)}

    def refs(ids, scene):
        require(isinstance(ids, list) and 1 <= len(ids) <= 12, "Cite 1–12 saved passages")
        for ref in ids:
            p = positions.get(ref) if isinstance(ref, str) else None
            require(p is not None and p[1].get("blockNumber") == block,
                    "Information evidence falls outside the selected Block")
            require(f"scene-{p[1].get('sceneNumber')}" == scene,
                    "Information passage does not belong to the cited scene")
        require(len(set(ids)) == len(ids), "Duplicate information evidence")
        return ids

    events, last_index = [], -1
    facts = {}
    by_id = {}
    supplied = request.get("events", [])
    require(isinstance(supplied, list) and len(supplied) <= 48, "Invalid information event list")
    for entry in supplied:
        require(isinstance(entry, dict) and set(entry) <= {
            "id", "sceneId", "kind", "review", "passageIds", "detail", "confirmed"
        } and entry.get("confirmed") is False,
                "Information annotations must remain provisional")
        key, scene, kind, review = (entry.get(k) for k in ("id", "sceneId", "kind", "review"))
        require(isinstance(key, str) and 0 < len(key) <= 80 and key not in by_id
                and isinstance(scene, str) and scene in selected_scenes, "Invalid event ID or scene")
        require(isinstance(kind, str) and kind in KINDS and review in ("supported", "incomplete", "contradictory"),
                "Invalid information type or evidence review")
        evidence = entry.get("passageIds", [])
        supported = review == "supported"
        if evidence or supported:
            refs(evidence, scene)
            seq = [positions[ref][0] for ref in evidence]
            require(min(seq) > last_index, "Information events need distinct evidence in saved presentation order")
            last_index = max(seq)
        else:
            require(evidence == [], "Invalid information evidence list")
        if events:
            require(selected_scenes.index(scene) >= selected_scenes.index(events[-1]["sceneId"]),
                    "Information events must follow saved presentation order")
        detail = label(entry.get("detail"))
        content_key = " ".join(detail.casefold().split())
        prior = facts.get(content_key)
        row = {"id": key, "sceneId": scene, "passageIds": evidence,
               "status": "provisional" if supported else "unknown",
               "review": review, "kind": kind if supported else "unknown"}
        if supported:
            row["detail"] = detail
            if kind == "reveal":
                require(prior is None, "This detail is already revealed; distinguish a repeat from a new reveal")
                facts[content_key] = key
            if kind == "repeat":
                if prior is None:
                    row.update(status="unknown", kind="unknown", review="no-earlier-reveal-in-block")
                    row.pop("detail")
                else:
                    row["repeatsEventId"] = prior
        else:
            row["reviewNote"] = detail
        by_id[key] = row
        events.append(row)

    hypotheses = request.get("hypotheses", [])
    require(isinstance(hypotheses, list) and len(hypotheses) <= 12, "Invalid audience hypothesis list")
    output_hypotheses = []
    for h in hypotheses:
        require(isinstance(h, dict) and set(h) <= {"kind", "eventId", "label", "character", "characterPassageIds"},
                "Invalid audience hypothesis")
        kind, event_id = h.get("kind"), h.get("eventId")
        require(isinstance(kind, str) and kind in EXPERIENCE and isinstance(event_id, str)
                and event_id in by_id, "Cite a reviewed information event for each hypothesis")
        row = by_id[event_id]
        result = {"kind": kind, "eventId": event_id, "label": label(h.get("label")),
                  "status": "hypothesis" if row["status"] == "provisional" else "unknown"}
        if kind == "dramatic-irony":
            result["character"] = label(h.get("character"))
            citations = h.get("characterPassageIds", [])
            if citations:
                refs(citations, row["sceneId"])
            result["characterPassageIds"] = citations
            if not citations or row["kind"] not in ("reveal", "repeat"):
                result["status"] = "unknown"
        else:
            require("character" not in h and "characterPassageIds" not in h,
                    "Character comparison is used only for dramatic irony")
        output_hypotheses.append(result)
    return {"block": block, "question": question, "order": "saved-presentation-not-story-chronology",
            "events": events, "hypotheses": output_hypotheses,
            "unreviewedSceneIds": [s for s in selected_scenes if not any(e["sceneId"] == s for e in events)],
            "projectMutated": False,
            "limits": ["A reviewed cue does not prove an audience reaction or character knowledge.",
                       "Unknown or contradictory evidence is never treated as a reveal.",
                       "First means first supported reveal in this Block, not necessarily in the film."]}
