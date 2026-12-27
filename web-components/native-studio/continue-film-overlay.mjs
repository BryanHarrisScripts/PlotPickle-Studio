// Read-only preview plan. It is not a rendered or attached segment.
export function planFilmSegments(plan,seconds=75){
 if(!plan||plan.fps!==24||!Number.isSafeInteger(plan.totalFrames)||plan.totalFrames<1||plan.totalFrames>14400||![30,60,75,90,120].includes(seconds)||!Array.isArray(plan.tracks?.video))throw Error('A bounded current 24 fps editorial render plan is required');
 const video=plan.tracks.video.filter(c=>c.enabled!==false).slice().sort((a,b)=>a.startFrame-b.startFrame);
 let pos=0;for(const c of video){if(c.startFrame!==pos||!Number.isSafeInteger(c.durationFrames)||c.durationFrames<1||!Number.isSafeInteger(c.sourceInFrame)||c.sourceInFrame<0)throw Error('Exact contiguous Film picture required');pos+=c.durationFrames}if(pos!==plan.totalFrames)throw Error('Film picture extent changed');
 const rows=[];for(let start=0;start<plan.totalFrames;start+=seconds*24){
  const end=Math.min(plan.totalFrames,start+seconds*24),tracks={};
  for(const [lane,clips] of Object.entries(plan.tracks)){
   if(!Array.isArray(clips))throw Error('Invalid render lane');tracks[lane]=[];
   for(const c of clips){if(c.enabled===false)continue;
    const a=Math.max(start,c.startFrame),b=Math.min(end,c.startFrame+c.durationFrames);if(b<=a)continue;
    const sourceInFrame=(c.sourceInFrame??0)+a-c.startFrame;
    tracks[lane].push({id:c.id,sha256:c.sha256??null,audioAssetId:c.audioAssetId??null,kind:c.kind??null,startFrame:a-start,globalStartFrame:a,durationFrames:b-a,sourceInFrame:c.kind==='image'?0:sourceInFrame,...(lane!=='video'?{gainDb:c.gainDb??0,muted:c.muted===true}: {})});
   }
  }
  rows.push({index:rows.length+1,startFrame:start,endFrameExclusive:end,frames:end-start,tracks,status:'planned-not-rendered'});
 }
 return rows;
}
export function checkFilmSegmentReceipt(receipt,segment,fingerprint){
 if(!receipt||receipt.schema!=='plotpickle.film-segment-receipt.v1'||receipt.planFingerprint!==fingerprint||receipt.index!==segment.index||receipt.startFrame!==segment.startFrame||receipt.endFrameExclusive!==segment.endFrameExclusive||receipt.frames!==segment.frames||receipt.fps!==24||receipt.fullDecode!==true||!/^[a-f0-9]{64}$/.test(receipt.sha256||'')||!Number.isSafeInteger(receipt.bytes)||receipt.bytes<1||receipt.approval!=='editorial-draft-only'||receipt.nativeAttachmentClaimed!==false)throw Error('Segment receipt does not match exact planned boundaries');
 // Structural check only. Real bytes must independently hash/decode in media runtime.
 return {structuralReceiptMatches:true,originalBytesVerified:false,nativeAttached:false};
}
export function installContinueFilm(api,planner){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const key=d=>d?JSON.stringify([d.pin.projectId,d.pin.ppfSha256,d.pin.sourceRevision,d.pin.studioRevision,d.timeline?.revision]):'';
 const pin=d=>({projectId:d.pin.projectId,ppfSha256:d.pin.ppfSha256,sourceRevision:d.pin.sourceRevision,expectedRevision:d.pin.studioRevision,expectedTimelineRevision:d.timeline.revision});
 const same=(r,d)=>r?.projectId===d.pin.projectId&&r.ppfSha256===d.pin.ppfSha256&&r.sourceRevision===d.pin.sourceRevision&&r.studioRevision===d.pin.studioRevision&&r.timelineRevision===d.timeline.revision;
 const $=s=>document.querySelector(s);let pending=null,repair=null,k='',block=2,rows=null,notice='',busy=false,authorization=false,chosen={},checkpoint=null,segmentPlan=null,scenePreview=null,seconds=75,lastReceipt=null,epoch=0,playerUrl=null,playerDispose=null,playerOwner=null,playEpoch=0,batchPreview=null,batchRef=null,batchFiles=new Map(),batchNotice='',batchRunning=false;
 const call=async(name,args)=>{const h=api.host();if(!h?.callServerTool)throw Error('Native Studio connection unavailable');const r=await h.callServerTool({name,arguments:args});if(r.isError||!r.structuredContent)throw Error(r.content?.[0]?.text||'Exact Studio request failed');return r.structuredContent};
 const active=(d,id)=>key(api.snapshot())===key(d)&&api.view()==='Editor'&&id===epoch;
 function clearPlayer(){playEpoch++;if(playerDispose){playerDispose();playerDispose=null;}if(playerUrl)URL.revokeObjectURL(playerUrl);playerUrl=null;playerOwner=null;}
 function reset(d){if(key(d)===k)return;clearPlayer();pending=null;repair=null;scenePreview=null;batchPreview=null;batchRef=null;batchFiles=new Map();batchNotice='';batchRunning=false;k=key(d);epoch++;rows=null;chosen={};authorization=false;checkpoint=null;segmentPlan=null;busy=false;notice='';if(d){const last=d.clips?.video?.at(-1)?.engineShot;block=Math.min(24,Math.ceil((last||1)/100)+1)}}
 function invalidate(){authorization=false;checkpoint=null;segmentPlan=null;scenePreview=null;clearPlayer()}
 function clips(){return Object.values(chosen).filter(x=>x.selected).sort((a,b)=>a.engineShot-b.engineShot).map(({engineShot,sha256,durationFrames})=>({engineShot,sha256,durationFrames}))}
 function valid(){const selected=clips();return rows&&selected.length>=1&&selected.length<=113&&selected.every(c=>Number.isSafeInteger(c.durationFrames)&&c.durationFrames>=1&&c.durationFrames<=7200)&&selected.reduce((n,c)=>n+c.durationFrames,0)<=rows.remainingFrames}
 function format(frames){return (frames/24).toFixed(2)+'s ('+frames+' frames)'}
 function sceneButtons(){
  let h='<button type="button" data-film-action="scene-status" '+(busy?'disabled':'')+'>Check last save</button>';
  if(!pending||pending.stage==='none'||(pending.stage==='committed'&&pending.fence==='available'))return h;
  h+='<p>'+esc(pending.verified)+' of '+esc(pending.total)+' originals verified. Approved cut · '+esc(pending.picturePlacements)+' pictures and '+esc(pending.audioPlacements)+' sound cues added · '+format(pending.targetFrames)+' total.</p>';
  if(pending.fence==='busy')return h+'<p>A writer is active. Check again after it finishes. The approved plan is preserved.</p>';
  if(pending.fence==='interrupted-write'&&pending.stage!=='verifying'){
   if(!repair)return h+'<button type="button" data-film-action="scene-review-repair" '+(busy?'disabled':'')+'>Review interrupted save</button>';
   const msg=repair.disposition==='reconcile-only'?'Confirm the current cut only. Studio will not replay the old operation.':
    repair.disposition==='confirm-readback'?'The exact cut is present. Confirm readback only.':'The prior cut is intact. Resume the already approved save.';
   return h+'<p>Interrupted at '+esc(repair.startedAt)+' · current '+format(repair.currentFrames)+' · target '+format(repair.targetFrames)+'. '+msg+'</p><button type="button" data-film-action="scene-repair" '+(busy?'disabled':'')+'>Confirm this recovery</button>';
  }
  return h+'<button type="button" data-film-action="scene-resume" '+(busy?'disabled':'')+'>'+(pending.stage==='readback-required'?'Finish checking saved cut':'Resume approved save')+'</button>';
 }
 function remember(s,d){
  if(s.stage==='none'){pending=null;return;}
  const p=s.ref;
  if(!p||p.projectId!==d.pin.projectId||p.ppfSha256!==d.pin.ppfSha256||p.sourceRevision!==d.pin.sourceRevision||
   !/^[a-f0-9]{64}$/.test(p.planId)||!['verifying','ready','readback-required','committed','reconciled'].includes(s.stage)||
   !Number.isInteger(s.verified)||s.verified>s.total||s.nativePpfModified!==false)throw Error('Scene Pass identity changed. Reopen Studio.');
  if(s.stage==='committed'&&(!s.receipt?.readbackVerified||s.receipt.fingerprint!==s.fingerprint||
    s.receipt.nativePpfModified!==false||s.receipt.studioRevision!==p.expectedRevision+1||
    s.receipt.timelineRevision!==p.expectedTimelineRevision+1||s.receipt.resume?.planId!==p.planId||
    s.receipt.priorPictureFramesPreserved+s.receipt.appendedFrames!==s.targetFrames))
   throw Error('Saved cut could not be verified. Reopen Studio.');
  pending=s;
 }
 async function recoverScene(d,id,action,status){
  const initial=pending?.ref;let s;
  if(action==='scene-status'){
   repair=null;s=initial?await call('studio_scene_save_status',initial):await call('studio_find_scene_save',pin(d));
  }else if(action==='scene-save'){
   if(!scenePreview||!valid())throw Error('Review the exact scene first');
   const planId=scenePreview.planId;
   s=await call('studio_authorize_scene_save',{...pin(d),block,clips:clips(),audio:[],confirmed:true,planId});
   if(s.ref?.planId!==planId||s.fingerprint!==scenePreview.fingerprint)throw Error('Approved selection changed.');
  }else if(action==='scene-review-repair'){
   const p=await call('studio_review_scene_recovery',initial);
   if(!active(d,id))return;
   if(!p.requiresConfirmation||p.planId!==initial?.planId||p.version!==1||!['confirm-readback','reconcile-only','resume-approved'].includes(p.disposition))throw Error('Recovery changed. Check the saved cut again.');
   repair=p;notice='Review the current cut and the exact recovery action below.';return;
  }else if(action==='scene-repair'){
   if(!repair||repair.planId!==initial?.planId)throw Error('Review the interrupted save first');
   s=await call('studio_recover_scene_save',{...initial,repairId:repair.repairId,confirmed:true});repair=null;
   if(!active(d,id))return;
   if(s.stage==='reconciled'){
    const state=await call('studio_scene_save_status',initial);if(!active(d,id))return;
    remember(state,d);notice='Current cut confirmed. No placement changed. Resume the approved plan separately.';return;
   }
  }else s=await call('studio_scene_save_status',initial);
  if(!active(d,id))return;
  remember(s,d);
  if(!pending){notice='No pending save for this cut.';return;}
  const exact=pending.ref;
  if(action!=='scene-status'&&pending.fence!=='busy'){
   while(pending.stage==='verifying'){
    if(status)status.textContent='Checking originals · '+pending.verified+' of '+pending.total+'. You can reopen this save without approving again.';
    const next=await call('studio_advance_scene_save',exact);
    if(!active(d,id))return;
    if(next.ref?.planId!==exact.planId||next.stage==='verifying'&&next.verified<=pending.verified)throw Error('Progress changed. Check last save.');
    remember(next,d);
   }
   if(['ready','readback-required'].includes(pending.stage)){
    const fresh=await call('studio_scene_save_status',exact);
    if(!active(d,id))return;
    remember(fresh,d);
    if(fresh.fence==='available'&&['ready','readback-required'].includes(fresh.stage)){
     if(status)status.textContent='Checking the saved cut against the approved plan.';
     const saved=await call('studio_finish_scene_save',exact);
     if(!active(d,id))return;
     remember(saved,d);
    }
   }
  }
  if(pending.stage==='committed'){
   const r=pending.receipt;notice='Saved and reopened '+format(r.appendedFrames)+' of picture in one Scene Pass. Prior cut and sound preserved.';
   lastReceipt={...r,message:notice};
   if(d.pin.studioRevision!==r.studioRevision)await api.reload(d);
  }else notice=pending.stage==='readback-required'?'The cut is present. Finish checking the receipt.':'Your approval is preserved. Resume only this exact save.';
 }
 function render(d,view){
  if(view!=='Editor'||!d)return '';reset(d);const hasPicture=!!d.clips?.video?.length;
  const result=lastReceipt&&lastReceipt.projectId===d.pin.projectId&&lastReceipt.ppfSha256===d.pin.ppfSha256&&lastReceipt.studioRevision===d.pin.studioRevision?lastReceipt.message:'';
  let h='<article class="card pp-continue-film" data-continue-film><h2>Continue Film</h2><p class="dim">Keep your existing cut and sound. Select the next Block, review exact registered stills, then approve, lock and append the selected scene in one save. Same-Block editing remains below.</p><p role="status" data-film-notice>'+esc(notice||result||'Nothing changes until you confirm the selected append or history checkpoint.')+'</p>';
  if(hasPicture){h+=sceneButtons();h+='<label>Next Block <select data-film-block>'+Array.from({length:24},(_,i)=>'<option value="'+(i+1)+'" '+(block===i+1?'selected':'')+'>Block '+(i+1)+'</option>').join('')+'</select></label> <button type="button" data-film-action="check" '+(busy?'disabled':'')+'>Review next Block</button>';
   h+='<label> Or load a timing sheet <input type="file" data-film-timing accept=".json,application/json" '+(busy||batchRunning?'disabled':'')+'></label><small>Use a picture-only JSON sheet pinned to this source, Studio revision and edit. Loading only selects registered originals for review.</small>';
   if(rows){h+='<p>Existing picture: '+format(rows.existingPictureFrames)+' · Blocks '+rows.existingBlocks.join(', ')+'</p>';
   if(rows.candidates.length)h+=(rows.fromSheet?'<details><summary>Inspect '+rows.candidates.length+' selected pictures and holds</summary>':'')+'<div class="pp-film-candidates">'+rows.candidates.map(c=>{const v=chosen[c.engineShot];return '<div class="pp-film-candidate"><label><input type="checkbox" data-film-selected="'+c.engineShot+'" '+(v?.selected?'checked':'')+' '+(!(c.eligibleForScenePass??c.eligible)||busy?'disabled':'')+'> Block '+(c.block??block)+' · Mini-block '+c.miniBlock+' · Shot '+c.shot+' · '+esc(c.label)+'</label><label>Hold (frames, 24 fps) <input type="number" min="1" max="7200" step="1" value="'+esc(v?.durationFrames??72)+'" data-film-duration="'+c.engineShot+'" '+(!(c.eligibleForScenePass??c.eligible)||busy?'disabled':'')+'></label><small>'+esc(c.eligible?'Exact creator-locked original':c.eligibleForScenePass?'Registered original; approval required':'Not eligible: '+(c.reason||'Approval unverified'))+'</small><details><summary>Original SHA-256</summary><code>'+esc(c.sha256)+'</code></details></div>'}).join('')+'</div>'+(rows.fromSheet?'</details>':'');
   else h+='<p>No later working-copy stills for this scope.</p>';
   h+='<p data-film-total></p><button type="button" data-film-action="scene-preview" '+(!valid()||busy?'disabled':'')+'>Review selected scene</button>';
   if(scenePreview)h+='<p>'+scenePreview.pictures.length+' selected stills · '+format(scenePreview.additionalFrames)+' added · '+format(scenePreview.totalFrames)+' total. Existing audio and prior edit stay intact.</p><button type="button" data-film-action="scene-save" '+(busy?'disabled':'')+'>Approve and save scene</button>';
   }
  }else h+='<p>Assemble the first Block picture using the existing Editor workflow below before continuing across Blocks.</p>';
  h+='<details class="pp-film-batch" '+(batchPreview||batchNotice?'open':'')+'><summary>Import storyboard batch</summary><p>Review an exact source-linked manifest, select its original images, and register the whole batch with one authorization. Registration is not approval or a timeline edit. Elara can also do this in conversation using originals in Space.</p><label>Source-linked manifest <input type="file" accept="application/json,.json" data-batch-manifest '+(batchRunning?'disabled':'')+'></label><label>Original pictures <input type="file" accept="image/png,image/webp,.png,.webp" multiple data-batch-files '+(batchRunning||!batchPreview?'disabled':'')+'></label><p role="status" data-batch-status>'+esc(batchNotice)+'</p>';
  if(batchPreview){
   h+='<p>'+batchPreview.rows.length+' exact pictures · '+batchPreview.newPictures+' new · '+batchPreview.existingPictures+' already registered · source r'+esc(d.pin.sourceRevision)+'</p>';
   h+='<details><summary>Review picture addresses and source links</summary><ol>'+batchPreview.rows.map(x=>'<li>Block '+esc(x.block)+' · Mini-block '+esc(x.miniBlock)+' · Shot '+esc(x.shot)+' · '+esc(x.label)+' · '+esc(x.passageIds?.join(', '))+' · <code>'+esc(x.sha256)+'</code></li>').join('')+'</ol></details>';
   h+=batchPreview.confirmed?'<button type="button" data-batch-resume '+(batchRunning?'disabled':'')+'>Resume confirmed batch</button>':'<button type="button" data-batch-confirm '+(batchRunning||batchPreview.newPictures>0&&!batchFiles.size?'disabled':'')+'>Authorize and register batch</button>';
  }
  h+='</details>';
  h+='<details class="pp-film-checkpoint" '+(checkpoint?'open':'')+'><summary>Preserve edit history</summary><p>Only when needed, verify an immutable private checkpoint before continuing. Existing undo history is preserved; unrelated film boundaries cannot be silently undone.</p><button type="button" data-film-action="history" '+(busy?'disabled':'')+'>Check edit history</button>';
  if(checkpoint)h+='<p>'+checkpoint.entryCount+' saved undo entries ready for immutable archive. Current cut and approvals remain unchanged.</p><label><input type="checkbox" data-history-confirm> I confirm this exact private checkpoint.</label><button type="button" disabled data-film-action="checkpoint">Save verified checkpoint</button>';
  h+='</details>';
  if(hasPicture)h+='<details class="pp-film-segments" '+(segmentPlan?'open':'')+'><summary>Film playback by chapter</summary><p>Play verified segments of your saved edit without downloading a whole film at once.</p><label>Segment length <select data-film-seconds>'+[15,30,45,60,75,90,120].map(n=>'<option value="'+n+'" '+(n===seconds?'selected':'')+'>'+n+' seconds</option>').join('')+'</select></label> <button type="button" data-film-action="segments" '+(busy?'disabled':'')+'>Check film segments</button>'+(segmentPlan?'<ol>'+segmentPlan.rows.map(r=>'<li>Segment '+r.index+' · '+format(r.startFrame)+' to '+format(r.endFrameExclusive)+' · '+esc(r.status)+' '+(r.receipt?'<button type="button" data-film-play="'+r.index+'">Play</button>':'<button type="button" data-film-copy="'+r.index+'">Prepare render request</button>')+'</li>').join('')+'</ol><video data-film-player controls playsinline style="width:100%" hidden></video><div data-film-decoder hidden></div><p role="status" data-film-player-status></p><div data-film-request></div>'+(segmentPlan.complete?'<button type="button" data-film-join>Prepare full-film export</button>':'')+'<p class="dim">A joined export is separate. Attached segments are individually checked on playback.</p>':'')+'</details>';
  return h+'</article>';
 }
 async function perform(d,action,button){
  if(busy||batchRunning||key(api.snapshot())!==key(d)||api.view()!=='Editor')return;const id=++epoch;busy=true;button.disabled=true;const status=$('[data-film-notice]');if(status)status.textContent='Checking the current source and exact revision.';
  try{
   if(action==='check'){const r=await call('studio_check_continue_film_picture',{...pin(d),block});if(!active(d,id))return;if(!same(r.source,d)||r.source.block!==block)throw Error('Continuation source changed; re-open Editor');rows=r;scenePreview=null;chosen=Object.fromEntries(r.candidates.map(c=>[c.engineShot,{engineShot:c.engineShot,sha256:c.sha256,durationFrames:72,selected:false}]));authorization=false;notice='Review the exact stills and durations. No change saved.'}
   if(action==='scene-preview'){if(!valid())throw Error('Select exact registered stills first');const r=await call('studio_plan_scene_save',{...pin(d),block,clips:clips(),audio:[]});if(!active(d,id))return;if(!same(r.source,d)||!(/^[a-f0-9]{64}$/.test(r.planId))||r.originalsVerificationPending!==true||!(/^[a-f0-9]{64}$/.test(r.fingerprint))||r.pictures.length!==clips().length||r.priorPictureFrames!==rows.existingPictureFrames)throw Error('Scene preview source changed');scenePreview=r;notice='Review the exact selection. After approval, Studio checks the original files before saving. No changes yet.'}
   if(action.startsWith('scene-')&&action!=='scene-preview'){await recoverScene(d,id,action,status);return;}
   if(action==='append'){if(!authorization||!valid())throw Error('Confirm the exact selected stills first');const selected=clips(),r=await call('studio_continue_film_picture',{...pin(d),block,confirmed:true,clips:selected});if(!active(d,id))return;if(!r.receipt?.readbackVerified||r.receipt.nativePpfModified!==false||r.source.projectId!==d.pin.projectId||r.source.ppfSha256!==d.pin.ppfSha256||r.source.sourceRevision!==d.pin.sourceRevision||r.receipt.priorPictureFramesPreserved!==rows.existingPictureFrames||r.receipt.appendedFrames!==selected.reduce((n,c)=>n+c.durationFrames,0))throw Error('Saved append readback changed; reopen Editor');lastReceipt={...r.source,message:'Saved and reopened '+format(r.receipt.appendedFrames)+' of picture. Prior cut and sound preserved.'};await api.reload(d);return;}
   if(action==='history'){const r=await call('studio_check_history_checkpoint',pin(d));if(!active(d,id))return;if(r.source?.projectId!==d.pin.projectId||r.source.ppfSha256!==d.pin.ppfSha256||r.source.sourceRevision!==d.pin.sourceRevision||r.studioRevision!==d.pin.studioRevision||r.timelineRevision!==d.timeline.revision||!(/^[a-f0-9]{64}$/.test(r.fingerprint)))throw Error('Checkpoint source changed');checkpoint=r;notice='Private history checkpoint reviewed. No history moved.'}
   if(action==='checkpoint'){if(!checkpoint||!$('[data-history-confirm]')?.checked)throw Error('Confirm this exact checkpoint first');const r=await call('studio_checkpoint_history',{...pin(d),confirmed:true,fingerprint:checkpoint.fingerprint});if(!active(d,id))return;if(!r.receipt?.readbackVerified||r.receipt.historyPreserved!==true||r.receipt.archivedEntries!==checkpoint.entryCount||r.source.projectId!==d.pin.projectId||r.source.ppfSha256!==d.pin.ppfSha256)throw Error('Checkpoint readback changed');lastReceipt={...r.source,studioRevision:r.studioRevision,message:'Exact '+r.receipt.archivedEntries+' undo entries archived and reopened. Cut unchanged.'};await api.reload(d);return;}
   if(action==='segments'){const r=await call('studio_prepare_render',{});if(!active(d,id))return;if(r.studioRevision!==d.pin.studioRevision||r.plan?.projectId!==d.pin.projectId||r.plan.ppfSha256!==d.pin.ppfSha256||r.plan.sourceRevision!==d.pin.sourceRevision||r.plan.timelineRevision!==d.timeline.revision||r.plan.approval!=='editorial-draft-only'||!(/^[a-f0-9]{64}$/.test(r.fingerprint)))throw Error('Current render source changed');const p={projectId:d.pin.projectId,ppfSha256:d.pin.ppfSha256,sourceRevision:d.pin.sourceRevision,expectedTimelineRevision:d.timeline.revision,fingerprint:r.fingerprint,seconds};const result=await call('studio_plan_film_segment',p);if(!active(d,id))return;if(result.source.fingerprint!==r.fingerprint||result.totalFrames!==r.plan.totalFrames)throw Error('Film segment plan changed');segmentPlan={fingerprint:r.fingerprint,pin:p,rows:result.segments,complete:result.complete};notice=result.complete?'All segment slots attached; bytes checked on playback. Joined export not yet verified.':'Some segments need rendering; nothing is generated automatically.'}
  }catch(e){if(active(d,id)){notice=e.message+(action.startsWith('scene-')?' Check last save before trying again.':'');authorization=false;checkpoint=null;segmentPlan=null;scenePreview=null;if(action==='append'||action==='check'||action==='scene-save'){rows=null;chosen={}}}}
  finally{if(active(d,id)){busy=false;api.render()}}
 }
 function mount(d,view){
  if(view!=='Editor'||!d)return;reset(d);const card=$('[data-continue-film]');if(!card)return;if(playerOwner&&playerOwner!==card)clearPlayer();
  const update=()=>{const selected=clips(),total=selected.reduce((n,c)=>n+(Number.isSafeInteger(c.durationFrames)?c.durationFrames:0),0),text=card.querySelector('[data-film-total]'),confirm=card.querySelector('[data-film-confirm]'),append=card.querySelector('[data-film-action="append"]'),preview=card.querySelector('[data-film-action="scene-preview"]'),save=card.querySelector('[data-film-action="scene-save"]');if(text)text.textContent=selected.length+' selected · '+format(total)+' additional · '+format((rows?.existingPictureFrames||0)+total)+' total';if(confirm){confirm.checked=authorization;confirm.disabled=!valid()||busy}if(append)append.disabled=!valid()||!authorization||busy;if(preview)preview.disabled=!valid()||busy;if(save)save.disabled=!scenePreview||busy};
  card.querySelector('[data-film-block]')?.addEventListener('change',e=>{if(busy||batchRunning){e.target.value=String(block);return;}block=Number(e.target.value);rows=null;chosen={};invalidate();api.render()});
  card.querySelectorAll('[data-film-selected],[data-film-duration]').forEach(el=>el.addEventListener('input',()=>{if(busy||batchRunning)return;const n=Number(el.dataset.filmSelected??el.dataset.filmDuration),r=chosen[n];if(!r)return;if(el.type==='checkbox')r.selected=el.checked;else r.durationFrames=el.valueAsNumber;authorization=false;scenePreview=null;update()}));
  card.querySelector('[data-film-confirm]')?.addEventListener('change',e=>{authorization=e.target.checked;update()});
  card.querySelector('[data-history-confirm]')?.addEventListener('change',e=>{card.querySelector('[data-film-action="checkpoint"]').disabled=!e.target.checked||busy});
  card.querySelector('[data-film-seconds]')?.addEventListener('change',e=>{if(busy||batchRunning){e.target.value=String(seconds);return;}seconds=Number(e.target.value);segmentPlan=null;clearPlayer();api.render()});
  card.querySelectorAll('[data-film-action]').forEach(b=>b.addEventListener('click',()=>perform(d,b.dataset.filmAction,b)));
  const batchPin=()=>({projectId:d.pin.projectId,ppfSha256:d.pin.ppfSha256,sourceRevision:d.pin.sourceRevision,expectedRevision:d.pin.studioRevision});
  const batchStatus=card.querySelector('[data-batch-status]');
  const setBatchNotice=message=>{batchNotice=message;if(batchStatus)batchStatus.textContent=message;};
  const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
  // Local files and optional private file libraries use one intake and validation path.
  function bindFiles(kind,handler){
   const input=card.querySelector('[data-'+kind+']');
   if(!input)return;
   input.addEventListener('change',event=>handler(Array.from(event.target.files??[])));
   const host=api.host?.();
   if(typeof host?.bindFilmFiles==='function')host.bindFilmFiles(kind,input,async files=>{
    if(input.disabled||card.isConnected===false||key(api.snapshot())!==key(d)||api.view()!=='Editor')return;
    await handler(files);
   });
  }
  bindFiles('film-timing',async files=>{
   if(busy||batchRunning)return;
   const file=files?.[0];if(!file)return;
   const id=++epoch;busy=true;invalidate();rows=null;chosen={};
   const status=card.querySelector('[data-film-notice]');
   if(status)status.textContent='Checking timing against the saved source and registered originals…';
   try{
    if(file.size>1024*1024)throw Error('Choose a timing sheet under 1 MiB');
    const doc=JSON.parse(await file.text()),expected=pin(d);
    if(!active(d,id))return;
    if(Object.keys(expected).some(k=>doc[k]!==expected[k]))throw Error('Timing sheet does not match this source, Studio revision or edit.');
    if(!Array.isArray(doc.clips)||doc.clips.length<1||doc.clips.length>113||Object.keys(doc).some(k=>!(k in expected)&&k!=='clips'))throw Error('Use a picture-only sheet with 1 to 113 exact holds.');
    const selected=[],groups=new Map();let prior=0,total=0;
    for(const c of doc.clips){
     if(!c||Object.keys(c).sort().join(',')!=='durationFrames,engineShot,sha256'||!Number.isSafeInteger(c.engineShot)||c.engineShot<=prior||c.engineShot>2400||
       !Number.isSafeInteger(c.durationFrames)||c.durationFrames<1||c.durationFrames>7200||!/^[a-f0-9]{64}$/.test(c.sha256))throw Error('Use ordered, unique registered shots and exact positive frame counts.');
     prior=c.engineShot;total+=c.durationFrames;
     const b=Math.ceil(c.engineShot/100);if(!groups.has(b))groups.set(b,[]);groups.get(b).push(c);
    }
    let first;
    for(const [b,holds] of groups){
     const r=await call('studio_check_continue_film_picture',{...expected,block:b});
     if(!active(d,id))return;
     if(!same(r.source,d)||r.source.block!==b||r.nativePpfModified!==false||!Array.isArray(r.candidates))throw Error('Saved source or available pictures changed.');
     if(first&&(r.existingPictureFrames!==first.existingPictureFrames||r.remainingFrames!==first.remainingFrames))throw Error('Prior picture changed.');
     first??=r;
     for(const c of holds){
      const match=r.candidates.filter(x=>x.engineShot===c.engineShot&&x.sha256===c.sha256);
      if(match.length!==1||!(match[0].eligibleForScenePass??match[0].eligible))throw Error('Original unavailable or changed for shot '+c.engineShot+'.');
      selected.push({...match[0],block:b});
     }
    }
    if(total>first.remainingFrames)throw Error('These holds exceed the remaining film length.');
    block=first.source.block;rows={...first,candidates:selected,fromSheet:true};
    chosen=Object.fromEntries(doc.clips.map(c=>[c.engineShot,{...c,selected:true}]));
    notice='Checked '+selected.length+' originals in '+groups.size+' blocks. Review selected scene before saving. No changes yet.';
   }catch(e){if(active(d,id))notice=e.message;}
   finally{if(active(d,id)){busy=false;api.render();}}
  });
  const batchCurrent=()=>key(api.snapshot())===key(d)&&api.view()==='Editor'&&card.isConnected!==false;
  const drawBatch=()=>{if(batchCurrent())api.render();};
  bindFiles('batch-manifest',async files=>{
   if(batchRunning||busy)return;
   const file=files?.[0];if(!file)return;
   const id=++epoch;batchPreview=null;batchRef=null;batchFiles.clear();
   for(const e of card.querySelectorAll('[data-batch-confirm],[data-batch-resume]'))e.disabled=true;
   setBatchNotice('Checking the source and prior authorization…');
   try{
    if(file.size>2*1024*1024)throw Error('Choose a manifest under 2 MiB');
    const doc=JSON.parse(await file.text()),source=doc.sourcePin??doc,p=batchPin();
    if(source.projectId!==p.projectId||source.ppfSha256!==p.ppfSha256||source.sourceRevision!==p.sourceRevision)throw Error('Manifest belongs to a different source');
    const rows=doc.rows??source.rows;if(!Array.isArray(rows)||!rows.length)throw Error('Exact registration rows required');
    if(!batchCurrent()||epoch!==id)return;
    const r=await call('studio_preview_image_batch',{...p,rows});
    if(!batchCurrent()||epoch!==id)return;
    if(!/^[a-f0-9]{64}$/.test(r.batchId)||Object.keys(p).some(k=>r.source?.[k]!==p[k])||r.rows.length!==rows.length||
      r.rows.some((x,i)=>x.index!==i||x.sha256!==rows[i].sha256||x.block!==rows[i].block||x.miniBlock!==rows[i].miniBlock||x.shot!==rows[i].shot))throw Error('Manifest readback changed');
    batchPreview={...r,sourceRows:rows};batchRef={...p,batchId:r.batchId};
    if(r.confirmed){
     const status=await call('studio_image_batch_status',batchRef);
     if(!batchCurrent()||epoch!==id)return;
     if(status.batchId!==r.batchId||status.total!==rows.length)throw Error('Batch status changed');
     setBatchNotice('Authorization found. '+status.staged+' of '+status.total+' verified. Select the '+status.remaining.length+' remaining originals and resume.');
    }else setBatchNotice('Review these exact pictures. Choose originals before authorizing. No changes saved.');
    drawBatch();
   }catch(e){if(batchCurrent()&&epoch===id){batchPreview=null;batchRef=null;setBatchNotice(e.message);drawBatch();}}
  });
  bindFiles('batch-files',async files=>{
   if(batchRunning||busy||!batchPreview)return;
   if(!files?.length)return;
   const id=++epoch,selected=new Map(),expected=new Set(batchPreview.rows.map(x=>x.sha256));
   const action=card.querySelector('[data-batch-confirm],[data-batch-resume]');if(action)action.disabled=true;
   try{
    for(const f of files){
     if(f.size<1||f.size>6291456)throw Error('Each original image must be 6 MiB or smaller');
     const sha=await digest(await f.arrayBuffer());if(!batchCurrent()||epoch!==id)return;
     if(!expected.has(sha))throw Error('An original does not match the manifest. Check your selection.');
     selected.set(sha,f);
    }
    for(const [sha,f] of selected)batchFiles.set(sha,f);
    setBatchNotice(batchFiles.size+' matching originals selected. Studio will verify the bytes. You can select more before continuing.');
   }catch(e){if(batchCurrent()&&epoch===id){batchFiles.clear();setBatchNotice(e.message);}}
   finally{if(batchCurrent()&&epoch===id&&action)action.disabled=!batchPreview.confirmed&&batchPreview.newPictures>0&&!batchFiles.size;}
  });
  async function registerBatch(resume){
   if(batchRunning||busy||!batchCurrent()||!batchPreview||!batchRef||resume!==!!batchPreview.confirmed)return;
   if(!resume&&batchPreview.newPictures>0&&!batchFiles.size)return;
   const ref=batchRef,request=batchPreview,id=++epoch;
   const assertCurrent=()=>{if(!batchCurrent()||id!==epoch||ref!==batchRef)throw Error('Selected story changed. Reopen to resume.');};
   batchRunning=true;
   for(const e of card.querySelectorAll('.pp-film-batch button,.pp-film-batch input'))e.disabled=true;
   setBatchNotice(resume?'Reopening the confirmed manifest…':'Confirming this exact manifest…');
   try{
    if(!resume){
     const begin=await call('studio_begin_image_batch',{...batchPin(),rows:request.sourceRows,batchId:ref.batchId,confirmed:true});
     assertCurrent();if(begin.batchId!==ref.batchId||!begin.confirmed)throw Error('Manifest confirmation was not verified');
     request.confirmed=true;
    }
    const initial=await call('studio_image_batch_status',ref);assertCurrent();
    if(initial.batchId!==ref.batchId)throw Error('Manifest status changed');
    if(initial.alreadyCommitted){setBatchNotice('Batch already registered. Reopening the saved story.');await api.reload(d);return;}
    if(initial.total!==request.rows.length||initial.staged+initial.remaining.length!==initial.total)throw Error('Staged count differs');
    let done=initial.staged,group=[],size=0;const missing=[];
    const flush=async()=>{
     if(!group.length)return;
     assertCurrent();
     const staged=await call('studio_stage_image_batch',{...ref,items:group});assertCurrent();
     if(staged.batchId!==ref.batchId||staged.results?.length!==group.length||staged.results.some((r,i)=>r.index!==group[i].index||r.sha256!==request.rows[r.index].sha256))throw Error('Staged files differ. Reopen to verify.');
     done+=group.length;group=[];size=0;
     setBatchNotice(done+' of '+initial.total+' verified originals staged.');
    };
    for(const item of initial.remaining){
     assertCurrent();
     const row=request.rows[item.index];if(!row||row.sha256!==item.sha256)throw Error('Manifest row changed');
     const f=batchFiles.get(item.sha256);let base64='';
     if(!f&&!item.existingId){missing.push(item.address);continue;}
     if(f){
      const bytes=new Uint8Array(await f.arrayBuffer());
      if(await digest(bytes)!==item.sha256)throw Error('Selected original changed');
      let raw='';for(let p=0;p<bytes.length;p+=8192)raw+=String.fromCharCode(...bytes.subarray(p,p+8192));base64=btoa(raw);
     }
     // Small originals share a request. Larger originals stay within the host's per-request limit.
     if(group.length>=4||size+base64.length>1024*1024)await flush();
     group.push({index:item.index,base64});size+=base64.length;
    }
    await flush();assertCurrent();
    if(missing.length){
     setBatchNotice(done+' of '+initial.total+' verified. '+missing.length+' remaining. Choose missing originals and resume. '+missing.slice(0,3).join(', '));return;
    }
    const result=await call('studio_commit_image_batch',ref);assertCurrent();
    if(result.batchId!==ref.batchId||result.registered!==request.rows.length||(!result.receipt?.readbackVerified&&!result.alreadyCommitted))throw Error('Registration readback unavailable. Resume to check.');
    const message='Registered '+result.registered+' originals with one authorization. Existing locks and edit preserved.';
    lastReceipt={...d.pin,studioRevision:result.receipt.revision,message};setBatchNotice(message);await api.reload(d);
   }catch(e){if(batchCurrent()&&id===epoch)setBatchNotice(e.message);}
   finally{if(id===epoch){batchRunning=false;drawBatch();}}
  }
  card.querySelector('[data-batch-confirm]')?.addEventListener('click',()=>registerBatch(false));
  card.querySelector('[data-batch-resume]')?.addEventListener('click',()=>registerBatch(true));
  async function playSegment(index){clearPlayer();const token=playEpoch,r=segmentPlan?.rows.find(x=>x.index===index),player=card.querySelector('[data-film-player]'),status=card.querySelector('[data-film-player-status]'),decoder=card.querySelector('[data-film-decoder]');if(!r?.receipt||!player||!status||!decoder)return;playerOwner=card;const current=()=>token===playEpoch&&key(api.snapshot())===key(d)&&card.isConnected&&api.view()==='Editor';player.onerror=null;player.onended=null;player.onplaying=null;player.pause();player.removeAttribute('src');player.hidden=true;decoder.hidden=true;decoder.replaceChildren();status.textContent='Checking segment bytes.';try{const chunks=[];let offset=0;const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');while(offset<r.receipt.bytes){const q=await call('studio_read_film_segment',{...segmentPlan.pin,index,offset,length:262144});if(!current())return;if(q.receipt.sha256!==r.receipt.sha256||q.offset!==offset||!q.bytes)throw Error('Segment playback range changed');const b=Uint8Array.from(atob(q.base64),c=>c.charCodeAt(0));if(b.length!==q.bytes||hex(await crypto.subtle.digest('SHA-256',b))!==q.rangeSha256)throw Error('Segment range verification failed');chunks.push(b);offset+=b.length;}if(offset!==r.receipt.bytes)throw Error('Segment length changed');const data=new Uint8Array(offset);let at=0;for(const b of chunks){data.set(b,at);at+=b.length;}if(hex(await crypto.subtle.digest('SHA-256',data))!==r.receipt.sha256)throw Error('Segment digest changed');if(!current())return;let fallbackStarted=false;const label='Verified segment '+index+' of '+segmentPlan.rows.length;const advance=()=>{if(current()&&segmentPlan?.rows.find(x=>x.index===index+1)?.receipt)void playSegment(index+1);else if(current())status.textContent=label+' · finished';};
     async function fallback(){if(fallbackStarted||!current())return;fallbackStarted=true;player.onerror=null;player.onended=null;player.onplaying=null;player.pause();player.removeAttribute('src');player.hidden=true;if(playerUrl){URL.revokeObjectURL(playerUrl);playerUrl=null;}decoder.hidden=false;status.textContent=label+' · opening native decoder';try{if(!api.decodeVideo)throw Error('Native decoder unavailable');const dispose=await api.decodeVideo(decoder,data,current,advance);if(!current()){dispose();return;}playerDispose=dispose;status.textContent=label+' · decoded first frame; press Play in the review player.';}catch(e){if(current()){decoder.hidden=true;status.textContent=label+' · playback unavailable: '+e.message+'. Prepare the verified export instead.';}}}
     player.onerror=()=>{void fallback()};player.onplaying=()=>{if(current()&&!fallbackStarted)status.textContent=label+' · playing';};player.onended=advance;playerUrl=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));player.src=playerUrl;player.hidden=false;status.textContent=label+' · loading playback';try{await player.play()}catch(e){if(!current()||fallbackStarted)return;if(player.error||e?.name==='NotSupportedError')await fallback();else status.textContent=label+' · press Play to continue';}}catch(e){if(current())status.textContent=e.message;}}
  card.querySelector('[data-film-join]')?.addEventListener('click',async event=>{const button=event.currentTarget,area=card.querySelector('[data-film-request]');button.disabled=true;try{const v=await call('studio_prepare_film_join',segmentPlan.pin);if(key(api.snapshot())!==key(d))return;if(!v.originalSegmentsReadbackVerified||v.join.source.fingerprint!==segmentPlan.fingerprint||!(/^[a-f0-9]{64}$/.test(v.joinFingerprint)))throw Error('Exact join plan could not be verified');area.textContent='All original segments verified. Prepare an editable Elara request for private full-film draft export. No automatic render or message send.';const t=document.createElement('textarea');t.rows=7;t.value='Export the current private film draft from the independently verified Studio join plan. Exact source pin '+JSON.stringify(segmentPlan.pin)+', joined plan SHA-256 '+v.joinFingerprint+', total frames '+v.join.totalFrames+' at 24 fps. Reopen each exact segment, verify bytes and full decode, join without changing picture frames, verify continuous exact audio sample count where applicable, save a private draft MP4 and independently verify Space readback. Do not approve the final film or change source, locks or timeline. Report any actual native export limitation.';area.append(t);t.focus();t.select();}catch(e){if(area)area.textContent=e.message;}finally{button.disabled=false;}});
  card.querySelectorAll('[data-film-play]').forEach(b=>b.addEventListener('click',()=>playSegment(Number(b.dataset.filmPlay))));
  card.querySelectorAll('[data-film-copy]').forEach(b=>b.addEventListener('click',()=>{const r=segmentPlan?.rows.find(x=>x.index===Number(b.dataset.filmCopy)),area=card.querySelector('[data-film-request]');if(!r||!area)return;area.textContent='Copy this editable segment review request into Elara. Nothing sent or rendered.';const t=document.createElement('textarea');t.rows=6;t.value='Prepare a private editorial preview of exact saved project '+d.pin.title+' (source rev '+d.pin.sourceRevision+'), timeline '+d.timeline.revision+', render-plan SHA-256 '+segmentPlan.fingerprint+', segment '+r.index+', global frames '+r.startFrame+'–'+r.endFrameExclusive+' exclusive at 24fps. Use only existing verified creator-locked media. Recheck the source and exact segment ranges, independently decode/hash actual output, and report a segment receipt. No new generation, source write, final approval or native attachment claim.';area.append(t);t.focus();t.select()}));update();
 }
 function leave(){clearPlayer();pending=null;repair=null;scenePreview=null;batchPreview=null;batchRef=null;batchFiles=new Map();batchNotice='';batchRunning=false;epoch++;busy=false;authorization=false;checkpoint=null;rows=null;chosen={};segmentPlan=null;notice='';}
 return {render,mount,leave};
}
