"""Validate citations for an already authorized audience-review snapshot, without I/O.

The host must supply its independently verified expected binding for saved material.
User text does not grant authorization. This helper does not fetch or interpret a story.
"""

def review_evidence(passages, findings, *, scope, expected=None, actual=None):
    if scope not in ("excerpt", "saved"):
        return {"status": "unavailable", "findings": []}
    if scope == "saved":
        fields = ("projectId", "sourceRevision", "ppfSha256")
        def valid(pin):
            return (isinstance(pin, dict)
                    and isinstance(pin.get("projectId"), str) and bool(pin["projectId"].strip())
                    and type(pin.get("sourceRevision")) is int and pin["sourceRevision"] >= 0
                    and isinstance(pin.get("ppfSha256"), str)
                    and len(pin["ppfSha256"]) == 64
                    and all(c in "0123456789abcdef" for c in pin["ppfSha256"]))
        if not valid(expected) or not valid(actual):
            return {"status": "unavailable", "findings": []}
        if any(expected[k] != actual[k] for k in fields):
            return {"status": "source_mismatch", "findings": []}

    if not isinstance(passages, list) or not isinstance(findings, list):
        return {"status": "unavailable", "findings": []}
    texts = {}
    for p in passages:
        if not isinstance(p, dict) or not isinstance(p.get("id"), str) or not p["id"].strip():
            return {"status": "unavailable", "findings": []}
        if p["id"] in texts or not isinstance(p.get("text"), str) or not p["text"].strip():
            return {"status": "unavailable", "findings": []}
        texts[p["id"]] = p["text"]
    if not texts:
        return {"status": "unavailable", "findings": []}
    accepted = []
    for finding in findings:
        if not isinstance(finding, dict):
            continue
        key, cue = finding.get("passageId"), finding.get("cue")
        if (isinstance(key, str) and key in texts and isinstance(cue, str)
                and cue.strip() and cue in texts[key]):
            if len(accepted) < 3:
                accepted.append({"passageId": key, "cue": cue, "scope": scope})
    return {"status": "grounded" if accepted else "no_supported_findings", "findings": accepted}
