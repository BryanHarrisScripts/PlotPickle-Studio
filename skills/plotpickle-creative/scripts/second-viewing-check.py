#!/usr/bin/env python3
"""Optional read-only check of supplied first/informed reading evidence.

This verifies correspondence within supplied metadata, not the source itself,
an actual audience's reaction, artistic quality, or authorization to change.
"""
import json
import re
import sys
from pathlib import Path

def inspect(source, plan):
    findings=[]
    def check(code, message):
        findings.append({"code":code,"message":message})
    def text(v):return isinstance(v,str) and bool(v.strip())
    pin=source.get("pin")
    if not isinstance(pin,dict) or not text(pin.get("projectId")) or not re.fullmatch(r"[a-f0-9]{64}",str(pin.get("sha256",""))) or type(pin.get("revision")) is not int or pin["revision"]<0 or plan.get("pin")!=pin:
        check("source-pin","Reopen the exact selected source; identity or revision is unknown/stale.")
        return result(findings)
    raw=source.get("passages",[])
    records={}
    if not isinstance(raw,list):
        check("source-records","No supplied source passage records.")
        return result(findings)
    for r in raw:
        if not isinstance(r,dict) or not text(r.get("id")) or not text(r.get("scene")) or type(r.get("presentation")) is not int or r["presentation"]<0 or not text(r.get("observation")) or r["id"] in records:
            check("source-records","Invalid or duplicate passage record.")
        else:records[r["id"]]=r
    scene=plan.get("selectedScene")
    selected=[r for r in records.values() if r["scene"]==scene]
    if not selected:
        check("selected-scene","Selected scene has no exact supplied source evidence.")
        return result(findings)
    position=max(r["presentation"] for r in selected)
    def ids(value,label):
        if not isinstance(value,list) or not all(text(x) for x in value):
            check("evidence-list",label+": explicit passage IDs or an empty unknown list required.")
            return []
        missing=[x for x in value if x not in records]
        if missing:check("unknown-evidence",label+": supplied source does not contain "+", ".join(missing)+". Treat as unknown/proposal, not observed.")
        return [x for x in value if x in records]
    first=plan.get("first",{})
    if not isinstance(first,dict):first={}
    first_ids=ids(first.get("evidence",[]),"First pass")
    if not first_ids:check("first-evidence","Identify an observable earlier passage or mark first reading unknown.")
    if any(records[x]["presentation"]>position for x in first_ids):
        check("first-pass-leak","Later evidence cannot support an uninformed first-pass observation.")
    if not any(records[x]["scene"]==scene for x in first_ids):
        check("first-scene","First pass must retain the selected scene's observable purpose.")
    if not text(first.get("purpose")):check("immediate-purpose","State the immediate dramatic purpose; don't rely on future revelation alone.")
    if first.get("readerType") not in ("actual-notes","familiar-reader-simulation","unknown"):
        check("reader-type","Separate actual reader notes, simulation and unknown.")
    if first.get("readerType")=="actual-notes" and not text(first.get("notesEvidence")):
        check("reader-notes","Real reader response not established from metadata; label it unknown or simulation.")
    if first.get("claimsAudiencePrediction") is True or plan.get("claimsAudiencePrediction") is True:
        check("no-prediction","A first pass or reread cannot forecast the reaction of an audience.")
    if "score" in plan or "score" in first:
        check("no-score","This optional lesson is not a numerical craft assessment.")
    later=plan.get("reread",{})
    if not isinstance(later,dict):later={}
    later_ids=ids(later.get("laterEvidence",[]),"Informed reread")
    if later_ids and any(records[x]["presentation"]<=position for x in later_ids):
        check("later-evidence","Label earlier evidence separately from later source passages.")
    if later.get("readingKind") not in ("retained","complicated","changed","unknown","proposal"):
        check("reading-kind","Label whether the earlier reading remains, is complicated, changes, is unknown, or is a proposal.")
    if later.get("readingKind") in ("changed","complicated") and not later_ids:
        check("later-unknown","A changed reading needs verified later evidence within scope; otherwise label hypothesis/proposal.")
    if later.get("claimsEarlierClue") is True:
        clue_ids=ids(later.get("earlierClue",[]),"Claimed earlier clue")
        if not clue_ids or any(records[x]["presentation"]>position for x in clue_ids):
            check("unplanted-clue","The claimed earlier clue is not established by earlier supplied evidence. Do not retrofit it as fact.")
    ambiguity=plan.get("ambiguity",{})
    if isinstance(ambiguity,dict):
        causes=ids(ambiguity.get("causalEvidence",[]),"Dramatic cause")
        if ambiguity.get("essentialCauseUnresolved") is True and not causes:
            check("cause-question","Essential dramatic cause is not established; ask about intent or the smallest missing passage.")
        # Intentionally unresolved factual truth alone is not a defect.
    motifs=plan.get("motifs",[])
    if not isinstance(motifs,list):motifs=[];check("motif-shape","Motif records must be an optional list.")
    for m in motifs:
        if not isinstance(m,dict):
            check("motif-shape","Invalid motif proposal.");continue
        earlier=ids(m.get("earlier",[]),"Earlier motif occurrence")
        repeat=ids(m.get("later",[]),"Later motif occurrence")
        if m.get("meaningChanged") is True and (not earlier or not repeat or max(records[x]["presentation"] for x in earlier)>=min(records[x]["presentation"] for x in repeat) or not text(m.get("changedContext"))):
            check("motif-context","Distinguish literal recurrence from a changed meaning supported by later context.")
    order=plan.get("presentationOrder")
    if order is not None:
        if not isinstance(order,dict):
            check("order-shape","Optional presentation comparison needs two explicit scoped event lists.")
        else:
            a,b=ids(order.get("current",[]),"Current arrangement"),ids(order.get("alternative",[]),"Proposed alternative")
            if len(a)!=len(set(a)) or len(b)!=len(set(b)) or not a or set(a)!=set(b):
                check("order-scope","Compare the same selected events; do not silently add or remove source facts.")
            if order.get("state")!="proposal":
                check("order-proposal","Alternative arrangement remains an unsaved proposal.")
            # A chronology reversal or a retained order is not a violation.
    return result(findings)

def result(findings):
    return {"scope":"supplied-evidence-only","findingCount":len(findings),"findings":findings,
            "sourceAuthenticated":False,"actualAudienceResponseVerified":False,"qualityScoreAssigned":False,
            "projectWritten":False,"generationAuthorized":False,"saveLockVerified":False}

if __name__=="__main__":
    if len(sys.argv)!=3:raise SystemExit("Usage: second-viewing-check.py SOURCE.json PLAN.json")
    try:
        source,plan=(json.loads(Path(p).read_text(encoding="utf-8")) for p in sys.argv[1:])
        if not isinstance(source,dict) or not isinstance(plan,dict):raise ValueError("Two JSON objects required")
        out=inspect(source,plan)
    except (OSError,ValueError,TypeError,KeyError) as err:
        raise SystemExit("Cannot review supplied evidence: "+str(err))
    print(json.dumps(out,indent=2))
    raise SystemExit(0 if not out["findings"] else 1)
