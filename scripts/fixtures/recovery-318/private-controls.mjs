// Serialized into the private QA resource only. Nothing runs on open.
export function installRecoveryControls(getHost,library,metrics,build){
 const box=document.createElement('details');box.id='qa318';box.open=true;
 box.style.cssText='position:relative;z-index:2;margin:6px 12px;padding:8px 12px;border:1px solid #728676;border-radius:12px;font:14px/1.5 system-ui;max-height:44vh;overflow:auto';
 box.innerHTML='<summary style="cursor:pointer"><strong>3.0.18 · Private QA</strong> · Fictional Large Originals · '+build+'</summary>'+
 '<p>113 distinct pictures · 38 sounds · 8:45 at 24 fps. Only this synthetic test is available. No real stories.</p>'+
 '<div style="display:flex;gap:6px;flex-wrap:wrap"><button data-id="status">Check test</button><button data-id="prepare">Register test set and prepare opening</button>'+
 '<button data-id="review">Review fictional Scene Pass</button><button data-id="start">Approve reviewed pass and pause</button>'+
 '<button data-id="library">Open test Library</button><button data-id="attach">Attach and verify seven test segments</button>'+
 '<button data-id="join">Show verified join plan</button><button data-id="retry">Check exact retry</button></div>'+
 '<p role="status" data-status>Nothing started. Registering creates an isolated fictional test, prepares 38 unlocked sounds and places only shot 1 with its first sound.</p>'+
 '<details><summary>Original file picker check</summary><label>Read synthetic plan.json only <input id="qa318-input" type="file" accept="application/json,.json"></label><p data-picked>No upload. Checksum only.</p></details>'+
 '<details class="qa318-evidence"><summary>Test evidence</summary><pre data-report style="white-space:pre-wrap;overflow-wrap:anywhere;user-select:text"></pre></details>';
 document.body.prepend(box);
 const q=s=>box.querySelector(s),note=t=>q('[data-status]').textContent=t,show=o=>q('[data-report]').textContent=JSON.stringify(o);
 const showMetrics=()=>Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,[v.n,v.max,v.total,v.fail]]));
 const expect=(v,m='Host verification failed')=>{if(!v)throw Error(m)};
 const call=async(n,a={})=>{
  const host=getHost();expect(host?.callServerTool,'Native host not connected yet.');
  const r=await host.callServerTool({name:'qa318_'+n,arguments:a});
  expect(!r?.isError&&r?.structuredContent,r?.content?.[0]?.text||'Native host did not confirm this request');
  return r.structuredContent;
 };
 const summary=v=>v.phase+' · Studio r'+v.revision+' · '+v.registered+' registered · '+(v.prepared??0)+' sounds · '+v.placed+' placed · '+v.frames+' frames'+
  (v.progress?' · '+v.progress.stage+' · '+(v.progress.verified??0)+' verified':'');
 const report=v=>{note(summary(v));show({state:v,requests:showMetrics()})};
 let busy=false,preview=null;
 const on=(name,fn)=>q('[data-id="'+name+'"]').addEventListener('click',async()=>{
  if(busy)return;busy=true;
  const buttons=box.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  try{await fn()}catch(e){note('Stopped · '+e.message+' · Check test to reopen the current result.');show({message:e.message,requests:showMetrics()})}
  finally{busy=false;buttons.forEach(b=>b.disabled=false)}
 });
 on('status',async()=>report(await call('review_fixture')));
 on('prepare',async()=>{
  const t=Date.now();let s=await call('review_fixture'),count=0;
  while(!['scene','complete'].includes(s.phase)&&count<170){
   note('Preparing · '+(s.next??s.registered)+'/113 pictures · '+(s.prepared??0)+'/38 sounds · '+count+' checks');
   s=await call('prepare_step',{confirmed:true,batchId:s.batchId??'',next:s.next??-1});
   count++;
   show({state:s,steps:count,elapsedMs:Date.now()-t,requests:showMetrics()});
  }
  expect(s.placed>=1&&s.prepared===38&&s.registered===113);
  note(summary(s)+' · Ready to review · '+Math.round((Date.now()-t)/1000)+' s');preview=null;
 });
 on('review',async()=>{
  const p=await call('review_scene');
  expect(p.pictures.length===112&&p.audio.length===37&&p.priorPictureFrames===112&&p.totalFrames===12600&&p.originalsVerificationPending);
  preview=p;show(p);
  note('Review · keep shot 1 and sound · add shots 2–113 and 37 sounds · 12,600 frames · Studio r44 · timeline r2. Exact pins and timings in Test evidence. Original checks pending.');
 });
 on('start',async()=>{
  expect(preview,'Review the exact fictional plan first.');
  const p=await call('approve_scene',{confirmed:true,planId:preview.planId});
  let step=p;
  for(let i=0;i<2&&step.stage==='verifying';i++)step=await call('advance_scene_save',p.ref);
  show({step,requests:showMetrics()});preview=null;
  note('Paused after '+step.verified+'/'+step.total+' originals. Reopen test Library → Editor → Check last save. No picture or sound added yet.');
 });
 on('library',async()=>{await library();box.open=false;});
 on('attach',async()=>{
  const rows=[];let fingerprint=null;
  for(let index=1;index<=7;index++){
   note('Checking segment '+index+' of 7 against the original render and exact sound cues.');
   const r=await call('attach_checked',{index,confirmed:true});
   expect(r.rangeReadbackVerified===true&&r.frames===1800&&r.parts===3&&(!fingerprint||r.fingerprint===fingerprint));
   rows.push(r);fingerprint=r.fingerprint;show({rows,requests:showMetrics()});
  }
  note('7 segments · 12,600 frames · 21 verified ranges. Use Editor → Film playback by chapter.');
 });
 on('join',async()=>{
  const out=await call('check_join');expect(out.originalSegmentsReadbackVerified&&!out.joinedExportVerified);
  note('Exact join plan · '+out.joinFingerprint+' · 12,600 frames. No joined file is implied.');
  show(out);q('.qa318-evidence').open=true;
 });
 on('retry',async()=>{
  const a=await call('review_fixture');
  expect(a.progress?.stage==='committed','Finish the exact pass first.');
  const retry=await call('finish_scene_save',a.progress.ref),b=await call('review_fixture');
  expect(retry.receipt?.alreadyCommitted&&retry.mediaDigest===a.progress.mediaDigest&&a.revision===b.revision&&a.timeline===b.timeline&&
    b.frames===12600&&b.sound===38&&b.locks===151&&b.placed===113,'Reopened cut did not match');
  note('Exact retry verified · Studio r'+b.revision+' · timeline r'+b.timeline+' · 113 pictures · 38 sounds · 151 locks · 12,600 frames.');
  show({before:a,after:b,retry,requests:showMetrics()});
 });
 q('#qa318-input').addEventListener('change',async e=>{
  const f=e.currentTarget.files?.[0],result=q('[data-picked]');e.currentTarget.value='';
  if(!f||f.name!=='plan.json'||f.size>150000){result.textContent='Select only the synthetic plan.json';return}
  const sum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
  result.textContent=sum==='bda44af8e00f5eca21b04d4e1ad3636cb937744c672d6bb4e4ce4f2c399d8f10'?'Local file matched · '+sum:'Incorrect fixture. No upload.';
 });
}
