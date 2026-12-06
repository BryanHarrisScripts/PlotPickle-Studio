"""Read-only #70 Storyboard audience review for two saved frames in one Mini-Block."""
import argparse
import hashlib
import json
import re
from pathlib import Path


def digest(data):
    return hashlib.sha256(data).hexdigest()


def pin(checkpoint):
    a = checkpoint.get("active")
    if checkpoint.get("schema") != "plotpickle.continue-checkpoint.v1" or not isinstance(a, dict):
        raise ValueError("No authorized saved Studio project")
    out = tuple(a.get(k) for k in ("projectId", "sourceRevision", "ppfSha256", "studioRevision"))
    if (not isinstance(out[0], str) or not out[0] or
            type(out[1]) is not int or out[1] < 0 or type(out[3]) is not int or out[3] < 0 or
            not isinstance(out[2], str) or not re.fullmatch("[a-f0-9]{64}", out[2])):
        raise ValueError("Invalid saved source pin")
    return out


def pair_review(before, state, after, selected, image_bytes, notes):
    project, revision, sha, studio = pin(before)
    if pin(after) != (project, revision, sha, studio) or before.get("fingerprint") != after.get("fingerprint"):
        raise ValueError("Studio changed during review; restart")
    p, source = state.get("project", {}), state.get("sourceDocument")
    if (p.get("id"), p.get("sourceRevision"), p.get("ppfSha256"), state.get("revision")) != (project, revision, sha, studio):
        raise ValueError("Readback is for the wrong project or revision")
    if not isinstance(source, str) or digest(source.encode()) != sha:
        raise ValueError("Exact saved screenplay bytes unavailable or changed")
    data = json.loads(source)
    if data.get("id") != project or data.get("revision") != revision:
        raise ValueError("Saved source identity does not match the working copy")
    if (len(selected) != 2 or any(type(x) is not int or x < 1 for x in selected)
            or selected[0] >= selected[1] or set(image_bytes) != set(selected)):
        raise ValueError("Select two distinct saved shots in order")
    rows = state.get("shots", [])
    passages = {}
    for x in data.get("sourceEvidence", {}).get("screenplay", {}).get("passages", []):
        if x.get("id") in passages:
            raise ValueError("Repeated saved passage identifier")
        passages[x.get("id")] = x
    frames, seen_sha = {}, set()
    for n in selected:
        matching = [x for x in rows if type(x.get("shot")) is int and x["shot"] == n]
        if len(matching) != 1:
            raise ValueError("Shot is missing or ambiguous")
        r, raw = matching[0], image_bytes[n]
        a = r.get("address", {})
        b, m, k = (a.get(s) for s in ("block", "miniBlock", "shot"))
        if (any(type(v) is not int for v in (b,m,k)) or not 1 <= b <= 24 or
                not 1 <= m <= 4 or not 1 <= k <= 25):
            raise ValueError("Shot has no canonical Mini-Block address")
        if not isinstance(raw, bytes) or not raw or r.get("mediaVerified") is not True or digest(raw) != r.get("sha256"):
            raise ValueError("Missing, unverified, or mismatched original frame")
        if r["sha256"] in seen_sha:
            raise ValueError("The two saved records resolve to the same image")
        seen_sha.add(r["sha256"])
        refs = r.get("passageIds")
        if not isinstance(refs, list) or not refs or any(
                not isinstance(ref,str) or ref not in passages or
                (passages[ref].get("blockNumber"),passages[ref].get("miniBlockNumber")) != (b,m)
                for ref in refs):
            raise ValueError("Shot lacks exact saved passage evidence in its Mini-Block")
        frames[n] = {"shot": n, "block": b, "miniBlock": m, "position": k, "sha256": r["sha256"],
                     "passageIds": list(dict.fromkeys(refs))}
    a,b = (frames[n] for n in selected)
    if (a["block"],a["miniBlock"]) != (b["block"],b["miniBlock"]) or a["position"] >= b["position"]:
        raise ValueError("Both frames must be in the same Mini-Block in saved order")
    if set(notes) - {"project","question","observations","reading","unknown","suggestion"} or notes.get("project") != {
        "id":project,"revision":revision,"sha256":sha
    }:
        raise ValueError("Review notes do not match the saved source")
    question=notes.get("question")
    if not isinstance(question,str) or not question.strip():
        raise ValueError("Select one audience question")
    raw_notes=notes.get("observations",[])
    if not isinstance(raw_notes,list) or len(raw_notes)>6:
        raise ValueError("Supply at most six inspected-frame observations")
    observations=[]
    for row in raw_notes:
        if not isinstance(row,dict) or set(row)!={"shot","sha256","passageIds","detail"}:
            raise ValueError("Each observation needs a pinned image, source citations, and visible detail")
        n=row["shot"]; f=frames.get(n) if type(n) is int else None
        refs=row["passageIds"]
        if (not f or row["sha256"]!=f["sha256"] or not isinstance(refs,list) or not refs or
                any(not isinstance(ref,str) or ref not in f["passageIds"] for ref in refs) or
                not isinstance(row["detail"],str) or not row["detail"].strip()):
            raise ValueError("Observation does not match this frame and its saved source links")
        observations.append({**row,"detail":row["detail"].strip()})
    complete={x["shot"] for x in observations}==set(selected)
    for key in ("reading","unknown","suggestion"):
        if key in notes and (not isinstance(notes[key],str) or not notes[key].strip()):
            raise ValueError("Review notes must be nonempty text")
    if not complete and any(key in notes for key in ("reading","suggestion")):
        raise ValueError("A comparison needs visible observations from both frames")
    return {"mode":"storyboard-audience-review","question":question.strip(),"sourceRevision":revision,
            "block":a["block"],"miniBlock":a["miniBlock"],"frames":[a,b],"observations":observations,
            "status":"provisional" if complete else "unknown","possibleReading":notes.get("reading"),
            "unknown":notes.get("unknown"),"optionalExperiment":notes.get("suggestion"),
            "limits":"Citations and exact bytes checked; visual observations are authored, not measured. Still frames do not establish movement, timing or actual viewer reaction.",
            "projectMutated":False,"timelineMutated":False}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ("before","state","after","annotations","first-image","second-image"):
        p.add_argument("--"+k,type=Path,required=True)
    p.add_argument("--shots",type=int,nargs=2,required=True)
    a=p.parse_args()
    read=lambda path: json.loads(path.read_text(encoding="utf-8"))
    try:
        print(json.dumps(pair_review(read(a.before),read(a.state),read(a.after),a.shots,
          dict(zip(a.shots,[a.first_image.read_bytes(),a.second_image.read_bytes()])),read(a.annotations)),indent=2))
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as e:
        p.exit(1,f"BLOCKED: {e}\n")

if __name__ == "__main__":
    main()
