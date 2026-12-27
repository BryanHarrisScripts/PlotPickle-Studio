// Durable private Scene Pass. Authorizing, proving originals, committing and reconciling
// are deliberately separate operations. No cache or approval from the client is accepted.
import {createMediaVerifier,digest,ensure,equal,isHash,versionOf} from './scene-media.mjs';
const fields=['projectId','ppfSha256','sourceRevision','expectedRevision','expectedTimelineRevision'];
const planFields=[...fields,'block','clips','audio'],refFields=[...fields,'planId'];
const select=(value,names)=>Object.fromEntries(names.map(k=>[k,value[k]]));
const exact=(value,names)=>ensure(value&&typeof value==='object'&&!Array.isArray(value)&&
 equal(Object.keys(value).sort(),[...names].sort()),'Only the exact Scene Pass fields are accepted');
const clone=x=>JSON.parse(JSON.stringify(x));
const schema='plotpickle.scene-save.v1',operation='studio_finish_scene_save',legacy='studio_commit_cloud_scene_pass';
const immutable={etagDoesNotMatch:'*'},httpMetadata={contentType:'application/json'};
const source=s=>({projectId:s.project?.id,ppfSha256:s.project?.ppfSha256,sourceRevision:s.project?.sourceRevision});
const scope=s=>({...source(s),expectedRevision:s.revision,expectedTimelineRevision:s.timeline.revision});
const assertSource=(s,ref)=>{
 ensure(equal(source(s),select(ref,fields.slice(0,3)))&&isHash(ref.ppfSha256)&&s.project?.sourceOnly===true,'Scene Pass source changed');
 ensure(s.systemRecords?.deletionStatus!=='pending','Deletion in progress. Recovery unavailable.');
};
const validPayload=p=>{
 ensure(Array.isArray(p.clips)&&Array.isArray(p.audio)&&p.clips.length>=1&&p.clips.length<=113&&p.audio.length<=113,'Invalid selected Scene Pass');
 for(const row of p.clips)exact(row,['engineShot','sha256','durationFrames']);
 for(const row of p.audio)exact(row,['audioAssetId','sha256','lane','startFrame','durationFrames','sourceInFrame','gainDb']);
};
const approvedSource=(a,b)=>fields.slice(0,3).every(k=>a[k]===b[k]);
const sourceStamp=async s=>digest({source:source(s),timeline:s.timeline,sourceClips:s.sourceClips,
 reviews:s.reviews,audioAssets:s.audioAssets,shots:s.shots,firstImageDrafts:s.firstImageDrafts});
const instructions={
 studio_plan_scene_save:['Review exact Scene Pass',planFields,true,'Read the selected shots, placement and existing cut. Original verification is pending until after approval. No edits.'],
 studio_authorize_scene_save:['Approve this Scene Pass once',[...planFields,'planId','confirmed'],false,'Only on explicit creator confirmation of the displayed exact scope. Record the approval privately. Does not change the story.'],
 studio_scene_save_status:['Check Scene Pass',refFields,true,'Independently reopen the approved operation, write fence and exact saved result. Does not retry a write.'],
 studio_find_scene_save:['Find interrupted Scene Pass',fields,true,'Reopen an approved plan for this exact current cut. No story change.'],
 studio_advance_scene_save:['Check next originals',refFields,false,'Verify a bounded batch against its pinned storage versions. Resume only an approved Scene Pass. No story change.'],
 studio_finish_scene_save:['Finish approved Scene Pass',refFields,false,'Apply only the recorded exact creator-approved plan after every original passes. Reread on interruption.'],
 studio_review_scene_recovery:['Review interrupted save',refFields,true,'Inspect only an aged, recognized Scene Pass write after exact state reconciliation. Never infer success from elapsed time.'],
 studio_recover_scene_save:['Reconcile interrupted save',[...refFields,'repairId','confirmed'],false,'Only after explicit review of the exact reconciliation. Replace a matching stale fence conditionally. Never retry an unknown write.'],
 studio_verified_scene_media:['Check placed originals',fields,true,'Verify current private placement addresses, creator approvals and exact object versions against server evidence.']
};
export function createSceneSave(io){
 const media=createMediaVerifier(io),props={...io.properties,planId:{type:'string',pattern:'^[a-f0-9]{64}$'},
  repairId:{type:'string',pattern:'^[a-f0-9]{64}$'},confirmed:{type:'boolean',const:true}};
 const tools=Object.entries(instructions).map(([name,[title,required,readOnlyHint,description]])=>({
  name,title,description,inputSchema:{type:'object',properties:select(props,required),required,additionalProperties:false},
  annotations:{readOnlyHint,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}
 }));
 async function context(req,env,ref){
  const uid=req.headers.get('oai-authenticated-user-id');
  ensure(uid&&env?.BUCKET,'Sign in to your private Studio');
  const account=await digest([schema,uid]),pin=select(ref,fields);
  ensure(typeof pin.projectId==='string'&&pin.projectId&&isHash(pin.ppfSha256)&&fields.slice(2).every(
   k=>Number.isSafeInteger(pin[k])&&pin[k]>=0),'Exact Studio, source and timeline revisions required');
  const key=await digest([account,pin]);
  return {req,env,account,pin,b:env.BUCKET,dir:'studio-controls/v1/'+encodeURIComponent(uid)+'/scene-save/v1/'+key+'/'};
 }
 async function read(c,file){
  const raw=await c.b.get(c.dir+file+'.json');
  if(!raw)return null;
  const {data,seal}=await raw.json();
  ensure(raw.etag&&data?.schema===schema&&data.account===c.account&&equal(data.pin,c.pin)&&
   seal===await digest([c.dir,file,data]),'Damaged or foreign Scene Pass record');
  return {data,etag:raw.etag};
 }
 async function write(c,file,fields,etag){
  const data=clone({schema,account:c.account,pin:c.pin,...fields}),seal=await digest([c.dir,file,data]);
  const put=await c.b.put(c.dir+file+'.json',JSON.stringify({data,seal}),
    {httpMetadata,onlyIf:etag?{etagMatches:etag}:immutable});
  const saved=await read(c,file);
  ensure(saved&&(put?equal(saved.data,data):saved.data.planId===data.planId),'Scene Pass changed. Reopen the exact approval.');
  return saved;
 }
 const identity=async(c,baseHash,etag,fingerprint)=>digest([schema,c.account,c.pin,operation,baseHash,etag,fingerprint]);
 async function journal(c,id){
  const plan=(await read(c,'approved'))?.data;
  if(!plan&&id==null)return null;
  ensure(plan&&isHash(id??plan.planId)&&plan.planId===(id??plan.planId)&&plan.operation===operation&&
   plan.stage==='approved'&&plan.confirmed===true&&plan.fingerprint===await digest(plan.payload)&&
   equal(select(plan.payload,fields),c.pin)&&plan.planId===await identity(c,plan.before,plan.etag,plan.fingerprint),
   'No matching private approval. Reopen the current Scene Pass.');
  return plan;
 }
 async function compose(c,base,payload,at,ids){
  assertSource(base.state,c.pin);
  ensure(base.etag&&equal(scope(base.state),c.pin),'Stale Studio or timeline revision. Review the current cut.');
  await media.checkSource(base.state);
  const {next,preview,plan}=await io.compose(c.req,c.env,payload,{base,at,ids});
  const clean=clone(next),inv=await media.inventory(clean);
  ensure(equal(clean.sourceDocument,base.state.sourceDocument)&&equal(clean.project,base.state.project)&&
   equal(clean.history,base.state.history)&&preview.fingerprint===await digest(plan),'Original source or approved plan changed');
  return {next:clean,inv,preview,plan};
 }
 async function build(c,base,plan){
  const result=await compose(c,base,plan.payload,plan.at,plan.ids);
  const ref={...c.pin,planId:plan.planId};
  result.next.lastCloudScenePass.resume={...ref,inventory:await digest(result.inv)};
  return result;
 }
 async function prepare(c,args,approve){
  const base=await io.readState(c.req,c.env),payload=select(args,planFields);
  validPayload(payload);
  if(approve){
   ensure(args.confirmed===true&&isHash(args.planId),'Explicit creator confirmation required');
   const existing=await journal(c);
   if(existing){
    ensure(existing.planId===args.planId&&equal(await io.normalize(payload),existing.payload)&&
     await digest(await io.normalize(payload))===existing.fingerprint,'A different plan is approved. Reopen that exact scope.');
    return status(c,existing);
   }
  }
  const at=new Date().toISOString(),ids=Array.from({length:payload.audio?.length<=113?payload.audio.length:0},()=>crypto.randomUUID());
  const {plan:canonical,inv,preview,next}=await compose(c,base,payload,at,ids);
  const before=await digest(base.state),planId=await identity(c,before,base.etag,preview.fingerprint),ref={...c.pin,planId};
  if(!approve)return {...preview,planId,ref,originalsVerificationPending:true,physicalOriginals:inv.items.length,
   scopeReviewedOnly:true,storyChanged:false};
  ensure(planId===args.planId,'Plan or current cut changed. Review the exact scope again.');
  next.lastCloudScenePass.resume={...ref,inventory:await digest(inv)};
  const prior=base.state.lastCloudScenePass?.resume;
  const entry={operation,planId,stage:'approved',confirmed:true,payload:canonical,fingerprint:preview.fingerprint,before,etag:base.etag,
    at,ids,inventory:inv,target:await digest(next),targetPin:scope(next),targetStamp:await sourceStamp(next),targetFrames:next.timeline.totalFrames,
    ...(prior&&approvedSource(prior,c.pin)?{prior:select(prior,refFields)}:{})};
  // No project, timeline, source, reviews or lock changes have happened here.
  await write(c,'approved',entry);
  return status(c,await journal(c,planId));
 }
 async function observe(c,j){
  const base=await io.readState(c.req,c.env),s=base.state;
  assertSource(s,c.pin);
  const hash=await digest(s);
  if(hash===j.before&&base.etag===j.etag&&equal(scope(s),c.pin))return {base,applied:false};
  ensure(hash===j.target&&equal(scope(s),j.targetPin)&&s.lastCloudScenePass?.resume?.planId===j.planId&&
   s.lastCloudScenePass.fingerprint===j.fingerprint&&s.timeline.totalFrames===j.targetFrames,
   'Source, revision, approval or cut changed. Stop and reopen Studio.');
  return {base,applied:true};
 }
 async function receipt(c,j){
  const r=(await read(c,'receipt'))?.data;
  if(r)ensure(r.planId===j.planId&&r.target===j.target&&r.verified===true&&r.fingerprint===j.fingerprint&&
   r.mediaDigest===await digest(r.proofs)&&r.inventoryDigest===await digest(j.inventory)&&r.stage==='committed'&&
   equal(r.result?.resume,{...c.pin,planId:j.planId,inventory:r.inventoryDigest}),'Scene Pass receipt changed');
  return r;
 }
 const matches=(proof,item,version)=>proof?.decoder&&equal(proof.item,item)&&equal(proof.version,version);
 async function progress(c,j){
  const {items}=j.inventory;
  const [record,versions]=await Promise.all([read(c,'proofs'),media.metadata(c.req,c.env,items)]);
  let proofs=record?.data.proofs;
  if(record)ensure(record.data.planId===j.planId&&Array.isArray(proofs)&&proofs.length===items.length,'Unexpected Scene Pass proof scope');
  let reused=record?.data.reused??0;
  if(!record&&j.prior){
   const pc=await context(c.req,c.env,j.prior);
   const prior=await receipt(pc,await journal(pc,j.prior.planId));
   ensure(prior,'Reconcile prior save before continuing');
   const byKey=new Map(prior.proofs.map(p=>[p.item.kind+p.item.sha256,p]));
   proofs=items.map(i=>byKey.get(i.kind+i.sha256));
   reused=items.filter((item,i)=>matches(proofs[i],item,versions[i])).length;
  }
  const rows=items.map((item,i)=>matches(proofs?.[i],item,versions[i])?proofs[i]:null);
  const verified=rows.filter(Boolean).length;
  return {rows,versions,verified,reused,total:items.length,etag:record?.etag};
 }
 function result(c,j,p,stage,extra={}){
  return {stage,ref:{...c.pin,planId:j.planId},fingerprint:j.fingerprint,verified:p.verified,total:p.total,
   targetFrames:j.targetFrames,verifiedBytes:p.rows.reduce((n,x)=>n+(x?.item.bytes??0),0),reused:p.reused,
   picturePlacements:j.payload.clips.length,audioPlacements:j.payload.audio.length,nativePpfModified:false,...extra};
 }
 async function fence(c){
  const obj=await c.b.get(io.lockKey(c.req));
  if(!obj)return {status:'available'};
  const record=await obj.json(),age=Date.now()-Date.parse(record.at);
  return {record,version:versionOf(obj),status:age>=io.threshold?'interrupted-write':'busy'};
 }
 async function status(c,j){
  const {base,applied}=await observe(c,j),[p,r,lock]=await Promise.all([progress(c,j),receipt(c,j),fence(c)]);
  ensure(!r||applied,'Previously committed result no longer present. No automatic replay.');
  if(applied){
   ensure(p.verified===p.total&&(!r||r.mediaDigest===await digest(p.rows))&&
    equal(await media.inventory(base.state),j.inventory),'Committed originals or creator approvals changed.');
  }
  return result(c,j,p,applied?(r?'committed':'readback-required'):(p.verified===p.total?'ready':'verifying'),
   {fence:lock.status,source:scope(base.state),currentFrames:base.state.timeline.totalFrames,
    ...(r?{receipt:{...r.result,readbackVerified:true,alreadyCommitted:true},mediaDigest:r.mediaDigest}:{})});
 }
 async function advance(c,j){
  const seen=await observe(c,j);
  if(seen.applied)return status(c,j);
  ensure(!await receipt(c,j),'Saved result changed. Stop and reopen.');
  const p=await progress(c,j);
  let bytes=0,count=0;
  for(const [i,item] of j.inventory.items.entries()){
   if(p.rows[i])continue;
   // One large original at a time. A single larger valid WAV is still bounded by the import cap.
   if(count&&(count===8||bytes+item.bytes>6*1024*1024))break;
   p.rows[i]=await media.prove(c.req,c.env,item,p.versions[i]);bytes+=item.bytes;count++;p.verified++;
  }
  if(count||!p.etag){
   const stored=await write(c,'proofs',{stage:p.verified===p.total?'ready':'verifying',planId:j.planId,proofs:p.rows,reused:p.reused},p.etag);
   if(!equal(stored.data.proofs,p.rows))return status(c,j);
  }
  return result(c,j,p,p.verified===p.total?'ready':'verifying',{checkedThisStep:count,bytesThisStep:bytes,storyChanged:false});
 }
 async function reconcile(c,j){
  const [seen,p,r]=await Promise.all([observe(c,j),progress(c,j),receipt(c,j)]);
  ensure(p.etag&&p.verified===p.total,'Check remaining or changed originals before saving.');
  const mediaDigest=await digest(p.rows);
  ensure(!r||(seen.applied&&r.mediaDigest===mediaDigest),'Already saved result or original versions changed.');
  let target=seen.base.state;
  if(seen.applied)ensure(equal(await media.inventory(target),j.inventory),'Saved addresses changed');
  else{
   const {next,inv}=await build(c,seen.base,j);
   ensure(await digest(next)===j.target&&equal(inv,j.inventory),'Scene Pass target differs from approved result');
   target=next;
  }
  return {...seen,target,p,r,mediaDigest};
 }
 const binding=(c,j,mediaDigest)=>({schema,operation,account:c.account,pin:c.pin,planId:j.planId,
  before:j.before,etag:j.etag,target:j.target,fingerprint:j.fingerprint,mediaDigest});
 async function review(c,j){
  const lock=await fence(c),r=lock.record;
  ensure(lock.status==='interrupted-write'&&r?.id&&typeof r.id==='string'&&
   new Date(r.at).toISOString()===r.at,'Active or ambiguous writer. Wait for the six-hour safety window.');
  ensure([operation,legacy].includes(r.operation),'Unknown write or deletion cannot be recovered as a Scene Pass.');
  const check=await reconcile(c,j),isLegacy=r.operation===legacy;
  if(isLegacy){
   exact(r,['id','at','operation']);
   ensure(!check.applied&&!check.r&&/^[a-f0-9-]{36}$/i.test(r.id),'Older operation cannot be reconciled to this cut');
  }else{
   const {id,at,...actual}=r;
   ensure(equal(actual,binding(c,j,check.mediaDigest)),'Write belongs to another operation, account, source or revision.');
  }
  const disposition=isLegacy?'reconcile-only':check.applied?'confirm-readback':'resume-approved';
  const repairId=await digest([schema,'repair-v1',binding(c,j,check.mediaDigest),r,lock.version,disposition,check.base.etag]);
  return {lock,check,preview:{version:1,repairId,disposition,startedAt:r.at,
   operation:r.operation,source:scope(check.base.state),currentFrames:check.base.state.timeline.totalFrames,
   targetFrames:j.targetFrames,planId:j.planId,requiresConfirmation:true,originalOperationInferred:false}};
 }
 async function finalize(c,j,recovery){
  const preview=recovery?.preview;
  let first=recovery?.check??await reconcile(c,j);
  if(first.r&&!preview)return status(c,j);
  // A long media scan never holds the Studio write fence. Acquire only for the short CAS/readback.
  const key=io.lockKey(c.req),id=crypto.randomUUID(),at=new Date().toISOString();
  const record={id,at,...binding(c,j,first.mediaDigest)};
  const lock=await c.b.put(key,JSON.stringify(record),{httpMetadata,
    onlyIf:recovery?{etagMatches:recovery.lock.version.etag}:immutable});
  ensure(lock?.etag,'Studio write is active or changed. Check progress without retrying the write.');
  const held=async()=>{
   const o=await c.b.get(key);
   return o?.etag===lock.etag&&equal(await o.json(),record);
  };
  try{
   const seen=await observe(c,j);
   ensure(first.applied===seen.applied&&first.base.etag===seen.base.etag&&
    equal(await media.metadata(c.req,c.env,j.inventory.items),first.p.versions)&&await held(),'State or media changed during guarded save');
   if(preview?.disposition==='reconcile-only'){
    // No inference about a pre-journal writer. Record only the independently observed current state.
    await write(c,'reconciliation-'+preview.repairId,{planId:j.planId,stage:'reconciled',preview,observed:j.before});
    return result(c,j,first.p,'reconciled',{storyChanged:false,retryApprovedPlanSeparately:true});
   }
   if(!seen.applied){
    const put=await c.b.put(io.keyFor(c.req),JSON.stringify(first.target),{httpMetadata,onlyIf:{etagMatches:j.etag}});
    ensure(put,'Studio revision conflict. Check saved status.');
   }
   const after=await observe(c,j);
   ensure(after.applied&&equal(await media.inventory(after.base.state),j.inventory)&&
    equal(await media.metadata(c.req,c.env,j.inventory.items),first.p.versions)&&await held(),'Final source or original readback changed.');
   if(!first.r)await write(c,'receipt',{stage:'committed',planId:j.planId,verified:true,proofs:first.p.rows,
    fingerprint:j.fingerprint,mediaDigest:first.mediaDigest,inventoryDigest:await digest(j.inventory),target:j.target,
    result:after.base.state.lastCloudScenePass});
   const r=await receipt(c,j);
   ensure(r?.mediaDigest===first.mediaDigest,'Final receipt missing or mismatched.');
   return result(c,j,first.p,'committed',{source:scope(after.base.state),currentFrames:after.base.state.timeline.totalFrames,
    mediaDigest:r.mediaDigest,receipt:{...r.result,readbackVerified:true,alreadyCommitted:seen.applied}});
  }finally{
   // Same discipline as Studio: release only our own still-current, exact fence after return or a caught error.
   if(await held())await c.b.delete(key);
  }
 }
 async function trusted(req,env,state){
  const ref=state.lastCloudScenePass?.resume;
  if(!ref)return null;
  assertSource(state,ref);
  const c=await context(req,env,ref),j=await journal(c,ref.planId),r=await receipt(c,j);
  ensure(r&&equal(r.result,state.lastCloudScenePass)&&ref.inventory===r.inventoryDigest,
   'Finish Scene Pass readback before rendering.');
  if(state.revision===j.targetPin.expectedRevision)ensure(await sourceStamp(state)===j.targetStamp,'Exact saved cut changed');
  const inv=await media.inventory(state),versions=await media.metadata(req,env,inv.items);
  ensure(equal(inv,j.inventory)&&r.proofs.length===inv.items.length&&r.proofs.every((p,i)=>matches(p,inv.items[i],versions[i])),
   'Original version, source placement or approval changed. Recheck the current cut.');
  return {verifiedWorkingCopies:inv.used,originals:inv.items.length,links:inv.links,mediaDigest:r.mediaDigest};
 }
 async function call(name,args,req,env){
  const [,required]=instructions[name];exact(args,required);
  const c=await context(req,env,args);
  if(name==='studio_plan_scene_save'||name==='studio_authorize_scene_save')return prepare(c,args,name==='studio_authorize_scene_save');
  if(name==='studio_find_scene_save'||name==='studio_verified_scene_media'){
   const {state}=await io.readState(req,env);
   ensure(equal(scope(state),c.pin),'Current source or revision changed');
   if(name==='studio_verified_scene_media'){
    const last=state.lastCloudScenePass?.resume;
    let proof=null;
    if(last){
     const previous=await context(req,env,last),j=await journal(previous,last.planId);
     if(await receipt(previous,j))proof=await trusted(req,env,state);
     else{
      // Let the creator reach Check last save after a lost CAS reply. Rendering still
      // requires a finalized receipt. Nothing here writes a receipt or approves a clip.
      const {applied}=await reconcile(previous,j);
      ensure(applied,'No applied cut to reopen.');
      proof={verifiedWorkingCopies:j.inventory.used,readbackPending:true};
     }
    }
    const ids=new Set(proof?.verifiedWorkingCopies);
    await media.registrations(req,env,state,ids);
    return {...proof,verifiedWorkingCopies:[...ids]};
   }
   // A new approval at the current revision takes precedence over an older receipt.
   const j=await journal(c);
   if(j)return status(c,j);
   const ref=state.lastCloudScenePass?.resume;
   if(ref&&approvedSource(c.pin,ref)&&state.revision===ref.expectedRevision+1){
    const previous=await context(req,env,ref);return status(previous,await journal(previous,ref.planId));
   }
   return {stage:'none',source:c.pin};
  }
  ensure(isHash(args.planId),'Exact approved plan required');
  const j=await journal(c,args.planId);
  if(name==='studio_scene_save_status')return status(c,j);
  if(name==='studio_advance_scene_save')return advance(c,j);
  if(name==='studio_finish_scene_save')return finalize(c,j);
  if(name==='studio_review_scene_recovery')return (await review(c,j)).preview;
  ensure(name==='studio_recover_scene_save'&&args.confirmed===true&&isHash(args.repairId),'Explicit exact repair confirmation required');
  const recovery=await review(c,j);
  ensure(recovery.preview.repairId===args.repairId,'Recovery review changed. Review the current state.');
  await write(c,'repair-'+args.repairId,{planId:j.planId,stage:'repair-authorized',confirmed:true,preview:recovery.preview});
  return finalize(c,j,recovery);
 }
 return {tools,call,trusted,has:name=>Object.hasOwn(instructions,name)};
}
