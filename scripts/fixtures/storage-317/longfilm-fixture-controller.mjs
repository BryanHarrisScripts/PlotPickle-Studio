// Private synthetic 30-minute QA only. No real projects, user data, or live deployment.
// Every write uses the existing Studio engine and the exact confirmed fixture.
const SAME=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function require(ok,message){if(!ok)throw Error(message)}
const placed=s=>s.timeline?.tracks?.video?.length??0;
const locked=s=>Object.values(s.reviews??{}).filter(x=>x.locked===true).length;
const durations=i=>i<243?112:111;
const exactPin=(f,s)=>s.project?.id===f.pin.projectId&&s.project?.ppfSha256===f.pin.ppfSha256&&s.project?.sourceRevision===0&&s.sourceDocument===f.source;
const validate=(f,s)=>{
 require(exactPin(f,s),'Private fictional source changed.');
 require([0,113,226,339,388].includes(s.shots.length),'Unexpected registered count.');
 for(const [i,x] of s.shots.entries()){const a=f.assets[i];require(x.shot===a.engineShot&&x.sha256===a.row.sha256&&x.bytes===a.row.bytes&&SAME(x.passageIds,a.row.passageIds)&&x.address?.block===a.row.block&&x.address?.miniBlock===a.row.miniBlock&&x.address?.shot===a.row.shot,'Fictional original assignment changed.')}
 const n=placed(s);require([0,1,114,227,340,387].includes(n),'Unexpected picture extent.');
 require(s.timeline?.totalFrames===Math.max(1,Array.from({length:n},(_,i)=>durations(i)).reduce((a,b)=>a+b,0)),'Fictional timing changed: '+s.timeline?.totalFrames+' vs '+n);
 for(const [i,c] of (s.timeline?.tracks?.video??[]).entries())require(c.sourceShot?.shot===i+1&&c.sha256===f.assets[i].row.sha256&&c.durationFrames===durations(i),'Fictional placement changed');
 return n;
};
export async function fixtureStatus(call,f){
 const s=await call('studio_get_state'); if(!s.project){require(s.revision===0,'Expected empty private fixture');return {phase:'empty',registered:0,placed:0,locked:0,frames:0,done:false};}
 const n=validate(f,s),count=locked(s);return {phase:s.shots.length<388?'registration':n<387?'assembly':'complete',registered:s.shots.length,placed:n,locked:count,frames:s.timeline.totalFrames,studioRevision:s.revision,timelineRevision:s.timeline.revision,sourceUnchanged:true,done:n===387&&count===387};
}
export async function prepareFixtureStep(call,f,confirmed){
 require(confirmed===true,'Explicit fictional QA setup approval required.');
 const s=await call('studio_get_state');
 if(!s.project){require(s.revision===0,'Expected empty private fixture');await call('studio_save_source_only_project',{...f.pin,sourceText:f.source,expectedRevision:0,confirmed:true});return fixtureStatus(call,f);}
 const n=validate(f,s),rev=s.revision,offset=s.shots.length;
 if(offset<388){
  const seq=f.assets.slice(offset,Math.min(offset+113,388)),rows=seq.map(a=>a.row),args={...f.pin,expectedRevision:rev,rows};
  const p=await call('studio_preview_image_batch',args),ref={...f.pin,expectedRevision:rev,batchId:p.batchId};
  if(!p.confirmed)await call('studio_begin_image_batch',{...args,batchId:p.batchId,confirmed:true});
  const status=await call('studio_image_batch_status',ref);
  const remaining=status.remaining??[];
  if(remaining.length){
    // Bounded server step. Original SHA dedup across staged records; exact addresses retained.
    // Use verified original bytes for each new hash in the first batch, otherwise re-read existing original.
    for(let j=0;j<Math.min(remaining.length,16);j+=4){
      const items=remaining.slice(j,Math.min(j+4,16)).map(x=>({index:x.index,base64:offset===0&&x.index<4?f.originals[seq[x.index].row.sha256]:''}));
      await call('studio_stage_image_batch',{...ref,items});
    }
    return {...await fixtureStatus(call,f),phase:'staging',batchSize:seq.length,staged:seq.length-remaining.length+Math.min(remaining.length,16)};
  }
  await call('studio_commit_image_batch',ref);
  return fixtureStatus(call,f);
 }
 const clip=(x,i)=>({engineShot:x.engineShot,sha256:x.row.sha256,durationFrames:durations(i)});
 if(!n){
  if(!s.reviews?.['image:1']?.locked){await call('studio_apply_action',{expectedRevision:rev,ppfSha256:f.pin.ppfSha256,kind:'image',shot:1,mediaSha256:f.assets[0].row.sha256,operation:'approve-lock',reason:''});return fixtureStatus(call,f);}
  await call('studio_assemble_block_picture',{...f.pin,expectedRevision:rev,block:1,confirmed:true,clips:[clip(f.assets[0],0)]});
  return fixtureStatus(call,f);
 }
 if(n<387){
   const seq=f.assets.slice(n,Math.min(n+113,387)),args={...f.pin,expectedRevision:rev,expectedTimelineRevision:s.timeline.revision,block:seq[0].row.block,clips:seq.map((x,i)=>clip(x,n+i)),audio:[]};
   const p=await call('studio_preview_cloud_scene_pass',args);await call('studio_commit_cloud_scene_pass',{...args,fingerprint:p.fingerprint,confirmed:true});
 }
 return fixtureStatus(call,f);
}
export async function verifyFixturePlan(call,f){
 const status=await fixtureStatus(call,f);require(status.done&&status.frames===43200,'Finish exact 30-minute synthetic cut first.');
 const r=await call('studio_prepare_render');require(r.fingerprint===f.parentFingerprint,'Exact original 30-minute render plan differs; do not reuse previous segments.');
 const pin={...f.pin,expectedTimelineRevision:r.plan.timelineRevision,fingerprint:r.fingerprint,seconds:75};
 const plan=await call('studio_plan_film_segment',pin);
 require(plan.totalFrames===43200&&plan.segments.length===24,'Fictional segment extent changed');
 for(const [i,s] of plan.segments.entries())require(s.segmentFingerprint===f.segments[i].segmentFingerprint&&s.frames===1800,'Exact prior render segment fingerprint differs; re-render from current plan.');
 return {pin,plan,status};
}
