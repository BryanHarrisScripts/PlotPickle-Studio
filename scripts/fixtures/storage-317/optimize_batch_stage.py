#!/usr/bin/env python3
"""Private QA: parallel bounded receipt reads, request-local exact version proofs.
No change to authorization, receipt validation, original byte decode, or CAS registration.
"""
from pathlib import Path
import argparse

def exact(s,a,b):
    if s.count(a)!=1:raise ValueError("Unexpected runtime anchor: "+a[:90])
    return s.replace(a,b)
def apply(runtime):
    p=runtime/"native/first-image-draft.mjs";s=p.read_text(encoding="utf8")
    s=exact(s,"async function batchStorageReceipt(request,env,args,io,manifest,i){","async function batchStorageReceipt(request,env,args,io,manifest,i,versionProofs=null){")
    a=""" const key=io.mediaKey(request,row.sha256),o=typeof env.BUCKET.head==='function'?await env.BUCKET.head(key):await env.BUCKET.get(key);
 if(!o||o.etag!==rec.etag)throw Error('Original storage changed; restage exact bytes: '+rowAddress(row));"""
    b=""" // Same existing account-scoped immutable original: read its current ETag once
 // per read/commit transaction. Every separate address receipt is still checked.
 const key=io.mediaKey(request,row.sha256);
 let proof=versionProofs?.get(key);
 if(!proof){proof=(async()=>{const o=typeof env.BUCKET.head==='function'?await env.BUCKET.head(key):await env.BUCKET.get(key);return o?.etag??null})();if(versionProofs)versionProofs.set(key,proof);}
 if(await proof!==rec.etag)throw Error('Original storage changed; restage exact bytes: '+rowAddress(row));"""
    s=exact(s,a,b)
    a="""  const results=[];for(const item of args.items){if(!exact(item,stageRowProps)||!integer(item.index,0,manifest.rows.length-1))throw Error('Invalid batch stage item');results.push(await stageBatchRow(request,env,args,io,manifest,item.index,item.base64));}
  return {batchId,results,registered:0,nativePpfModified:false};"""
    b="""  // Distinct immutable originals can stage concurrently; repeated SHA records
  // use a serial group to avoid concurrent first-writes. Await every group before
  // reporting a partial failure, so retrying never races an unfinished receipt.
  const groups=new Map(),byIndex=new Map();
  for(const item of args.items){if(!exact(item,stageRowProps)||!integer(item.index,0,manifest.rows.length-1))throw Error('Invalid batch stage item');const key=manifest.rows[item.index].sha256,g=groups.get(key)??[];g.push(item);groups.set(key,g);}
  const outcomes=await Promise.allSettled([...groups.values()].map(async group=>{for(const item of group)byIndex.set(item.index,await stageBatchRow(request,env,args,io,manifest,item.index,item.base64));}));
  const failed=outcomes.find(x=>x.status==='rejected');if(failed)throw failed.reason;
  return {batchId,results:args.items.map(x=>byIndex.get(x.index)),registered:0,nativePpfModified:false};"""
    s=exact(s,a,b)
    a=""" const staged=[],remaining=[];for(const [i,r] of manifest.rows.entries()){let rec=null,reason='Not staged';try{rec=await batchStorageReceipt(request,env,args,io,manifest,i);}catch(e){reason=e.message;}if(rec)staged.push(rec);else remaining.push({index:i,address:rowAddress(r),sha256:r.sha256,existingId:r.existingId,reason});}"""
    b=""" const staged=[],remaining=[],versionProofs=new Map();
 // Bounded eight-way R2 receipt lookups; sort/retain exact row order after each group.
 for(let start=0;start<manifest.rows.length;start+=8){
  const entries=manifest.rows.slice(start,start+8);
  const found=await Promise.all(entries.map(async(r,j)=>{let rec=null,reason='Not staged';try{rec=await batchStorageReceipt(request,env,args,io,manifest,start+j,versionProofs);}catch(e){reason=e.message;}return {r,i:start+j,rec,reason}}));
  for(const x of found)if(x.rec)staged.push(x.rec);else remaining.push({index:x.i,address:rowAddress(x.r),sha256:x.r.sha256,existingId:x.r.existingId,reason:x.reason});
 }"""
    s=exact(s,a,b);p.write_bytes(s.encode())
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("runtime",type=Path);a=p.parse_args();apply(a.runtime);print("Private bounded batch receipt concurrency applied.")
