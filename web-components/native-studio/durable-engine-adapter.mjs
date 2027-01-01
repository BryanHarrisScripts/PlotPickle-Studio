import {proofDigest} from './batch-proof-job.mjs';
import {decodeFirstPng,verifyWorkingCopyRecord,prepareExactBatchRegistration} from './first-image-draft.mjs';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=(v,m)=>{if(!v)throw Error(m)},hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),dec=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const metadata=o=>{fail(o?.etag&&o?.version&&Number.isSafeInteger(o.size)&&o.size>0,'Authoritative storage object version unavailable');return {etag:o.etag,version:o.version,size:o.size};};
export function createDurableEngineAdapter(io){
 const envFor=bucket=>({BUCKET:bucket,PLOTPICKLE_SEPARATE_CAPACITY:true,PLOTPICKLE_SEPARATE_BATCH:true});
 async function stamp(req,bucket){const {state,etag}=await io.readState(req,envFor(bucket));fail(etag&&state.project?.sourceOnly===true,'Exact separate source required');return {engineRevision:state.revision,timelineRevision:state.timeline.revision,stateSha256:await proofDigest(state),stateEtag:etag};}
 const key=(req,i)=>i.kind==='png'?io.mediaKey(req,i.sha256):i.kind==='motion'?io.localMotionKey(req,i.sha256):io.audioKey(req,i.sha256);
 function inventory(s){
  const doc=JSON.parse(s.sourceDocument),items=[];
  for(const x of s.shots){fail(x.origin==='studio-working-copy'&&x.mime==='image/png'&&hex(x.sha256)&&x.mediaVerified,'Durable batch verifies exact PNG prior shots only');const rec=verifyWorkingCopyRecord(s,x,doc);if(s.reviews?.['image:'+x.shot]?.locked)fail(io.exactWorkingCopyApproval(s,x),'Prior picture lock differs');items.push({id:'png:'+x.shot,kind:'png',sha256:x.sha256,bytes:x.bytes,width:x.width,height:x.height,shot:x.shot});}
  for(const c of s.timeline.tracks.video)if(c.localMotion){const m=c.localMotion;fail(io.localPictureKind(s,c,envFor(null))&&hex(m.candidateId),'Exact prior motion lock differs');items.push({id:'motion:'+c.sourceShot.shot,kind:'motion',sha256:c.sha256,bytes:m.bytes,width:m.width,height:m.height,frames:m.frames,candidateId:m.candidateId,shot:c.sourceShot.shot,stillSha256:m.stillSha256,startFrame:c.startFrame});}
  for(const a of s.audioAssets??[]){fail(a.mime==='audio/wav'&&a.codec==='pcm'&&a.decodeEvidence?.fullDecode===true&&a.decodeEvidence.mediaSha256===a.sha256&&a.decodeEvidence.samples===a.samples&&a.decodeEvidence.channels===a.channels&&a.decodeEvidence.sampleRate===a.sampleRate,'Exact prior PCM decode evidence required');if(s.reviews?.['audio:'+a.id]?.locked)fail(io.audioLocked(s,a),'Prior PCM lock differs');items.push({id:'pcm:'+a.id,kind:'pcm',sha256:a.sha256,bytes:a.bytes,samples:a.samples,sampleRate:a.sampleRate,channels:a.channels});}
  return items;
 }
 async function prepare(req,bucket,phase,engineRef,sceneArgs,at,ids){
  const env=envFor(bucket),base=await io.readState(req,env);fail(base.etag&&base.state.project?.sourceOnly===true,'Exact source state unavailable');
  if(phase==='readback'){const pin=await stamp(req,bucket);return {phase,pin,target:{engineRevision:pin.engineRevision,timelineRevision:pin.timelineRevision,stateSha256:pin.stateSha256},items:inventory(base.state)};}
  let next;if(phase==='register'){const r=await prepareExactBatchRegistration(req,env,engineRef,io,at,ids);fail(r.stateEtag===base.etag&&eq(r.base,base.state),'Exact register base differs');next=r.next;}
  else if(phase==='place'){const r=await io.cloudScenePass(req,env,sceneArgs,true,{base,at,ids:[]});next=r.next;fail(r.preview.fingerprint===sceneArgs.fingerprint,'Exact placement plan differs');}
  else throw Error('Unknown durable batch phase');
  fail(next.revision===base.state.revision+1&&next.timeline.revision===base.state.timeline.revision+(phase==='place'?1:0)&&eq(next.sourceDocument,base.state.sourceDocument)&&eq(next.project,base.state.project)&&eq(next.audioAssets,base.state.audioAssets)&&eq(next.history,base.state.history),'Exact deterministic target changed unrelated source');
  if(phase==='register')fail(eq(next.timeline,base.state.timeline)&&eq(next.reviews,base.state.reviews)&&eq(next.sourceClips,base.state.sourceClips),'Registration changed timeline or approval');
  else fail(eq(next.firstImageDrafts,base.state.firstImageDrafts)&&eq(next.sourceClips.slice(0,base.state.sourceClips.length),base.state.sourceClips)&&Object.keys(base.state.reviews).every(k=>eq(next.reviews[k],base.state.reviews[k])),'Placement changed prior originals or approvals');
  const pin={engineRevision:base.state.revision,timelineRevision:base.state.timeline.revision,stateSha256:await proofDigest(base.state),stateEtag:base.etag},normalized=io.approvalStateView(next),target={engineRevision:normalized.revision,timelineRevision:normalized.timeline.revision,stateSha256:await proofDigest(normalized)};
  return {phase,pin,target,next,items:inventory(normalized)};
 }
 async function versions(req,bucket,items){
  if(items.length===1&&typeof bucket.head==='function')return [metadata(await bucket.head(key(req,items[0])))];const wanted=items.map(i=>key(req,i)),unique=new Map();
  for(const kind of new Set(items.map(i=>i.kind))){const item=items.find(i=>i.kind===kind),prefix=key(req,item).slice(0,-69);let cursor=null;
   for(let page=0;page<8;page++){const o=await bucket.list({prefix,limit:1000,...(cursor?{cursor}:{})});for(const v of o.objects)if(wanted.includes(v.key))unique.set(v.key,metadata(v));if(!o.truncated)break;fail(o.cursor,'Incomplete version listing');cursor=o.cursor;}}
  fail(wanted.every(k=>unique.has(k)),'Authoritative original version unavailable');
  return wanted.map(k=>unique.get(k));
 }
 async function verify(req,bucket,i,want,outerBucket,prefix,source){
  const o=await bucket.get(key(req,i));fail(eq(metadata(o),want),'Exact original storage version differs');const x=await o.json(),part=i.kind==='png'?x.dataUrl?.startsWith('data:image/png;base64,')?x.dataUrl.slice(22):null:x.base64;fail(x.sha256===i.sha256&&typeof part==='string','Exact stored original identity differs');const bytes=dec(part);fail(bytes.length===i.bytes&&await io.hashBytes(bytes)===i.sha256,'Exact original bytes or SHA differs');
  let mode;
  if(i.kind==='png'){const d=await decodeFirstPng(bytes);fail(d.fullDecodeVerified&&d.width===i.width&&d.height===i.height,'Exact PNG dimensions changed');mode='fresh-png-full-decode';}
  else if(i.kind==='motion'){const d=io.inspectOriginalMp4(bytes);fail(d.frames===i.frames&&d.fps===24&&d.width===i.width&&d.height===i.height,'Exact motion container differs');
   const base=prefix+'motion-candidate/v1/'+i.candidateId+'/',c=await outerBucket.get(base+'candidate.json'),a=await outerBucket.get(base+'approval.json');const candidate=c&&await c.json(),approval=a&&await a.json(),identity=candidate?.identity,e=candidate?.decodeEvidence;fail(candidate?.schema==='plotpickle.local-motion-candidate.v1'&&identity&&await proofDigest(identity)===i.candidateId&&eq(identity.source,source)&&identity.shot===i.shot&&identity.sha256===i.sha256&&identity.stillSha256===i.stillSha256&&identity.totalBytes===i.bytes&&identity.durationFrames===i.frames&&identity.startFrame===i.startFrame&&e?.fullDecode===true&&e.decoder==='ffmpeg'&&e.mediaSha256===i.sha256&&e.frames===i.frames&&e.fps===24&&e.width===i.width&&e.height===i.height&&e.codec==='h264'&&e.silent===true&&hex(e.firstFrameSha256)&&hex(e.lastFrameSha256)&&approval?.schema==='plotpickle.local-motion-approval.v1'&&approval.candidateId===i.candidateId&&approval.creatorApproved===true&&eq(approval.identity,identity)&&eq(approval.decodeEvidence,e),'Prior exact motion full-decode and approval evidence missing or changed');mode='fresh-motion-sha-container-prior-full-decode-evidence';}
  else{const d=io.inspectAudio(bytes,'audio/wav');fail(x.mime==='audio/wav'&&d.codec==='pcm'&&d.sampleRate===i.sampleRate&&d.channels===i.channels&&d.containerSamples===i.samples,'Exact PCM format differs');
   const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let bits=0,align=0,scalar=0;const ascii=(p,n)=>String.fromCharCode(...bytes.subarray(p,p+n));let data=null;for(let p=12;p<bytes.length;){const n=v.getUint32(p+4,true);if(ascii(p,4)==='fmt '){bits=v.getUint16(p+22,true);align=v.getUint16(p+20,true);}if(ascii(p,4)==='data')data={p:p+8,n};p+=8+n+n%2;}fail(data&&[16,24,32].includes(bits)&&align===i.channels*bits/8,'Exact PCM scalar format differs');let sampleChecksum=0;for(let p=data.p;p<data.p+data.n;p+=bits/8){const x=bits===16?v.getInt16(p,true):bits===32?v.getInt32(p,true):((bytes[p]|bytes[p+1]<<8|bytes[p+2]<<16)<<8)>>8;sampleChecksum=(sampleChecksum+x)|0;scalar++;}fail(scalar===i.samples*i.channels,'PCM sample count differs');mode='fresh-pcm-all-scalar-samples';}
  return {version:want,sha256:i.sha256,bytes:i.bytes,mediaVerified:true,verificationMode:mode,hostFullMotionDecode:i.kind==='motion'?false:undefined};
 }
 async function commit(req,bucket,plan,ticket){
  const env=envFor(bucket);fail(ticket?.requiresAtomicCAS===true&&eq(plan.pin,ticket.scope)&&eq(plan.target,ticket.target)&&eq(inventory(io.approvalStateView(plan.next)),plan.items),'Exact private atomic target differs');
  return io.withStudioWrite(req,env,async()=>{
   fail(eq(await stamp(req,bucket),plan.pin),'Exact state and both CAS pins changed');
   fail(eq(await versions(req,bucket,plan.items),ticket.versions),'Original version changed before atomic write');
   fail(await proofDigest(io.approvalStateView(plan.next))===plan.target.stateSha256,'Exact deterministic target digest differs');
   const wrote=await bucket.put(io.keyFor(req),JSON.stringify(plan.next),{onlyIf:{etagMatches:plan.pin.stateEtag},httpMetadata:{contentType:'application/json'}});fail(wrote,'Exact state CAS denied; reopen');
   const back=await io.readState(req,env);fail(back.state.revision===plan.target.engineRevision&&back.state.timeline.revision===plan.target.timelineRevision&&await proofDigest(back.state)===plan.target.stateSha256,'Independent target state readback differs');
   if(plan.phase==='register')await io.catalogSnapshot(req,env,back.state);
   return {targetStateVerified:true,engineRevision:back.state.revision,timelineRevision:back.state.timeline.revision,mediaReadbackPending:true};
  },plan.phase==='register'?'studio_commit_image_batch':'studio_commit_cloud_scene_pass');
 }
 async function registrationCatalogMatches(req,bucket,target){const env=envFor(bucket),{state}=await io.readState(req,env),saved=await io.catalogSaved(req,env,await io.catalogId(state));return !!saved&&await proofDigest(saved)===target.stateSha256;}
 return {stamp,prepare,versions,verify,commit,registrationCatalogMatches};
}
