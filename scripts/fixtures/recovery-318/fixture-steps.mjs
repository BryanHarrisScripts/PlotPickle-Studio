// Only the 113-image / 38-sound synthetic data set can reach this controller.
import {audio,picture,base64} from './synthetic-inputs.mjs';
const check=(pass,msg='Unexpected private fictional input')=>{if(!pass)throw Error(msg)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const soundLanes=['dialogue','foley','ambience','music'];
export function inspect(data,s){
 const {plan:f,source}=data;
 check(f.syntheticOnly&&f.pin.projectId==='fictional-large-original-318'&&
  f.pin.ppfSha256==='86376ef120f89b3d82694660d9e8a663cea457fc1a83ecfca722084a58fa971a'&&
  f.images.length===113&&f.audio.length===38&&f.totalFrames===12600&&f.fps===24);
 if(!s.project){
  check(s.revision===0);
  return {phase:'source',registered:0,placed:0,sound:0,frames:0,revision:0};
 }
 check(s.project.id===f.pin.projectId&&s.project.ppfSha256===f.pin.ppfSha256&&s.project.sourceRevision===0&&s.sourceDocument===source,
  'This is not the private fictional source');
 const shots=s.shots,audio=s.audioAssets??[],tracks=s.timeline.tracks,video=tracks.video;
 check(shots.length===0||shots.length===113,'Unexpected registration count');
 for(const [i,x] of shots.entries()){
  const a=f.images[i],r=a.row;
  check(x.shot===a.engineShot&&x.sha256===r.sha256&&x.bytes===r.bytes&&equal(x.passageIds,r.passageIds)&&
   x.address.block===r.block&&x.address.miniBlock===r.miniBlock&&x.address.shot===r.shot,'Fictional source mapping changed');
 }
 for(const [i,x] of audio.entries()){
  const a=f.audio[i];
  check(x.shot===a.engineShot&&a.sha256===x.sha256&&x.bytes===a.bytes&&x.samples===a.durationFrames*2000&&
   x.workingCopyId===shots[x.shot-1].workingCopyId,'Fictional sound changed');
 }
 let frames=0;
 for(const [i,x] of video.entries()){
  const a=f.images[i];
  check(x.sourceShot.shot===a.engineShot&&x.startFrame===frames&&x.sha256===a.row.sha256&&
    x.durationFrames===a.durationFrames&&s.reviews['image:'+a.engineShot]?.locked===true,'Fictional cut changed');
  frames+=x.durationFrames;
 }
 const sound=soundLanes.flatMap(k=>tracks[k].map(x=>({...x,lane:k}))).sort((a,b)=>a.startFrame-b.startFrame);
 for(const [i,x] of sound.entries()){
  const a=f.audio[i];
  check(x.audioAssetId===audio[i].id&&x.startFrame===a.startFrame&&x.durationFrames===a.durationFrames&&
   x.sourceInFrame===0&&x.sha256===a.sha256&&x.lane===a.lane&&s.reviews['audio:'+x.audioAssetId]?.locked===true,'Sound cue changed');
 }
 check(!video.length||s.timeline.totalFrames===frames,'Unexpected timeline extent');
 const phase=!shots.length?'manifest':audio.length<38?'sound':sound.length<1?'opening':video.length===113?'complete':'scene';
 if(phase==='complete')check(frames===12600&&sound.length===38&&new Set(sound.map(s=>s.id)).size===38,'Incomplete cut');
 const scope={...f.pin,expectedRevision:s.revision,expectedTimelineRevision:s.timeline.revision};
 return {phase,revision:s.revision,timeline:s.timeline.revision,registered:shots.length,placed:video.length,
  sound:sound.length,prepared:audio.length,locks:Object.values(s.reviews).filter(r=>r.locked).length,frames,scope};
}
export function placements(data,s,to=113){
 const {plan:f}=data,cur=inspect(data,s);
 check(cur.phase==='scene'&&to>cur.placed&&to<=113);
 const seq=f.images.slice(cur.placed,to);
 const end=seq.at(-1).startFrame+seq.at(-1).durationFrames;
 return {...cur.scope,block:seq[0].row.block,clips:seq.map(clip),audio:f.audio.slice(cur.sound)
   .filter(x=>x.startFrame+x.durationFrames<=end).map(x=>({
    audioAssetId:s.audioAssets.find(a=>a.shot===x.engineShot&&a.sha256===x.sha256).id,
    sha256:x.sha256,lane:x.lane,startFrame:x.startFrame,durationFrames:x.durationFrames,sourceInFrame:0,gainDb:0}))};
}
const clip=x=>({engineShot:x.engineShot,sha256:x.row.sha256,durationFrames:x.durationFrames});
export function batchArgs(data){
 return {...data.plan.pin,expectedRevision:1,rows:data.plan.images.map((x,i)=>({...x.row,libraryFileId:'synthetic-original-'+(i+1)}))};
}
export async function prepareStep(call,data,options){
 check(options?.confirmed===true,'Confirm the exact fictional set first');
 const f=data.plan,s=await call('studio_get_state'),cur=inspect(data,s);
 const base={...f.pin,expectedRevision:s.revision};
 if(cur.phase==='source'){
  await call('studio_save_source_only_project',{...base,sourceText:data.source,confirmed:true});
 }else if(cur.phase==='manifest'){
  check(cur.revision===1);
  const args=batchArgs(data),p=await call('studio_preview_image_batch',args);
  const ref={...base,batchId:p.batchId};
  if(p.requiresConfirmation)await call('studio_begin_image_batch',{...args,batchId:p.batchId,confirmed:true});
  let i=options.next;
  if(!Number.isInteger(i)||i<0||i>=113||options.batchId!==p.batchId){
   const status=await call('studio_image_batch_status',ref);i=status.remaining?.[0]?.index;
   if(i==null){check(status.complete&&status.staged===113);
    await call('studio_commit_image_batch',ref);return inspect(data,await call('studio_get_state'));}
  }
  const bytes=picture(data,i);
  const r=await call('studio_stage_image_batch',{...ref,items:[{index:i,base64:base64(bytes)}]});
  const proof=r.results[0],row=f.images[i].row;
  check(proof.sha256===row.sha256&&proof.bytes===row.bytes&&proof.etag&&proof.fullDecodeVerified&&proof.readbackVerified,
    'Host did not verify this original');
  return {...cur,batchId:p.batchId,next:i+1,staged:i+1,checkedBytes:bytes.length,etagChecked:true};
 }else if(cur.phase==='sound'){
  const i=cur.prepared,a=f.audio[i];
  check(!Object.values(s.reviews).some(x=>x.locked),'Sound preparation must not require preliminary locks');
  const r=await call('studio_import_audio',{expectedRevision:s.revision,ppfSha256:base.ppfSha256,
   shot:a.engineShot,label:'Fictional audio '+(i+1),mime:a.mime,sha256:a.sha256,base64:base64(audio(data,i)),
   decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:a.sha256,sampleRate:48000,channels:1,samples:a.durationFrames*2000}});
  check(r.receipt.audioBytesReadbackVerified&&!r.receipt.locked&&!r.receipt.humanApproved,'Unexpected audio approval');
  return {...inspect(data,r.state),checkedBytes:a.bytes};
 }else if(cur.phase==='opening'){
  const a=s.audioAssets[0],x=f.audio[0],r=f.images[0].row;
  const act={expectedRevision:s.revision,ppfSha256:base.ppfSha256,audioAssetId:a.id,mediaSha256:a.sha256};
  if(!s.reviews['image:1']?.locked)
   await call('studio_native_set_image_lock',{...base,block:1,miniBlock:1,shot:1,operation:'approve-lock',reason:'',mediaSha256:r.sha256,confirmed:true});
  else if(!cur.placed)await call('studio_assemble_block_picture',{...base,block:1,clips:[clip(f.images[0])],confirmed:true});
  else if(!s.reviews['audio:'+a.id]?.locked)await call('studio_apply_action',{...act,operation:'lock-audio'});
  else await call('studio_apply_action',{...act,operation:'attach-audio',lane:x.lane,startFrame:0,durationFrames:x.durationFrames,sourceInFrame:0});
 }else return cur;
 return inspect(data,await call('studio_get_state'));
}
