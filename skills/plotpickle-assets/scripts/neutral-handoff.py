"""Provider-neutral synthetic handoff boundary, not an external plugin connection."""
import hashlib
import re

def check(ok, msg):
    if not ok:
        raise ValueError(msg)
def token(x):
    return isinstance(x,str) and bool(re.fullmatch(r"[A-Za-z0-9_.:-]{1,128}",x))
def hex256(x):
    return isinstance(x,str) and bool(re.fullmatch(r"[a-f0-9]{64}",x))
def build_task(source, consent, destination, prompt, reference_hashes):
    """Caller must independently authenticate user, destination and consent."""
    keys=("projectId","shotId","revision","sourceSha256","correlationId")
    check(all(k in source for k in keys),"Missing source identity")
    check(all(token(source[k]) for k in ("projectId","shotId","correlationId")) and type(source["revision"]) is int and source["revision"]>=0 and hex256(source["sourceSha256"]),"Invalid source pin")
    check(token(destination),"Invalid destination")
    check(isinstance(prompt,str) and 0<len(prompt)<=4000,"Invalid prompt")
    check(isinstance(reference_hashes,list) and len(reference_hashes)<=8 and all(hex256(x) for x in reference_hashes),"Invalid references")
    expected={"destination":destination,"projectId":source["projectId"],"shotId":source["shotId"],"revision":source["revision"],"sourceSha256":source["sourceSha256"],"correlationId":source["correlationId"],"promptSha256":hashlib.sha256(prompt.encode()).hexdigest(),"referenceHashes":reference_hashes,"approved":True}
    check(consent==expected,"Consent scope mismatch")
    return {"schema":"plotpickle.handoff.v1",**{k:source[k] for k in keys},"destination":destination,"prompt":prompt,"referenceHashes":list(reference_hashes),"requestedKind":"image","mode":"candidate-only"}
def inspect_return(task, receipt, media, current, seen):
    check(task.get("schema")=="plotpickle.handoff.v1","Invalid task schema")
    for k in ("projectId","shotId","revision","sourceSha256"):
        check(current.get(k)==task.get(k),"Stale source")
    for k in ("projectId","shotId","revision","sourceSha256","correlationId","destination"):
        check(receipt.get(k)==task.get(k),"Receipt identity mismatch")
    check(token(receipt.get("assetId")) and receipt["assetId"] not in seen,"Missing or duplicate asset ID")
    check(isinstance(media,bytes) and 0<len(media)<=20*1024*1024,"Invalid media size")
    check(receipt.get("mediaType")=="image/png" and media.startswith(b"\x89PNG\r\n\x1a\n"),"Only PNG signature supported by prototype")
    h=hashlib.sha256(media).hexdigest()
    check(receipt.get("sha256")==h,"Asset hash mismatch")
    check(receipt.get("rightsStatus") in {"review-required","unknown"},"Rights must remain pending review")
    return {"mode":"candidate-only","assetId":receipt["assetId"],"sha256":h,"approval":"pending","locked":False,"projectMutated":False,"limitations":["Signature and digest only, not full media decoding or authorization.","No asset transfer, no provider call, no Save or Lock."]}
