// 3.0.17 private QA foundation. Pure planning over verified Studio projection.
// No filesystem, provider quota, account identity, approval or storage writes.
const SHA=/^[a-f0-9]{64}$/;
const PROVIDERS=new Set(['chatgpt-space','plotpickle-studio','my-computer','render-scratch']);
const ROLES=new Set(['original','working-copy','proxy','segment','export','archive']);
const isBytes=n=>Number.isSafeInteger(n)&&n>=0;
const assert=(ok,error)=>{if(!ok)throw Error(error)};
const sum=xs=>xs.reduce((a,b)=>{assert(isBytes(a+b),'Unsafe byte total');return a+b},0);
const hex=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))].map(x=>x.toString(16).padStart(2,'0')).join('');
const safeId=x=>typeof x==='string'&&x.length>0&&x.length<=160&&!/[\u0000-\u001f\u007f/\\?#]/u.test(x);
const validPin=p=>p&&safeId(p.projectId)&&SHA.test(p.ppfSha256)&&isBytes(p.sourceRevision)&&isBytes(p.studioRevision)&&isBytes(p.timelineRevision);
const samePin=(a,b)=>validPin(a)&&validPin(b)&&['projectId','ppfSha256','sourceRevision','studioRevision','timelineRevision'].every(k=>a[k]===b[k]);
const locationKey=l=>JSON.stringify([l.provider,l.role,l.locator]);

// Internal ownerScope is supplied by the authenticated server, never the client.
// Locations are verified receipts from supported adapters, not caller assertions.
export async function buildLocationManifest({ownerScope,pin,assets,receipts=[]}){
 assert(safeId(ownerScope)&&validPin(pin)&&Array.isArray(assets)&&Array.isArray(receipts),'Exact authenticated source pin required');
 const logical=new Map(),sizes=new Map(),byDigest=new Map();
 for(const a of assets){
  assert(safeId(a.id)&&safeId(a.version)&&SHA.test(a.sha256)&&isBytes(a.bytes)&&a.bytes>0&&typeof a.mime==='string','Invalid asset identity');
  const k=JSON.stringify([a.id,a.version]);assert(!logical.has(k),'Duplicate logical asset version');
  assert(!sizes.has(a.sha256)||sizes.get(a.sha256)===a.bytes,'Same hash with different byte count');
  sizes.set(a.sha256,a.bytes);logical.set(k,{id:a.id,version:a.version,sha256:a.sha256,bytes:a.bytes,mime:a.mime,sourceAddress:a.sourceAddress??null,passageIds:Array.isArray(a.passageIds)?a.passageIds.slice():[],registered:a.registered===true,creatorLocked:a.creatorLocked===true,timelinePlaced:a.timelinePlaced===true,locations:[]});
 }
 for(const l of receipts){
  assert(l.ownerScope===ownerScope&&samePin(l.pin,pin)&&PROVIDERS.has(l.provider)&&ROLES.has(l.role)&&SHA.test(l.sha256)&&sizes.get(l.sha256)===l.bytes&&safeId(l.locator)&&l.independentByteRead===true&&l.fullDecode===true&&typeof l.verifiedAt==='string'&&Number.isFinite(Date.parse(l.verifiedAt)),'Invalid, stale or foreign location receipt');
  const item={provider:l.provider,role:l.role,locator:l.locator,bytes:l.bytes,sha256:l.sha256,lastVerified:l.verifiedAt};
  const rows=byDigest.get(l.sha256)??new Map();const key=locationKey(item);
  assert(!rows.has(key),'Duplicate receipt location');rows.set(key,item);byDigest.set(l.sha256,rows);
 }
 for(const a of logical.values())a.locations=[...(byDigest.get(a.sha256)?.values()??[])].sort((x,y)=>locationKey(x).localeCompare(locationKey(y)));
 const clean=[...logical.values()].sort((a,b)=>JSON.stringify([a.id,a.version]).localeCompare(JSON.stringify([b.id,b.version])));
 const manifest={schema:'plotpickle.location-manifest.v1',pin:{...pin},assets:clean};
 return {...manifest,fingerprint:await hex(manifest)};
}

// Read-only exact summary. Verified original and approved/placed are independent.
export function storageSummary(manifest){
 const rows=manifest.assets;
 const bucket=predicate=>{const selected=rows.filter(predicate),bytes=new Map(selected.map(a=>[a.sha256,a.bytes]));return {assets:selected.length,uniqueBytes:sum([...bytes.values()])}};
 return {originals:bucket(a=>a.locations.some(l=>l.role==='original'||l.role==='working-copy')),registered:bucket(a=>a.registered),locked:bucket(a=>a.creatorLocked),placed:bucket(a=>a.timelinePlaced),archived:bucket(a=>a.locations.some(l=>l.role==='archive')),locations:Object.fromEntries([...PROVIDERS].map(provider=>[provider,bucket(a=>a.locations.some(l=>l.provider===provider))]))};
}

// Destination availability is supplied only from current supported connector read.
// Unknown is not zero and never represents unlimited space.
export function planCapacity({manifest,destination,selected,capacity,workingBytes=0,scratchBytes=0,exportBytes=0}){
 assert(PROVIDERS.has(destination)&&Array.isArray(selected)&&selected.length>0&&[workingBytes,scratchBytes,exportBytes].every(isBytes),'Invalid capacity request');
 const map=new Map(manifest.assets.map(a=>[JSON.stringify([a.id,a.version]),a]));
 const found=new Map(), chosen=new Set();
 for(const x of selected){const key=JSON.stringify([x.id,x.version]);const a=map.get(key);assert(a&&!chosen.has(key),'Unknown or duplicate selected asset');chosen.add(key);found.set(a.sha256,a)}
 const missing=[],reused=[];
 for(const a of found.values()){
  const same=manifest.assets.some(v=>v.sha256===a.sha256&&v.locations.some(l=>l.provider===destination&&['original','working-copy','archive'].includes(l.role)));
  (same?reused:missing).push({sha256:a.sha256,bytes:a.bytes});
 }
 const newBytes=sum(missing.map(a=>a.bytes)),reuseBytes=sum(reused.map(a=>a.bytes));
 const plannedPeakBytes=sum([newBytes,workingBytes,scratchBytes,exportBytes]);
 const known=capacity?.provider===destination&&capacity.currentSupportedRead===true&&isBytes(capacity.availableBytes);
 const availableBytes=known?capacity.availableBytes:null;
 const status=capacity?.provider===destination&&capacity.availability==='offline'?'offline':known?(plannedPeakBytes>availableBytes?'insufficient':'fits-estimate'):'unknown';
 return {destination,status,availableBytes,newBytes,reuseBytes,workingBytes,scratchBytes,exportBytes,plannedPeakBytes,shortfallBytes:known?Math.max(0,plannedPeakBytes-availableBytes):null,missing,reused,autoWrite:false,autoDelete:false};
}

// Conservative bounded segment plan, with exact integer audio sample boundaries.
export function adaptiveSegmentPlan({totalFrames,fps=24,sampleRate=48000,estimatedBitsPerSecond,maxSegmentBytes=12*1024*1024,safetyBytes=65536,maxFrames=1800}){
 assert(fps===24&&Number.isInteger(totalFrames)&&totalFrames>=1&&totalFrames<=172800&&Number.isInteger(sampleRate)&&sampleRate>0&&sampleRate%fps===0&&Number.isSafeInteger(estimatedBitsPerSecond)&&estimatedBitsPerSecond>0&&isBytes(maxSegmentBytes)&&isBytes(safetyBytes)&&maxSegmentBytes>safetyBytes&&Number.isInteger(maxFrames)&&maxFrames>=1,'Invalid bounded media estimate');
 const samples=sampleRate/fps,frameBudget=Math.min(maxFrames,Math.floor((maxSegmentBytes-safetyBytes)*8*fps/estimatedBitsPerSecond));
 assert(frameBudget>=1,'One frame exceeds segment estimate; choose reviewed settings');
 const segments=[];
 for(let start=0;start<totalFrames;start+=frameBudget){
  const end=Math.min(start+frameBudget,totalFrames);
  segments.push({index:segments.length+1,startFrame:start,endFrameExclusive:end,frames:end-start,startSample:start*samples,endSampleExclusive:end*samples,status:'estimate-not-rendered'});
 }
 return {frameBudget,segments,estimated:true,actualByteCheckRequired:true};
}

// Transfer state machine: durable storage must compare-and-swap this exact journal
// against the previous journal revision. Destination proof must be retrievable
// from an authenticated adapter. No location evidence is created by this function.
export async function startTransferJournal({ownerScope,manifest,plan,jobId,confirmed}){
 assert(confirmed===true&&safeId(ownerScope)&&safeId(jobId)&&SHA.test(manifest.fingerprint)&&validPin(manifest.pin)&&PROVIDERS.has(plan.destination)&&['fits-estimate','unknown'].includes(plan.status)&&Array.isArray(plan.missing),'Explicit bounded transfer approval and eligible destination required');
 const expected=new Map(manifest.assets.map(x=>[x.sha256,x.bytes]));
 const pending=plan.missing.map(a=>{assert(expected.get(a.sha256)===a.bytes,'Transfer references unpinned bytes');return {...a,stagedBytes:0,receipt:null}});
 assert(new Set(pending.map(a=>a.sha256)).size===pending.length,'Duplicate transfer original');
 const job={schema:'plotpickle.transfer-journal.v1',ownerScope,pin:manifest.pin,manifestFingerprint:manifest.fingerprint,jobId,destination:plan.destination,revision:0,status:'staged-not-committed',pending};
 return {...job,idempotencyKey:await hex([ownerScope,manifest.pin,manifest.fingerprint,plan.destination,pending.map(x=>[x.sha256,x.bytes])])};
}
export function advanceTransferJournal(journal,{ownerScope,pin,manifestFingerprint,expectedRevision,sha256,offset,verifiedChunkBytes,receipt,pauseReason}){
 assert(journal.ownerScope===ownerScope&&samePin(journal.pin,pin)&&manifestFingerprint===journal.manifestFingerprint&&expectedRevision===journal.revision,'Stale or cross-account transfer journal');
 assert(journal.status!=='complete-verified','Transfer already completed');
 if(pauseReason){assert(['quota','offline','canceled','unavailable'].includes(pauseReason),'Unknown pause reason');return {...journal,revision:journal.revision+1,status:'paused-'+pauseReason}}
 const pending=journal.pending.map(x=>({...x})),a=pending.find(x=>x.sha256===sha256);
 assert(a&&!a.receipt&&offset===a.stagedBytes&&Number.isSafeInteger(verifiedChunkBytes)&&(verifiedChunkBytes>0||verifiedChunkBytes===0&&!!receipt&&a.stagedBytes===a.bytes)&&verifiedChunkBytes<=262144&&offset+verifiedChunkBytes<=a.bytes,'Noncontiguous, duplicate, oversized or unpinned chunk');
 a.stagedBytes+=verifiedChunkBytes;
 if(receipt){
  assert(a.stagedBytes===a.bytes&&receipt.ownerScope===ownerScope&&samePin(receipt.pin,pin)&&receipt.provider===journal.destination&&receipt.sha256===a.sha256&&receipt.bytes===a.bytes&&receipt.independentByteRead===true&&receipt.fullDecode===true&&safeId(receipt.locator),'Final byte receipt not verified');
  a.receipt={sha256:a.sha256,bytes:a.bytes,locator:receipt.locator,provider:receipt.provider};
 }
 return {...journal,pending,revision:journal.revision+1,status:pending.every(x=>x.receipt)?'ready-for-atomic-commit':'staged-not-committed'};
}
// Exact current checkpoint metadata; a manifest is not a backup of actual bytes.
export async function prepareCheckpoint({manifest,pin,timeline,confirmed}){
 assert(confirmed===true&&samePin(manifest.pin,pin)&&timeline?.fps===24&&timeline.revision===pin.timelineRevision&&isBytes(timeline.totalFrames)&&timeline.totalFrames<=172800&&timeline.tracks&&['video','dialogue','action','foley','ambience','music'].every(k=>Array.isArray(timeline.tracks[k])),'Exact checkpoint source and timeline required');
 const tracks=Object.fromEntries(['video','dialogue','action','foley','ambience','music'].map(k=>[k,timeline.tracks[k].map(c=>{
  assert(safeId(c.id)&&isBytes(c.startFrame)&&Number.isSafeInteger(c.durationFrames)&&c.durationFrames>0&&c.startFrame+c.durationFrames<=timeline.totalFrames&&isBytes(c.sourceInFrame??0),'Invalid checkpoint placement');
  return {id:c.id,sha256:c.sha256??null,audioAssetId:c.audioAssetId??null,startFrame:c.startFrame,durationFrames:c.durationFrames,sourceInFrame:c.sourceInFrame??0,gainDb:c.gainDb??0,muted:c.muted===true};
 })]));
 const record={schema:'plotpickle.portable-checkpoint.v1',pin:{...pin},manifestFingerprint:manifest.fingerprint,timeline:{fps:24,totalFrames:timeline.totalFrames,revision:timeline.revision,tracks},status:'metadata-only-not-archived'};
 return {...record,fingerprint:await hex(record)};
}

// Adapter to the existing authenticated native workspace projection. This is a
// partial, read-only inventory of exactly the shot/audio records it exposes.
// Do not turn a PPF reference, external location badge or asset count into bytes.
export function summarizeNativeWorkspace(workspace){
 const p=workspace?.source,t=workspace?.timeline;
 assert(p&&t&&safeId(p.projectId)&&SHA.test(p.ppfSha256)&&isBytes(p.sourceRevision)&&isBytes(p.studioRevision)&&isBytes(t.revision)&&isBytes(t.totalFrames)&&t.fps===24&&Array.isArray(workspace.shots)&&Array.isArray(workspace.audio),'Verified native workspace projection required');
 const pictures=workspace.shots.map(x=>{
  assert(Number.isSafeInteger(x.engineShot)&&SHA.test(x.sha256)&&isBytes(x.bytes),'Invalid projected picture');
  return {id:'picture:'+x.engineShot,kind:'picture',sha256:x.sha256,bytes:x.bytes,verified:x.storageVerified===true&&x.bytes>0,registered:true,locked:x.verifiedHumanApproval===true};
 });
 const audio=workspace.audio.map(x=>{
  assert(safeId(x.id)&&SHA.test(x.sha256)&&isBytes(x.bytes)&&x.bytes>0,'Invalid projected audio');
  return {id:'audio:'+x.id,kind:'audio',sha256:x.sha256,bytes:x.bytes,verified:true,registered:true,locked:null};
 });
 const clips=Object.entries(workspace.clips??{}).flatMap(([lane,list])=>{assert(Array.isArray(list),'Invalid projected clip lane');return list.map(x=>({...x,lane}))});
 const rows=[...pictures,...audio],seen=new Map();
 for(const r of rows){if(r.verified){assert(!seen.has(r.sha256)||seen.get(r.sha256)===r.bytes,'Projected same checksum has conflicting lengths');seen.set(r.sha256,r.bytes)}}
 for(const r of rows){r.placed=r.kind==='picture'?clips.some(c=>c.lane==='video'&&c.sha256===r.sha256&&c.engineShot===Number(r.id.slice(8))):clips.some(c=>c.audioAssetId===r.id.slice(6)&&c.sha256===r.sha256)}
 const stat=predicate=>{const a=rows.filter(predicate),known=new Map(a.filter(x=>x.verified).map(x=>[x.sha256,x.bytes]));return {records:a.length,verifiedUniqueBytes:sum([...known.values()]),unknownByteRecords:a.filter(x=>!x.verified).length}};
 return {schema:'plotpickle.native-storage-readback.v1',pin:{projectId:p.projectId,ppfSha256:p.ppfSha256,sourceRevision:p.sourceRevision,studioRevision:p.studioRevision,timelineRevision:t.revision},totalFrames:t.totalFrames,inventoryScope:'verified projected pictures and audio only; motion, unused candidates, references, other locations and render scratch excluded',registered:stat(r=>r.registered),verified:stat(r=>r.verified),creatorLocked:stat(r=>r.locked===true),timelinePlaced:stat(r=>r.placed),reportedMotionRecords:workspace.counts?.registeredMotion??null,reportedReferenceRecords:workspace.counts?.approvedReferences??null,currentRender:t.attachedRender??null,capacity:{'chatgpt-space':null,'plotpickle-studio':null,'my-computer':null,'render-scratch':null},capacityStatus:'unknown: no current supported quota read',archiveStatus:'not-verified',noWrites:true};
}
