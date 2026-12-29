"""Read-only teaching arithmetic. Input is explicitly fictional or already verified evidence."""
from __future__ import annotations
import json
import math
import sys

def nonnegative_int(value):
    return type(value) is int and value >= 0

def ratio(numerator, denominator):
    if not nonnegative_int(numerator) or not nonnegative_int(denominator) or denominator == 0:
        return None
    return numerator / denominator

def verified_interval_frames(placements):
    """Sum the union of current, verified, actually placed moving intervals on the selected lane."""
    if not isinstance(placements, list):
        return None
    intervals = []
    for row in placements:
        if row.get("current") is not True or row.get("kind") != "motion":
            continue
        if row.get("status") != "placed" or row.get("verified") is not True:
            return None
        start, end = row.get("start"), row.get("end")
        if not nonnegative_int(start) or not nonnegative_int(end) or end <= start:
            return None
        intervals.append((start, end))
    total, right = 0, 0
    for start, end in sorted(intervals):
        total += max(0, end - max(start, right))
        right = max(right, end)
    return total

def distinct_verified_frames(records):
    """Count each independently verified eligible source/stream once."""
    if not isinstance(records, list):
        return None
    durations = {}
    for row in records:
        if row.get("eligible") is False:
            continue
        key = row.get("sourceId")
        frames = row.get("frames")
        if row.get("verified") is not True or row.get("eligible") is not True or not isinstance(key, str) or not key or not nonnegative_int(frames):
            return None
        if key in durations and durations[key] != frames:
            return None
        durations[key] = frames
    return sum(durations.values())

def verified_storage(records):
    """Return total observed durable bytes by store/hash without asserting completed partials."""
    if not isinstance(records, list):
        return {"durableBytes": None, "partialObservedBytes": None}
    objects, partials = {}, {}
    uncertain_durable = uncertain_partial = False
    for row in records:
        size, store = row.get("bytes"), row.get("store")
        if row.get("status") == "partial":
            transfer = row.get("transferId")
            if not isinstance(transfer, str) or not transfer or not isinstance(store,str) or not store or not nonnegative_int(size):
                uncertain_partial = True
                continue
            key = (store, transfer)
            if key in partials and partials[key] != size:
                uncertain_partial = True
            partials[key] = size
            continue
        digest = row.get("sha256")
        if row.get("status") != "verified" or not nonnegative_int(size) or not isinstance(store,str) or not store or not isinstance(digest,str) or len(digest)!=64 or any(c not in "0123456789abcdefABCDEF" for c in digest):
            uncertain_durable = True
            continue
        key = (store, digest.lower())
        if key in objects and objects[key] != size:
            uncertain_durable = True
        objects[key] = size
    return {"durableBytes": None if uncertain_durable else sum(objects.values()), "partialObservedBytes": None if uncertain_partial else sum(partials.values())}

def estimated_payload_mb(mbps, frames):
    if type(mbps) not in (int,float) or not math.isfinite(mbps) or mbps < 0 or not nonnegative_int(frames):
        return None
    return mbps * (frames / 24) / 8

def evaluate(data):
    if not isinstance(data,dict) or data.get("mode") not in ("fictional","authorized-observed"):
        raise ValueError("Explicit fictional or authorized-observed evidence mode required.")
    placed = verified_interval_frames(data.get("placements"))
    final = data.get("finalFrames")
    if placed is not None and nonnegative_int(final) and placed > final:
        placed = None
    captured = distinct_verified_frames(data.get("capturedStreams"))
    generated = distinct_verified_frames(data.get("generatedMotion"))
    storage = verified_storage(data.get("storage"))
    return {"mode":data["mode"], "fps":24, "capturedRatio":ratio(captured,final),
            "generatedMotionRatio":ratio(generated,placed), "placedMotionFrames":placed,
            "stillCandidateCount":data.get("stillCandidateCount") if nonnegative_int(data.get("stillCandidateCount")) else None,
            "placedStillCount":data.get("placedStillCount") if nonnegative_int(data.get("placedStillCount")) else None,
            "candidatePayloadEstimateMB":estimated_payload_mb(data.get("assumedMbps"),generated),
            **storage, "note":"Not a storage-capacity, profitability, cost or project completion claim; missing values are null."}

if __name__ == "__main__":
    json.dump(evaluate(json.load(sys.stdin)),sys.stdout,indent=2,allow_nan=False)
    print()
