#!/usr/bin/env python3
"""Private QA-only bounded read dedup. No persistent cache or changed approval semantics."""
from pathlib import Path
import argparse

def exact(s,old,new):
    if s.count(old)!=1:raise ValueError("Unexpected exact 3.0.17 runtime anchor: "+old[:90])
    return s.replace(old,new)
def apply(runtime):
    p=runtime/"studio.mjs";s=p.read_text(encoding="utf8")
    a=" let end=0,last=0;const occupied=new Set(),blocks=[];\n for(const c of video){"
    b=""" // Validate source once; each logical address and creator lock stays independent.
 if(typeof state.sourceDocument!=='string'||await hashBytes(new TextEncoder().encode(state.sourceDocument))!==state.project?.ppfSha256)throw Error('Studio PPF bytes are missing or changed');
 const exactDoc=JSON.parse(state.sourceDocument),verifiedOriginals=new Map();
 let end=0,last=0;const occupied=new Set(),blocks=[];
 for(const c of video){"""
    s=exact(s,a,b)
    a="  if(await verifiedBlockCandidate(request,env,state,s[0])!=='verified-working-copy')throw Error('Existing working-copy creator lock no longer verified');"
    b="""  const picture=s[0],review=state.reviews?.['image:'+picture.shot];
  if(!picture.mediaVerified||!picture.passageIds?.length||review?.flag||['Flagged','Revision requested','Needs review'].includes(review?.status)||!exactWorkingCopyApproval(state,picture))throw Error('Existing working-copy creator lock no longer verified');
  verifyWorkingCopyRecord(state,picture,exactDoc);
  const priorOriginal=verifiedOriginals.get(picture.sha256);
  if(priorOriginal){if(priorOriginal.bytes!==picture.bytes||priorOriginal.mime!==picture.mime)throw Error('Same original hash has conflicting identity');}
  else {await readStoredImage(request,env,picture);verifiedOriginals.set(picture.sha256,{bytes:picture.bytes,mime:picture.mime});}"""
    s=exact(s,a,b);p.write_bytes(s.encode())
    p=runtime/"native/production-native-worker.mjs";s=p.read_text(encoding="utf8")
    a="""    const verifiedWorkingCopies=new Set();
    for(const shot of current.shots?.filter(x=>x.origin==='studio-working-copy')??[]){
     const image=await callOriginal('studio_get_image',{shot:shot.shot});
     if(image.sha256!==shot.sha256||!/^data:image\\/(png|webp);base64,/.test(image.dataUrl??''))throw Error('Working-copy original unavailable');
     const bytes=Uint8Array.from(atob(image.dataUrl.split(',')[1]),c=>c.charCodeAt(0)),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
     if(hash!==shot.sha256||bytes.length!==shot.bytes)throw Error('Working-copy original bytes changed');
     verifiedWorkingCopies.add(shot.workingCopyId);
    }"""
    b="""    // Request-local proof per exact original. The projection below still validates
    // every separate working-copy record, source address and approval.
    const verifiedWorkingCopies=new Set(),verifiedOriginals=new Map();
    for(const shot of current.shots?.filter(x=>x.origin==='studio-working-copy')??[]){
     const prior=verifiedOriginals.get(shot.sha256);
     if(prior){if(prior.bytes!==shot.bytes||prior.mime!==shot.mime)throw Error('Same original hash has conflicting identity');}
     else {
      const image=await callOriginal('studio_get_image',{shot:shot.shot});
      if(image.sha256!==shot.sha256||!/^data:image\\/(png|webp);base64,/.test(image.dataUrl??''))throw Error('Working-copy original unavailable');
      const bytes=Uint8Array.from(atob(image.dataUrl.split(',')[1]),c=>c.charCodeAt(0)),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
      if(hash!==shot.sha256||bytes.length!==shot.bytes||!image.dataUrl.startsWith('data:'+shot.mime+';base64,'))throw Error('Working-copy original bytes changed');
      verifiedOriginals.set(shot.sha256,{bytes:shot.bytes,mime:shot.mime});
     }
     verifiedWorkingCopies.add(shot.workingCopyId);
    }"""
    s=exact(s,a,b);p.write_bytes(s.encode())
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("runtime",type=Path);a=p.parse_args();apply(a.runtime);print("Private request-local original proof dedup applied.")
