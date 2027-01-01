 // Private server-only checkpoint primitive. Not exported as MCP or routed to any live Surface.
 // The engine must supply authoritative immutable versions (not a caller's ETag), an exact
 // current-source/state stamp, and its existing full decoder. No media proof is synthesized.
 const enc=new TextEncoder(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const positive=x=>Number.isSafeInteger(x)&&x>0;
 const require=(yes,why)=>{if(!yes)throw Error(why);};
 const clone=x=>JSON.parse(JSON.stringify(x));
 export async function proofDigest(x){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(x)))),b=>b.toString(16).padStart(2,'0')).join('');}
 const schema='plotpickle.separate-batch-proof-job.v1', maxItems=700, maxStepBytes=6*1024*1024, maxStepItems=4, meta={contentType:'application/json',cacheControl:'private,no-store'};
 const version=v=>{require(v&&typeof v.etag==='string'&&v.etag&&typeof v.version==='string'&&v.version&&positive(v.size),'Authoritative immutable storage version unavailable; stop');return {etag:v.etag,version:v.version,size:v.size};};
 const statePin=x=>{require(x&&Number.isSafeInteger(x.engineRevision)&&x.engineRevision>=0&&Number.isSafeInteger(x.timelineRevision)&&x.timelineRevision>=0&&hex(x.stateSha256)&&typeof x.stateEtag==='string'&&x.stateEtag,'Exact state and both CAS pins required');return clone(x);};
 const modes={png:['fresh-png-full-decode'],motion:['fresh-motion-sha-container-prior-full-decode-evidence','fresh-motion-full-decode'],pcm:['fresh-pcm-all-scalar-samples']};
 const item=x=>{require(x&&typeof x.id==='string'&&x.id.length<=300&&x.id.length>0&&['png','motion','pcm'].includes(x.kind)&&hex(x.sha256)&&positive(x.bytes)&&x.bytes<=({png:6,motion:12,pcm:9}[x.kind])*1024*1024,'Bounded exact media item required');return clone(x);};
 export async function createBatchProofJob({bucket,dir,account,approval,phase,pin,target,items,io}){
  require(bucket?.get&&bucket?.put&&typeof dir==='string'&&dir.endsWith('/')&&hex(account)&&hex(approval)&&['register','place','readback'].includes(phase)&&typeof io?.readScope==='function'&&typeof io?.readVersions==='function'&&typeof io?.verifyOriginal==='function','Server-owned proof job unavailable');
  require(Array.isArray(items),'Exact media inventory required');const scope=statePin(pin),inventory=items.map(item);require(target&&Object.keys(target).sort().join(',')==='engineRevision,stateSha256,timelineRevision'&&target.engineRevision===scope.engineRevision+(phase==='readback'?0:1)&&target.timelineRevision===scope.timelineRevision+(phase==='place'?1:0)&&hex(target.stateSha256)&&(phase==='readback'?target.stateSha256===scope.stateSha256:target.stateSha256!==scope.stateSha256),'Deterministic exact target state and revisions required');target=clone(target);require(inventory.length>0&&inventory.length<=maxItems&&new Set(inventory.map(i=>i.id)).size===inventory.length,'Unique bounded media inventory required');
  const plan={schema,account,approval,phase,scope,target,inventory},job=await proofDigest(plan),prefix=dir+'durable-job/v1/'+job+'/';
  const stable=async()=>require(same(statePin(await io.readScope()),scope),'Source or either CAS pin changed; stop');
  const read=async file=>{const object=await bucket.get(prefix+file+'.json');if(!object)return null;const {data,seal}=await object.json();require(object.etag&&data?.job===job&&seal===await proofDigest([prefix,file,data]),'Checkpoint seal or identity changed; stop');return {data,etag:object.etag};};
  const write=async(file,data,etag=null)=>{const sealed={data:{job,...data}};sealed.seal=await proofDigest([prefix,file,sealed.data]);const written=await bucket.put(prefix+file+'.json',JSON.stringify(sealed),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'},httpMetadata:meta});const got=await read(file);require(got&&same(got.data,sealed.data),'Checkpoint write conflict; reopen exact job');return {alreadyWritten:!written,data:got.data};};
  const readyPlan=async()=>{const p=await read('plan');require(p&&same(p.data.plan,plan),'Exact durable approval plan missing; reopen');return p;};
  async function authorize(){await stable();const old=await read('plan');if(old){require(same(old.data.plan,plan),'Exact durable plan differs');return {alreadyWritten:true,data:old.data};}return write('plan',{plan});}
  // Batch metadata access is supplied by the authoritative storage adapter (list/head),
  // and must attest all items in order. No fallback to client, cached, or unversioned proof.
  async function snapshot(){
   await stable();await readyPlan();const versions=(await io.readVersions(inventory)).map(version);require(versions.length===inventory.length,'Incomplete authoritative storage versions');
   const checkpoint=await read('proofs'),prior=checkpoint?.data.rows??inventory.map(()=>null);require(Array.isArray(prior)&&prior.length===inventory.length,'Exact proof inventory length differs');
   const rows=prior.map((r,i)=>{if(!r)return null;require(r.index===i&&same(r.item,inventory[i])&&r.mediaVerified===true&&modes[r.item.kind]?.includes(r.verificationMode)&&r.sha256===inventory[i].sha256&&r.bytes===inventory[i].bytes,'Exact prior proof differs');require(same(r.version,versions[i]),'Original storage version changed; stop');return r;});
   return {versions,rows,verified:rows.filter(Boolean).length,total:rows.length,etag:checkpoint?.etag??null};
  }
  async function advance(){
   require(!await read('commit-intent'),'Unknown prior commit result; reopen exact state before any retry');const p=await snapshot();let count=0,bytes=0;
   // Large single originals remain bounded by the validated media import cap; never split
   // a decoder result into pseudo-proofs. A future adapter can prove chunked motion natively.
   for(let i=0;i<inventory.length;i++){
    if(p.rows[i])continue;const original=inventory[i];if(count&&(count>=maxStepItems||bytes+original.bytes>maxStepBytes))break;
    const proof=await io.verifyOriginal(original,p.versions[i]);require(proof?.mediaVerified===true&&modes[original.kind]?.includes(proof.verificationMode)&&proof.sha256===original.sha256&&proof.bytes===original.bytes&&same(version(proof.version),p.versions[i]),'Exact full original proof differs');
    await stable();const now=(await io.readVersions([original])).map(version);require(now.length===1&&same(now[0],p.versions[i]),'Original version changed during verification');
    p.rows[i]={index:i,item:original,version:p.versions[i],sha256:proof.sha256,bytes:proof.bytes,mediaVerified:true,verificationMode:proof.verificationMode};count++;bytes+=original.bytes;
   }
   await stable();if(count)await write('proofs',{rows:p.rows},p.etag);const next=await snapshot();return {job,phase,stage:next.verified===next.total?'ready':'verifying',verified:next.verified,total:next.total,checkedThisStep:count,bytesThisStep:bytes,storyChanged:false};
  }
  async function status(){const fence=await read('commit-intent');if(fence)return {job,phase,stage:'reopen-required',storyChanged:'unknown; readback required'};const p=await snapshot();return {job,phase,stage:p.verified===p.total?'ready':'verifying',verified:p.verified,total:p.total,storyChanged:false};}
  // This is only a precondition ticket. It is NOT a save/placement receipt, and is
  // not an MCP tool. The engine must atomically CAS against the same state ETag and
  // both revisions; independently reopen exact target, original scope, and saved
  // approval/placement, then separately verify each actual original again.
  async function beginAtomicCommit(){require(phase!=='readback','Readback phase cannot commit state');
   require(!await read('commit-intent'),'Unknown prior commit result; reopen exact state before any retry');const p=await snapshot();require(p.verified===p.total,'Original proof incomplete; resume bounded checks');
   require(!await read('commit-intent'),'Unknown prior commit result; reopen exact state before any retry');
   const mediaDigest=await proofDigest(p.rows);await stable();
   const ticket=await write('commit-intent',{phase,scope,target,mediaDigest});
   require(!ticket.alreadyWritten,'Unknown prior commit result; reopen exact state before any retry');
   return {job,phase,scope,target,mediaDigest,versions:p.versions,requiresAtomicCAS:true,successNotYetVerified:true};
  }
  async function reopenCommit(){
   await readyPlan();const fence=await read('commit-intent');require(fence&&same(fence.data.scope,scope)&&same(fence.data.target,target)&&hex(fence.data.mediaDigest),'No exact commit intent to reconcile');
   const actual=statePin(await io.readScope());
   if(same(actual,scope))return {job,phase,stage:'base-observed',automaticRetryAllowed:false,storyChanged:false};
   require(actual.engineRevision===target.engineRevision&&actual.timelineRevision===target.timelineRevision&&actual.stateSha256===target.stateSha256,'Unknown or conflicting commit state; stop');
   return {job,phase,stage:'target-observed; independent exact media readback required',automaticRetryAllowed:false,storyChanged:true,successNotYetVerified:true};
  }
  return Object.freeze({job,authorize,advance,status,beginAtomicCommit,reopenCommit});
 }
