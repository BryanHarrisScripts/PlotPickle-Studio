// Private synthetic fixture controls only. Explicit creator test action, no real project writes.
export function installLongfilmControls(getHost,openLibrary,fixture,build) {
 const box=document.createElement('details');box.id='longfilm-private-test';box.style.cssText='margin:6px 12px;padding:10px 14px;border:1px solid #698a7a;border-radius:12px;font:14px/1.5 system-ui';
 box.innerHTML='<summary style="cursor:pointer"><strong>Private 30-minute synthetic QA</strong> · '+build+'</summary><p>Only the exact fictional source and three generated test colours. No real stories. The original 8:45 Paper Film fixture is separate.</p><button type="button" data-qa-prepare>Prepare or resume 30-minute test</button> <button type="button" data-qa-status>Check saved status</button> <button type="button" data-qa-attach>Attach 24 verified test segments</button> <button type="button" data-qa-join>Verify exact segment join plan</button><p role="status" data-qa-text>No test action requested.</p><details><summary>Receipt</summary><pre data-qa-output style="white-space:pre-wrap;max-height:20em;overflow:auto"></pre></details>';
 document.body.prepend(box);
 const q=s=>box.querySelector(s),note=t=>q('[data-qa-text]').textContent=t,show=v=>q('[data-qa-output]').textContent=JSON.stringify(v,null,2);
 function require(ok,msg){if(!ok)throw Error(msg)}
 const call=async(name,args={})=>{
  const h=getHost();require(h?.callServerTool,'Wait for native host.');
  const r=await h.callServerTool({name,arguments:args});require(!r?.isError&&r?.structuredContent,r?.content?.[0]?.text||'Private host call unavailable');
  return r.structuredContent;
 };
 let busy=false;
 function on(sel,fn){q(sel).addEventListener('click',async()=>{if(busy)return;busy=true;const bs=[...box.querySelectorAll('button')];bs.forEach(b=>b.disabled=true);try{await fn()}catch(e){note('Stopped safely: '+e.message+' Exact completed steps remain resumable.')}finally{busy=false;bs.forEach(b=>b.disabled=false)}})}
 function report(s){show(s);note(s.phase+' · '+s.registered+' registered · '+s.locked+' locked · '+s.placed+' placed · '+s.frames+' frames'+(s.staged===undefined?'':' · '+s.staged+'/'+s.batchSize+' staged in current batch'))}
 on('[data-qa-prepare]',async()=>{let s;for(let i=0;i<100;i++){note('Checking exact saved fixture, step '+(i+1));s=await call('qa317_prepare_fixture_step',{confirmed:true});report(s);if(s.done){await openLibrary();return}}throw Error('Bounded setup paused; resume when ready.')});
 on('[data-qa-status]',async()=>report(await call('qa317_review_fixture')));
 on('[data-qa-attach]',async()=>{let status=await call('qa317_verify_fixture_plan');require(status.totalFrames===43200&&status.segments.length===24,'Exact complete source-linked plan required.');for(const s of status.segments){if(s.attached){note('Segment '+s.index+' already attached to exact verified plan.');continue}note('Checking and attaching exact segment '+s.index+'/24.');const r=await call('qa317_attach_fixture_segment',{index:s.index,confirmed:true});require(r.originalBytesVerified&&r.rangeReadbackVerified&&r.sha256===fixture.segments[s.index-1].sha256,'Original segment not verified');show(r)}note('All 24 original test segment attachments completed. Verify join before export.');});
 on('[data-qa-join]',async()=>{const p=await call('qa317_verify_fixture_plan');require(p.segments.every(s=>s.attached),'Finish all exact attachments first.');const r=await call('studio_prepare_film_join',p.pin);require(r.originalSegmentsReadbackVerified&&r.join.totalFrames===43200,'Exact native join plan incomplete.');show(r);note('Verified 30-minute native segment join plan, 24 attached original segments. Joined MP4 is separate until independently rendered and decoded.')});
}
