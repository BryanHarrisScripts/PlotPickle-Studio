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
 const $=s=>document.querySelector(s);let k='',block=2,rows=null,notice='',busy=false,authorization=false,chosen={},checkpoint=null,segmentPlan=null,seconds=75,lastReceipt=null,epoch=0;
 const call=async(name,args)=>{const h=api.host();if(!h?.callServerTool)throw Error('Native Studio connection unavailable');const r=await h.callServerTool({name,arguments:args});if(r.isError||!r.structuredContent)throw Error(r.content?.[0]?.text||'Exact Studio request failed');return r.structuredContent};
 const active=(d,id)=>key(api.snapshot())===key(d)&&api.view()==='Editor'&&id===epoch;
 function reset(d){if(key(d)===k)return;k=key(d);epoch++;rows=null;chosen={};authorization=false;checkpoint=null;segmentPlan=null;busy=false;notice='';if(d){const last=d.clips?.video?.at(-1)?.engineShot;block=Math.min(24,Math.ceil((last||1)/100)+1)}}
 function invalidate(){authorization=false;checkpoint=null;segmentPlan=null}
 function clips(){return Object.values(chosen).filter(x=>x.selected).sort((a,b)=>a.engineShot-b.engineShot).map(({engineShot,sha256,durationFrames})=>({engineShot,sha256,durationFrames}))}
 function valid(){const selected=clips();return rows&&selected.length>=1&&selected.length<=4&&selected.every(c=>Number.isSafeInteger(c.durationFrames)&&c.durationFrames>=1&&c.durationFrames<=7200)&&selected.reduce((n,c)=>n+c.durationFrames,0)<=rows.remainingFrames}
 function format(frames){return (frames/24).toFixed(2)+'s ('+frames+' frames)'}
 function render(d,view){
  if(view!=='Editor'||!d)return '';reset(d);const hasPicture=!!d.clips?.video?.length;
  const result=lastReceipt&&lastReceipt.projectId===d.pin.projectId&&lastReceipt.ppfSha256===d.pin.ppfSha256&&lastReceipt.studioRevision===d.pin.studioRevision?lastReceipt.message:'';
  let h='<article class="card pp-continue-film" data-continue-film><h2>Continue Film</h2><p class="dim">Keep your existing cut and sound. Select the next Block, review its exact creator-locked stills and append only the chosen timings. Same-Block editing remains below.</p><p role="status" data-film-notice>'+esc(notice||result||'Nothing changes until you confirm the selected append or history checkpoint.')+'</p>';
  if(hasPicture){h+='<label>Next Block <select data-film-block>'+Array.from({length:24},(_,i)=>'<option value="'+(i+1)+'" '+(block===i+1?'selected':'')+'>Block '+(i+1)+'</option>').join('')+'</select></label> <button type="button" data-film-action="check" '+(busy?'disabled':'')+'>Review next Block</button>';
   if(rows){h+='<p>Existing picture: '+format(rows.existingPictureFrames)+' · Blocks '+rows.existingBlocks.join(', ')+'</p>';
   if(rows.candidates.length)h+='<div class="pp-film-candidates">'+rows.candidates.map(c=>{const v=chosen[c.engineShot];return '<div class="pp-film-candidate"><label><input type="checkbox" data-film-selected="'+c.engineShot+'" '+(v?.selected?'checked':'')+' '+(!c.eligible||busy?'disabled':'')+'> Mini-block '+c.miniBlock+' · Shot '+c.shot+' · '+esc(c.label)+'</label><label>Hold (frames, 24 fps) <input type="number" min="1" max="7200" step="1" value="'+esc(v?.durationFrames??72)+'" data-film-duration="'+c.engineShot+'" '+(!c.eligible||busy?'disabled':'')+'></label><small>'+esc(c.eligible?'Exact creator-locked original':'Not eligible: '+(c.reason||'Approval unverified'))+'</small><details><summary>Original SHA-256</summary><code>'+esc(c.sha256)+'</code></details></div>'}).join('')+'</div>';
   else h+='<p>No later working-copy stills for this scope.</p>';
   h+='<p data-film-total></p><label><input type="checkbox" data-film-confirm '+(authorization?'checked':'')+' '+(!valid()||busy?'disabled':'')+'> I confirm these exact stills and durations only. Keep the previous picture and sound.</label><p><button type="button" data-film-action="append" '+(!authorization||!valid()||busy?'disabled':'')+'>Append selected stills</button></p>';
   }
  }else h+='<p>Assemble the first Block picture using the existing Editor workflow below before continuing across Blocks.</p>';
  h+='<details class="pp-film-checkpoint" '+(checkpoint?'open':'')+'><summary>Preserve edit history</summary><p>Only when needed, verify an immutable private checkpoint before continuing. Existing undo history is preserved; unrelated film boundaries cannot be silently undone.</p><button type="button" data-film-action="history" '+(busy?'disabled':'')+'>Check edit history</button>';
  if(checkpoint)h+='<p>'+checkpoint.entryCount+' saved undo entries ready for immutable archive. Current cut and approvals remain unchanged.</p><label><input type="checkbox" data-history-confirm> I confirm this exact private checkpoint.</label><button type="button" disabled data-film-action="checkpoint">Save verified checkpoint</button>';
  h+='</details>';
  if(hasPicture)h+='<details class="pp-film-segments" '+(segmentPlan?'open':'')+'><summary>Short segment preview plan</summary><p>Plan source-pinned ranges without rendering the whole movie. A plan is not a playable or attached segment.</p><label>Target length <select data-film-seconds>'+[30,60,75,90,120].map(n=>'<option value="'+n+'" '+(n===seconds?'selected':'')+'>'+n+' seconds</option>').join('')+'</select></label> <button type="button" data-film-action="segments" '+(busy?'disabled':'')+'>Plan exact segments</button>'+(segmentPlan?'<ol>'+segmentPlan.rows.map(r=>'<li>Segment '+r.index+' · '+format(r.startFrame)+' to '+format(r.endFrameExclusive)+' · '+format(r.frames)+' · planned, not rendered <button type="button" data-film-copy="'+r.index+'">Prepare review request</button></li>').join('')+'</ol><div data-film-request></div><p class="dim">Verified segment bytes, full decode, exact source/timing fingerprint and receipt are required before claiming playback. Multipart native attachment is not available.</p>':'')+'</details>';
  return h+'</article>';
 }
 async function perform(d,action,button){
  if(busy||key(api.snapshot())!==key(d)||api.view()!=='Editor')return;const id=++epoch;busy=true;button.disabled=true;const status=$('[data-film-notice]');if(status)status.textContent='Checking the current source and exact revision.';
  try{
   if(action==='check'){const r=await call('studio_check_continue_film_picture',{...pin(d),block});if(!active(d,id))return;if(!same(r.source,d)||r.source.block!==block)throw Error('Continuation source changed; re-open Editor');rows=r;chosen=Object.fromEntries(r.candidates.map(c=>[c.engineShot,{engineShot:c.engineShot,sha256:c.sha256,durationFrames:72,selected:false}]));authorization=false;notice='Review the exact stills and durations. No change saved.'}
   if(action==='append'){if(!authorization||!valid())throw Error('Confirm the exact selected stills first');const selected=clips(),r=await call('studio_continue_film_picture',{...pin(d),block,confirmed:true,clips:selected});if(!active(d,id))return;if(!r.receipt?.readbackVerified||r.receipt.nativePpfModified!==false||r.source.projectId!==d.pin.projectId||r.source.ppfSha256!==d.pin.ppfSha256||r.source.sourceRevision!==d.pin.sourceRevision||r.receipt.priorPictureFramesPreserved!==rows.existingPictureFrames||r.receipt.appendedFrames!==selected.reduce((n,c)=>n+c.durationFrames,0))throw Error('Saved append readback changed; reopen Editor');lastReceipt={...r.source,message:'Saved and reopened '+format(r.receipt.appendedFrames)+' of picture. Prior cut and sound preserved.'};await api.reload(d);return;}
   if(action==='history'){const r=await call('studio_check_history_checkpoint',pin(d));if(!active(d,id))return;if(r.source?.projectId!==d.pin.projectId||r.source.ppfSha256!==d.pin.ppfSha256||r.source.sourceRevision!==d.pin.sourceRevision||r.studioRevision!==d.pin.studioRevision||r.timelineRevision!==d.timeline.revision||!(/^[a-f0-9]{64}$/.test(r.fingerprint)))throw Error('Checkpoint source changed');checkpoint=r;notice='Private history checkpoint reviewed. No history moved.'}
   if(action==='checkpoint'){if(!checkpoint||!$('[data-history-confirm]')?.checked)throw Error('Confirm this exact checkpoint first');const r=await call('studio_checkpoint_history',{...pin(d),confirmed:true,fingerprint:checkpoint.fingerprint});if(!active(d,id))return;if(!r.receipt?.readbackVerified||r.receipt.historyPreserved!==true||r.receipt.archivedEntries!==checkpoint.entryCount||r.source.projectId!==d.pin.projectId||r.source.ppfSha256!==d.pin.ppfSha256)throw Error('Checkpoint readback changed');lastReceipt={...r.source,studioRevision:r.studioRevision,message:'Exact '+r.receipt.archivedEntries+' undo entries archived and reopened. Cut unchanged.'};await api.reload(d);return;}
   if(action==='segments'){const r=await call('studio_prepare_render',{});if(!active(d,id))return;if(r.studioRevision!==d.pin.studioRevision||r.plan?.projectId!==d.pin.projectId||r.plan.ppfSha256!==d.pin.ppfSha256||r.plan.sourceRevision!==d.pin.sourceRevision||r.plan.timelineRevision!==d.timeline.revision||r.plan.approval!=='editorial-draft-only'||!(/^[a-f0-9]{64}$/.test(r.fingerprint)))throw Error('Current render source changed');segmentPlan={fingerprint:r.fingerprint,rows:planner(r.plan,seconds)};notice='Segment ranges planned. No media rendered or attached.'}
  }catch(e){if(active(d,id)){notice=e.message;authorization=false;checkpoint=null;segmentPlan=null;if(action==='append'||action==='check'){rows=null;chosen={}}}}
  finally{if(active(d,id)){busy=false;api.render()}}
 }
 function mount(d,view){
  if(view!=='Editor'||!d)return;reset(d);const card=$('[data-continue-film]');if(!card)return;
  const update=()=>{const selected=clips(),total=selected.reduce((n,c)=>n+(Number.isSafeInteger(c.durationFrames)?c.durationFrames:0),0),text=card.querySelector('[data-film-total]'),confirm=card.querySelector('[data-film-confirm]'),append=card.querySelector('[data-film-action="append"]');if(text)text.textContent=selected.length+' selected · '+format(total)+' additional · '+format((rows?.existingPictureFrames||0)+total)+' total';if(confirm){confirm.checked=authorization;confirm.disabled=!valid()||busy}if(append)append.disabled=!valid()||!authorization||busy};
  card.querySelector('[data-film-block]')?.addEventListener('change',e=>{block=Number(e.target.value);rows=null;chosen={};invalidate();api.render()});
  card.querySelectorAll('[data-film-selected],[data-film-duration]').forEach(el=>el.addEventListener('input',()=>{const n=Number(el.dataset.filmSelected??el.dataset.filmDuration),r=chosen[n];if(!r)return;if(el.type==='checkbox')r.selected=el.checked;else r.durationFrames=el.valueAsNumber;authorization=false;update()}));
  card.querySelector('[data-film-confirm]')?.addEventListener('change',e=>{authorization=e.target.checked;update()});
  card.querySelector('[data-history-confirm]')?.addEventListener('change',e=>{card.querySelector('[data-film-action="checkpoint"]').disabled=!e.target.checked||busy});
  card.querySelector('[data-film-seconds]')?.addEventListener('change',e=>{seconds=Number(e.target.value);segmentPlan=null;api.render()});
  card.querySelectorAll('[data-film-action]').forEach(b=>b.addEventListener('click',()=>perform(d,b.dataset.filmAction,b)));
  card.querySelectorAll('[data-film-copy]').forEach(b=>b.addEventListener('click',()=>{const r=segmentPlan?.rows.find(x=>x.index===Number(b.dataset.filmCopy)),area=card.querySelector('[data-film-request]');if(!r||!area)return;area.textContent='Copy this editable segment review request into Elara. Nothing sent or rendered.';const t=document.createElement('textarea');t.rows=6;t.value='Prepare a private editorial preview of exact saved project '+d.pin.title+' (source rev '+d.pin.sourceRevision+'), timeline '+d.timeline.revision+', render-plan SHA-256 '+segmentPlan.fingerprint+', segment '+r.index+', global frames '+r.startFrame+'–'+r.endFrameExclusive+' exclusive at 24fps. Use only existing verified creator-locked media. Recheck the source and exact segment ranges, independently decode/hash actual output, and report a segment receipt. No new generation, source write, final approval or native attachment claim.';area.append(t);t.focus();t.select()}));update();
 }
 function leave(){epoch++;busy=false;authorization=false;checkpoint=null;rows=null;chosen={};segmentPlan=null;notice='';}
 return {render,mount,leave};
}
