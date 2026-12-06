"""Read a single approved bundled study draft. No network, writes or project access."""
import argparse
import hashlib
import json
from pathlib import Path

SOURCE = Path(__file__).resolve().parent.parent / "data" / "screenplay-study-pilot" / "the-second-chime.v1.json"
SOURCE_ID = "the-second-chime"
DRAFT = "Original study draft v1"
SHA256 = "be71d672b2c774cc6d5a0569da0752574b53ebd89e9044d4029ab316b1c30704"


def load_source():
    raw = SOURCE.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("approved screenplay bytes do not match the pinned draft")
    source = json.loads(raw)
    if (source["id"], source["draft"]) != (SOURCE_ID, DRAFT):
        raise ValueError("wrong screenplay or draft")
    rows = {}
    for page in source["pages"]:
        for scene in page["scenes"]:
            for p in scene["passages"]:
                if p["id"] in rows:
                    raise ValueError("duplicate passage ID")
                rows[p["id"]] = {"page": page["number"], "scene": scene["id"],
                                 "heading": scene["heading"], "id": p["id"], "text": p["text"]}
    return source, rows


def evidence(source_id, draft, focus=None):
    if (source_id, draft) != (SOURCE_ID, DRAFT):
        raise ValueError("pilot accepts only the selected original study draft")
    source, rows = load_source()
    if focus and focus not in rows:
        return {"status": "unknown", "reason": "passage not found in this draft", "evidence": []}
    return {"status": "ready", "source": {"id": source["id"], "title": source["title"],
            "draft": source["draft"], "sha256": SHA256}, "focus": focus,
            "evidence": list(rows.values()), "projectMutated": False}


def verify_citations(packet, citations):
    if packet["status"] != "ready" or not isinstance(citations, list) or not citations:
        raise ValueError("no citations backed by a ready draft")
    by_id = {p["id"]: p for p in packet["evidence"]}
    for citation in citations:
        if citation.get("sourceId") != packet["source"]["id"] or citation.get("draft") != packet["source"]["draft"]:
            raise ValueError("citation uses another screenplay or draft")
        row = by_id.get(citation.get("passage"))
        quote = citation.get("quote")
        if (not row or (citation.get("page"), citation.get("scene")) != (row["page"], row["scene"])
                or not isinstance(quote, str) or not quote.strip() or quote not in row["text"]):
            raise ValueError("citation locator or quote does not match pinned source")
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True)
    parser.add_argument("--draft", required=True)
    parser.add_argument("--focus", help="Exact passage ID, if supplied by the learner")
    args = parser.parse_args()
    try:
        result = evidence(args.source, args.draft, args.focus)
    except (OSError, ValueError) as exc:
        parser.exit(2, str(exc) + "\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
