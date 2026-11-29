"""Read-only display identifiers for authenticated Studio records.

Never use this label as project identity, a revision guard or proof of persistence.
"""
import argparse
import json
from pathlib import Path

MAX_SAFE_INTEGER = 9007199254740991

def story_version(studio_revision, source_revision):
    if not all(type(n) is int and 0 <= n <= MAX_SAFE_INTEGER for n in (studio_revision, source_revision)):
        return None
    return f"2.0.r{studio_revision}.sr{source_revision}"

def from_core(record):
    """Read the active project and Studio revision from one core response."""
    if not isinstance(record, dict):
        return None
    p = record.get("project")
    if not isinstance(p, dict) or not p.get("id"):
        return None
    return story_version(record.get("studioRevision"), p.get("sourceRevision"))

def from_catalog(record):
    """Only saved Studio entries, not source references or guessed revisions."""
    if not isinstance(record, dict) or not record.get("catalogId") or not record.get("projectId"):
        return None
    if record.get("entryType") not in (None, "studio") or record.get("readiness") not in (None, "saved-in-studio"):
        return None
    return story_version(record.get("studioRevision"), record.get("sourceRevision"))

def from_state(record):
    """Read active Studio state without confusing source, editor and Studio revisions."""
    if not isinstance(record, dict):
        return None
    p = record.get("project")
    if not isinstance(p, dict) or not p.get("id"):
        return None
    return story_version(record.get("revision"), p.get("sourceRevision"))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", required=True, type=Path)
    parser.add_argument("--kind", required=True, choices=("core","catalog","state"))
    args = parser.parse_args()
    record = json.loads(args.record.read_text(encoding="utf-8"))
    result = {"core":from_core,"catalog":from_catalog,"state":from_state}[args.kind](record)
    print(json.dumps({"storyVersion": result, "status":"derived" if result else "unavailable", "projectMutated":False}))
