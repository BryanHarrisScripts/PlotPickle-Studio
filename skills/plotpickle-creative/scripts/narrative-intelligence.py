"""Native, read-only narrative metrics over human-confirmed source annotations.
No inference, external services, project writes, or universal quality grade.
"""
import hashlib
import json
import math

FUNCTIONS = {"plot", "character", "theme", "world", "atmosphere", "setup", "payoff", "rhythm"}
RELATIONS = {"cause", "obstruction", "sequence", "unknown"}
def require(ok, message):
    if not ok:
        raise ValueError(message)
def ratio(n, d):
    return {"numerator": n, "denominator": d, "ratio": n/d if d else None}
def analyze(project_bytes, annotations, *, preview=False):
    project = json.loads(project_bytes)
    pin = {"id": project.get("id"), "revision": project.get("revision"), "sha256": hashlib.sha256(project_bytes).hexdigest()}
    require(isinstance(pin["id"], str) and bool(pin["id"]) and pin["revision"] is not None, "Invalid project identity")
    require(annotations.get("project") == pin, "Source revision/hash mismatch")
    raw = project.get("sourceEvidence", {}).get("screenplay", {}).get("passages", [])
    records = {p["id"]:p for p in raw if isinstance(p,dict) and isinstance(p.get("id"),str) and isinstance(p.get("text"),str)}
    passages = set(records)
    require(len(passages)==len(raw) and bool(passages), "Missing or duplicate source passages")
    scenes = annotations.get("scenes", [])
    require(isinstance(scenes,list) and 0 < len(scenes) <= 2000, "Invalid scene list")
    def evidence(row):
        refs=row.get("passageIds")
        require(isinstance(refs,list) and bool(refs) and all(isinstance(x,str) and x in passages for x in refs), "Unbound passage evidence")
        require(row.get("confirmed") is (False if preview else True), "Preview requires unconfirmed annotations" if preview else "Human-confirmed annotation required")
    byid={}
    for s in scenes:
        require(isinstance(s,dict) and isinstance(s.get("id"),str) and s["id"] and s["id"] not in byid, "Invalid/duplicate scene ID")
        evidence(s)
        f=s.get("functions")
        require(f is None or isinstance(f,list) and all(isinstance(x,str) and x in FUNCTIONS for x in f), "Invalid scene function")
        u=s.get("u")
        require(u is None or type(u) in (int,float) and math.isfinite(u) and 0<=u<=1, "Invalid normalized time")
        if preview:
            require(s["id"].startswith("scene-") and s["id"][6:].isdigit(), "Preview requires canonical scene-N IDs")
            require(all(records[x].get("sceneNumber")==int(s["id"][6:]) for x in s["passageIds"]), "Preview passage does not belong to scene")
        byid[s["id"]]=s
    order={s["id"]:i for i,s in enumerate(scenes)}
    addresses=[{"sceneId":s["id"],"block":min(24, math.floor(24*s["u"])+1),"miniBlock":min(96,math.floor(96*s["u"])+1)} for s in scenes if s.get("u") is not None]
    if preview:
        require(list(map(lambda s:int(s["id"][6:]),scenes))==sorted(map(lambda s:int(s["id"][6:]),scenes)), "Preview scenes must follow source order")
        addresses=[]
        for s in scenes:
            coords=sorted({(records[x].get("blockNumber"),records[x].get("miniBlockNumber")) for x in s["passageIds"] if type(records[x].get("blockNumber")) is int and type(records[x].get("miniBlockNumber")) is int and 1<=records[x]["blockNumber"]<=24 and 1<=records[x]["miniBlockNumber"]<=4})
            addresses.extend({"sceneId":s["id"],"block":b,"miniBlock":m,"globalMiniBlock":(b-1)*4+m} for b,m in coords)
    edges={}
    for e in annotations.get("transitions",[]):
        evidence(e)
        a,b=e.get("from"),e.get("to")
        require(a in order and b in order and order[b]==order[a]+1 and (a,b) not in edges, "Invalid/duplicate adjacent transition")
        if preview:
            require(int(b[6:])==int(a[6:])+1,"Preview transitions must be adjacent in the saved screenplay")
            require({int(a[6:]),int(b[6:])}=={records[x].get("sceneNumber") for x in e["passageIds"]},"Transition evidence must cover both scenes")
        require(e.get("relation") in RELATIONS,"Invalid relation")
        edges[a,b]=e["relation"]
    transition_rows = {(e["from"], e["to"]): e for e in annotations.get("transitions", [])}
    known=[r for r in edges.values() if r!="unknown"]
    contribution=[s for s in scenes if s.get("functions") is not None]
    setups={}
    for row in annotations.get("setups",[]):
        evidence(row); k=row.get("id")
        require(isinstance(k,str) and k and k not in setups and row.get("sceneId") in byid,"Invalid setup")
        if preview:
            require(all(records[x].get("sceneNumber")==int(row["sceneId"][6:]) for x in row["passageIds"]), "Setup passage does not belong to scene")
        setups[k]=row
    paid=set()
    payoff_rows={}
    for row in annotations.get("payoffs",[]):
        evidence(row); k=row.get("setupId"); target=row.get("sceneId")
        require(k in setups and target in order and order[target]>order[setups[k]["sceneId"]],"Invalid payoff reference")
        if preview:
            require(all(records[x].get("sceneNumber")==int(target[6:]) for x in row["passageIds"]), "Payoff passage does not belong to scene")
        paid.add(k)
        payoff_rows.setdefault(k, []).append({"sceneId":target, "passageIds":row["passageIds"]})
    states={}
    for row in annotations.get("characterStates",[]):
        evidence(row); k=row.get("characterId"); s=row.get("sceneId")
        require(isinstance(k,str) and bool(k) and s in order and isinstance(row.get("state"),str) and bool(row["state"].strip()),"Invalid character state")
        require(s not in states.setdefault(k,{}),"Duplicate character state")
        states[k][s]=row["state"]
    changes=[]
    for k,rows in sorted(states.items()):
        seq=sorted(rows,key=order.get)
        changes.append({"characterId":k,"observedStates":len(seq),"changes":ratio(sum(rows[a]!=rows[b] for a,b in zip(seq,seq[1:])),max(0,len(seq)-1))})
    result = {"project":pin,"mode":"read-only-preview" if preview else "read-only","approvalStatus":"unconfirmed-preview" if preview else "human-confirmed-annotations","projectMutated":False,
        "sourceEvidence":[{"sceneId":s["id"],"passageIds":s["passageIds"]} for s in scenes],"profile":annotations.get("profile","author-selected"),
        "causalBinding":ratio(sum(x in {"cause","obstruction"} for x in known),len(known)),
        "transitionCoverage":ratio(len(known),max(0,len(scenes)-1)),
        "sceneContribution":ratio(sum(bool(s["functions"]) for s in contribution),len(contribution)),
        "contributionCoverage":ratio(len(contribution),len(scenes)),
        "unresolvedSetupIds":sorted(set(setups)-paid),"observedSetupPayoff":ratio(len(paid),len(setups)),
        "characterProgression":changes,"coordinates":addresses,
        "informationEconomy":{"status":"unknown","reason":"Requires separately reviewed information-unit annotations; not inferred from text length."},
        "limits":["Preview labels are proposals, not creator approvals." if preview else "Source binding and human-confirmed labels do not prove semantic truth.","No universal quality score or automatic edits; noncausal and unresolved choices may be intentional.","Coordinates are nominal feature scaffold addresses, not timing mandates."]}

    if preview:
        # A bounded slice is not proof that an unobserved payoff never occurs.
        transitions = []
        for a,b in zip(scenes, scenes[1:]):
            key = (a["id"], b["id"])
            if int(key[1][6:]) != int(key[0][6:]) + 1:
                continue
            row = transition_rows.get(key)
            transitions.append({"from":key[0], "to":key[1],
                                "relation":row["relation"] if row else "unknown",
                                "status":"annotated" if row and row["relation"] != "unknown" else "unknown",
                                "passageIds":row["passageIds"] if row else []})
        result["sceneAudit"] = {
            "transitions":transitions,
            "setupPayoffs":[{"setupId":k, "sceneId":row["sceneId"], "passageIds":row["passageIds"],
                             "status":"observed_in_slice" if k in paid else "unknown_in_slice",
                             "payoffs":payoff_rows.get(k, [])}
                            for k,row in sorted(setups.items())],
        }
    return result

if __name__=="__main__":
    import argparse
    from pathlib import Path
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",required=True)
    p.add_argument("--annotations",required=True)
    p.add_argument("--preview",action="store_true",help="Evaluate explicitly unconfirmed draft annotations; never creator approval")
    args=p.parse_args()
    print(json.dumps(analyze(Path(args.project).read_bytes(),json.loads(Path(args.annotations).read_text(encoding="utf-8")),preview=args.preview),indent=2))