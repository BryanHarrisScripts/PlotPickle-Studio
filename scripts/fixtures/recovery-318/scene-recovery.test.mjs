import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {inspect,placements,batchArgs} from './fixture-steps.mjs';

const enabled=!!(process.env.QA318_HOST&&process.env.QA318_MAP&&process.env.QA318_CACHE);
const run=enabled?test:test.skip;
const {data,advance,approve,openSnapshot,rig,restore,owner,stateKey,lockKey,storage}=enabled?await import('./host-rig.mjs'):{};
const key=(b,suffix)=>[...b.rows.keys()].find(k=>k.includes('/scene-save/v1/')&&k.endsWith('/'+suffix+'.json'));
const entry=(b,f)=>b.json(key(b,f)).data;
const ref=b=>{const {pin,planId}=entry(b,'approved');return {...pin,planId}};
const stop=()=>{throw Error('Synthetic loss of reply')};
const later=(b,h,target)=>{
 b.hooks[h]=k=>{if(k.endsWith(target))stop()};
};
const noReply=async promise=>assert.rejects(promise,/Synthetic loss of reply|request interrupted|unexpected|failed/i);
function age(b,hours=7){
 const x=b.json(lockKey);x.at=new Date(Date.now()-hours*3600000).toISOString();b.replace(lockKey,x);
}
function legacy(b,operation='studio_commit_cloud_scene_pass'){
 b.replace(lockKey,{id:crypto.randomUUID(),at:new Date(Date.now()-7*3600000).toISOString(),operation});
}
const hash=x=>createHash('sha256').update(x).digest('hex');
const finish=(call,r)=>call('studio_finish_scene_save',r);
const progress=(call,r)=>call('studio_scene_save_status',r);
const review=(call,r)=>call('studio_review_scene_recovery',r);
const repair=(call,r,p)=>call('studio_recover_scene_save',{...r,confirmed:true,repairId:p.repairId});
async function complete(call,r){
 const old=await progress(call,r),out=await finish(call,r);
 assert.equal(out.stage,'committed');assert.equal(out.receipt.readbackVerified,true);
 assert.equal(out.receipt.alreadyCommitted,old.stage!=='ready');
 const state=await call('studio_get_state'),report=inspect(data,state);
 assert.equal(report.placed,113);assert.equal(report.sound,38);assert.equal(report.locks,151);
 assert.equal(report.frames,12600);assert.equal(report.revision,r.expectedRevision+1);
 assert.equal(report.timeline,r.expectedTimelineRevision+1);
 const again=await finish(call,r);assert.equal(again.receipt.alreadyCommitted,true);
 assert.equal(again.mediaDigest,out.mediaDigest);assert.deepEqual(await call('studio_get_state'),state);
 return out;
}
run('unlocked anchor allows sound preparation but never approval or placement',async()=>{
 const {call,bucket:b}=openSnapshot('unlocked'),s=b.json(stateKey);
 assert.equal(s.audioAssets.length,38);assert.equal(Object.keys(s.reviews).length,0);
 const a=s.audioAssets[0];
 const base={expectedRevision:s.revision,ppfSha256:s.project.ppfSha256,audioAssetId:a.id,mediaSha256:a.sha256};
 for(const operation of ['lock-audio','attach-audio'])await assert.rejects(call('studio_apply_action',{...base,operation}),/lock/i);
 assert.deepEqual(b.json(stateKey),s);
});
run('every registered address is checked separately in native projection before assembly',async()=>{
 const {call,bucket:b}=openSnapshot('registered');
 const args={...data.plan.pin,expectedRevision:2},r=await call('studio_native_workspace',args);
 assert.equal(r.workspace.shots.length,113);
 assert.equal(b.log.filter(e=>e.op==='get'&&e.key.includes('/media/')).length,0);
 const s=b.json(stateKey);s.shots[89].address.shot=4;b.replace(stateKey,s);
 await assert.rejects(call('studio_native_workspace',args));
});
run('preview is read only, bounded and scoped to actor, source, exact timing and sound',async()=>{
 const {call,bucket:b}=openSnapshot(),s=b.json(stateKey),args=placements(data,s),prev=await call('studio_plan_scene_save',args);
 assert.equal(prev.originalsVerificationPending,true);assert.equal(prev.pictures.length,112);assert.equal(prev.audio.length,37);
 assert.equal(prev.totalFrames,12600);assert.equal(prev.requiresConfirmation,true);
 assert.equal(b.log.some(x=>x.op==='beforePut'||x.op==='get'&&/\/(audio|media)\//.test(x.key)),false);
 const authorized={...args,planId:prev.planId,confirmed:true};
 for(const patch of [{confirmed:false},{planId:'9'.repeat(64)},{expectedRevision:45},{sourceRevision:1},
   {ppfSha256:'a'.repeat(64)},{expectedTimelineRevision:4},{audio:[]},{clips:[{...args.clips[0],durationFrames:13}]},
   {account:'owner'},{verified:true},{draft:{}},{clips:args.clips.map(x=>({...x,locked:true}))}]){
  await assert.rejects(call('studio_authorize_scene_save',{...authorized,...patch}));
 }
 await assert.rejects(call('studio_plan_scene_save',args,null));
 await assert.rejects(call('studio_finish_scene_save',prev.ref));
 assert.deepEqual(b.json(stateKey),s);assert.equal(key(b,'approved'),undefined);
});
for(const phase of ['beforePut','afterPut'])run('approval reply lost '+phase+' never edits Studio; exact replay recovers one approval',async()=>{
 const {call,bucket:b}=openSnapshot(),p=placements(data,b.json(stateKey)),prev=await call('studio_plan_scene_save',p);
 const args={...p,confirmed:true,planId:prev.planId},prior=b.val(stateKey);
 later(b,phase,'/approved.json');
 await noReply(call('studio_authorize_scene_save',args));b.hooks={};
 const observed=await call('studio_find_scene_save',inspect(data,b.json(stateKey)).scope);
 assert.equal(observed.stage,phase==='beforePut'?'none':'verifying');
 const ok=await call('studio_authorize_scene_save',args),saved=b.val(key(b,'approved'));
 assert.equal(ok.verified,0);assert.equal(saved,b.val(key(b,'approved')));
 assert.deepEqual(await call('studio_authorize_scene_save',args),ok);
 await assert.rejects(call('studio_authorize_scene_save',{...args,audio:[]}));
 assert.equal(b.val(stateKey),prior);assert.equal(b.val(key(b,'approved')),saved);
});
for(const phase of ['beforePut','afterPut'])run('bounded verification reply lost '+phase+' resumes at first missing original',async()=>{
 const {call,bucket:b}=openSnapshot('approved'),r=ref(b),prior=b.val(stateKey);
 later(b,phase,'/proofs.json');await noReply(call('studio_advance_scene_save',r));b.hooks={};
 const count=phase==='beforePut'?0:2;
 assert.equal((await progress(call,r)).verified,count);
 b.log=[];const next=await call('studio_advance_scene_save',r);
 assert.equal(next.verified,count+2);assert.equal(next.checkedThisStep,2);assert.ok(next.bytesThisStep<=6*1024*1024);
 assert.deepEqual(b.log.filter(e=>e.op==='get'&&e.key.includes('/media/')).map(e=>e.key.split('/').pop().slice(0,64)),
  data.plan.images.slice(count,count+2).map(i=>i.row.sha256));
 await assert.rejects(finish(call,r),/originals/i);assert.equal(b.val(stateKey),prior);assert.ok(!b.rows.has(lockKey));
});
run('approval and proof envelopes cannot cross accounts, be supplied by caller, or survive body tampering',async()=>{
 for(const file of ['approved','proofs','receipt']){
  const {call,bucket:b}=openSnapshot(file==='receipt'?'committed':'ready'),r=ref(b),k=key(b,file),doc=b.json(k);
  assert.ok(k.includes('/'+owner+'/'));const prev=b.val(stateKey);
  await assert.rejects(call('studio_finish_scene_save',r,'unrelated-account'));
  await assert.rejects(call('studio_advance_scene_save',{...r,proofs:[]}));
  doc.data.stage='forged';b.replace(k,doc);await assert.rejects(finish(call,r));
  assert.equal(b.val(stateKey),prev);
 }
 const {bucket:b}=openSnapshot('ready'),r=ref(b);
 for(const [k,v] of [...b.rows])b.rows.set(k.replace('/'+owner+'/','/stranger/'),v);
 await assert.rejects(rig(b,'stranger').call('studio_finish_scene_save',r),/foreign|approval/);
});
run('unchanged approval cannot be replayed against another Studio, source, review or timeline',async()=>{
 for(const mutate of [
  s=>s.revision++,s=>s.timeline.revision++,s=>s.project.sourceRevision++,s=>s.project.ppfSha256='f'.repeat(64),
  s=>s.project.id+='x',s=>s.sourceDocument+=' ',s=>s.shots[99].passageIds=['wrong'],
  s=>s.shots[111].address.shot--,s=>s.reviews['image:1'].locked=false,s=>s.timeline.tracks.dialogue[0].gainDb=-8,
  s=>s.systemRecords={deletionStatus:'pending'}]){
  const {call,bucket:b}=openSnapshot('ready'),r=ref(b),s=b.json(stateKey);mutate(s);b.replace(stateKey,s);
  await assert.rejects(finish(call,r));await assert.rejects(progress(call,r));assert.deepEqual(b.json(stateKey),s);
 }
});
run('tampered PNG and WAV originals cannot use the old proofs; only changed files may be rechecked',async()=>{
 for(const kind of ['media','audio']){
  const {call,bucket:b}=openSnapshot('ready'),r=ref(b),k=[...b.rows.keys()].find(s=>s.includes('/'+kind+'/'));
  const prior=b.val(k),obj=JSON.parse(prior),field=kind==='media'?'dataUrl':'base64',i=151;
  obj[field]=obj[field].slice(0,i)+(obj[field][i]==='Q'?'R':'Q')+obj[field].slice(i+1);b.replace(k,obj);
  await assert.rejects(finish(call,r),/originals/);assert.equal((await progress(call,r)).verified,150);
  await assert.rejects(call('studio_advance_scene_save',r),/SHA|identity|data/);
  b.replace(k,prior);const renewed=await call('studio_advance_scene_save',r);
  assert.equal(renewed.verified,151);assert.equal(renewed.checkedThisStep,1);
  assert.equal((await progress(call,r)).stage,'ready');
 }
});
run('same ETag, new immutable version and missing ETag both invalidate a receipt',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b),k=[...b.rows.keys()].find(k=>k.includes('/media/'));
 const raw=b.val(k);b.replace(k,raw);
 await assert.rejects(finish(call,r),/originals/);
 assert.equal((await call('studio_advance_scene_save',r)).checkedThisStep,1);
 b.rows.set(k,{...b.rows.get(k),etag:null});await assert.rejects(finish(call,r),/version/);
});
for(const [phase,suffix,applied,receipt] of [
 ['beforePut','write-lock.json',false,false],['afterPut','write-lock.json',false,false],
 ['beforePut','third-bell.json',false,false],['afterPut','third-bell.json',true,false],
 ['beforePut','receipt.json',true,false],['afterPut','receipt.json',true,true],
 ['beforeDelete','write-lock.json',true,true],['afterDelete','write-lock.json',true,true]
])run('interruption '+phase+' '+suffix+': reopen, reconcile once, no duplicate clips or sound',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b),initial=b.val(stateKey);
 later(b,phase,suffix);await noReply(finish(call,r));b.hooks={};
 assert.equal(b.val(stateKey)!==initial,applied);
 const seen=await progress(call,r);
 assert.equal(seen.stage,receipt?'committed':applied?'readback-required':'ready');
 assert.equal((await call('studio_find_scene_save',seen.source)).stage,seen.stage);
 const prior=receipt?b.val(key(b,'receipt')):null;
 if(b.rows.has(lockKey)){
  const held=b.val(lockKey);await assert.rejects(review(call,r),/Active/);assert.equal(b.val(lockKey),held);
  age(b);const p=await review(call,r);assert.equal(p.disposition,applied?'confirm-readback':'resume-approved');
  await repair(call,r,p);
 }
 await complete(call,r);
 if(prior)assert.equal(b.val(key(b,'receipt')),prior);
 assert.equal(b.log.filter(x=>x.op==='afterPut'&&x.key===stateKey).length,1);
 assert.equal(b.log.filter(x=>x.op==='get'&&/\/(media|audio)\//.test(x.key)).length,0);
});
run('active structured writer blocks all takeover even after process loss; exact aged resume works once',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b),before=b.val(stateKey);
 later(b,'afterPut','write-lock.json');await noReply(finish(call,r));b.hooks={};
 assert.ok(b.rows.has(lockKey));age(b,5.99);
 const held=b.val(lockKey);
 await assert.rejects(review(call,r));await assert.rejects(finish(call,r));
 assert.equal(b.val(lockKey),held);assert.equal(b.val(stateKey),before);
 age(b);const p=await review(call,r);assert.equal(p.disposition,'resume-approved');
 await assert.rejects(repair(call,r,{repairId:'8'.repeat(64)}));
 await assert.rejects(call('studio_recover_scene_save',{...r,repairId:p.repairId,confirmed:false}));
 const saved=await repair(call,r,p);assert.equal(saved.receipt.alreadyCommitted,false);assert.ok(!b.rows.has(lockKey));
 await assert.rejects(repair(call,r,p));await complete(call,r);
});
run('interruption between state save and receipt with abandoned write fence requires exact readback only',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b);
 later(b,'afterPut','third-bell.json');later(b,'beforeDelete','write-lock.json');
 await noReply(finish(call,r));b.hooks={};const prior=b.val(stateKey);
 assert.equal((await progress(call,r)).stage,'readback-required');await assert.rejects(finish(call,r));
 age(b);const p=await review(call,r);assert.equal(p.disposition,'confirm-readback');
 const out=await repair(call,r,p);assert.equal(out.receipt.alreadyCommitted,true);
 assert.equal(b.val(stateKey),prior);assert.ok(!b.rows.has(lockKey));await complete(call,r);
});
run('legacy fence never implies old success, requires safe age and separate reconciliation',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b),before=b.val(stateKey);
 legacy(b);age(b,0.1);await assert.rejects(review(call,r));await assert.rejects(finish(call,r));
 age(b);const p=await review(call,r);
 assert.equal(p.disposition,'reconcile-only');assert.equal(p.originalOperationInferred,false);
 assert.equal(p.currentFrames,112);assert.equal(p.targetFrames,12600);
 const status=await repair(call,r,p);
 assert.equal(status.stage,'reconciled');assert.equal(b.val(stateKey),before);
 assert.ok(!b.rows.has(lockKey));assert.equal(key(b,'receipt'),undefined);
 await complete(call,r);
});
run('unknown, deletion, future and malformed fences are never cleared',async()=>{
 for(const patch of [{operation:'studio_delete_system_records'},{operation:'unrecognized'},
   {id:'unknown'},{at:'invalid'},{at:new Date(Date.now()+10000).toISOString()},{source:'ambiguous'}]){
  const {call,bucket:b}=openSnapshot('ready'),r=ref(b);legacy(b);b.replace(lockKey,{...b.json(lockKey),...patch});
  const prior=b.val(lockKey);await assert.rejects(review(call,r));await assert.rejects(finish(call,r));assert.equal(b.val(lockKey),prior);
 }
});
run('structured lock metadata must match account, operation, source, revisions, proof and target',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b);later(b,'afterPut','write-lock.json');
 await noReply(finish(call,r));b.hooks={};age(b);const lock=b.json(lockKey);
 for(const field of ['account','operation','planId','before','target','fingerprint','mediaDigest','pin','etag']){
  b.replace(lockKey,{...lock,[field]:'foreign'});const prior=b.val(lockKey);
  await assert.rejects(review(call,r));assert.equal(b.val(lockKey),prior);
 }
});
run('stale repair cannot steal a replacement writer between review and compare-and-swap',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b);legacy(b);
 const p=await review(call,r),replacement={id:crypto.randomUUID(),at:new Date().toISOString(),operation:'studio_apply_action'};
 b.hooks.beforePut=k=>{if(k===lockKey)b.replace(k,replacement)};
 await assert.rejects(repair(call,r,p));assert.deepEqual(b.json(lockKey),replacement);
 assert.equal(b.json(stateKey).revision,r.expectedRevision);
});
run('newer writer or changed source cannot be released or overwritten after acquisition',async()=>{
 for(const changed of ['lock','source','media']){
  const {call,bucket:b}=openSnapshot('ready'),r=ref(b);
  const replacement={id:crypto.randomUUID(),at:new Date().toISOString(),operation:'studio_apply_action'};
  b.hooks.afterPut=k=>{
   if(k!==lockKey)return;
   if(changed==='lock')b.replace(lockKey,replacement);
   if(changed==='source'){const s=b.json(stateKey);s.revision+=2;b.replace(stateKey,s)}
   if(changed==='media'){const m=[...b.rows.keys()].find(x=>x.includes('/media/'));b.replace(m,b.val(m))}
  };
  await assert.rejects(finish(call,r));
  if(changed==='lock')assert.deepEqual(b.json(lockKey),replacement);
  assert.equal(b.json(stateKey).timeline.tracks.video.length,1);
 }
});
run('concurrent approved retries result in one guarded commit, one immutable receipt',async()=>{
 const {call,bucket:b}=openSnapshot('ready'),r=ref(b);
 const outcomes=await Promise.allSettled([finish(call,r),finish(call,r),finish(call,r)]);
 assert.ok(outcomes.some(x=>x.status==='fulfilled'));
 await complete(call,r);assert.equal(b.log.filter(x=>x.op==='afterPut'&&x.key===stateKey).length,1);
});
run('committed projection, preparation, segment plan and exact retry avoid original reads',async()=>{
 const {call,bucket:b}=openSnapshot('committed'),r=ref(b);
 const x=await complete(call,r);assert.equal(x.verifiedBytes,342049918);
 const prepared=await call('studio_prepare_render');
 const a={...data.plan.pin,expectedTimelineRevision:prepared.plan.timelineRevision,fingerprint:prepared.fingerprint,seconds:75};
 const segments=await call('studio_plan_film_segment',a);
 assert.equal(segments.segments.length,7);assert.ok(segments.segments.every(x=>x.frames===1800));
 const workspace=await call('studio_native_workspace',{...data.plan.pin,expectedRevision:prepared.studioRevision});
 assert.equal(workspace.workspace.shots.length,113);
 assert.equal(b.log.filter(x=>x.op==='get'&&/\/(media|audio)\//.test(x.key)).length,0);
 const k=[...b.rows.keys()].find(k=>k.includes('/audio/'));b.replace(k,b.val(k));
 for(const [name,args] of [['studio_prepare_render',{}],['studio_plan_film_segment',a],['studio_finish_scene_save',r],
   ['studio_native_workspace',{...data.plan.pin,expectedRevision:prepared.studioRevision}]])await assert.rejects(call(name,args));
});
run('all committed picture addresses and sound locks checked even on metadata-only power paths',async()=>{
 for(const mutate of [
  s=>{s.reviews['image:113'].flag='changed'},s=>{s.shots[99].address.block++},
  s=>{s.reviews['audio:'+s.audioAssets.at(-1).id].locked=false},s=>{s.timeline.tracks.foley.at(-1).gainDb=1},
  s=>{s.shots[3].passageIds=['wrong']},s=>{s.timeline.tracks.video[1].sourceShot.localShot++},
  s=>{s.sourceDocument+=' '}]){
  const {call,bucket:b}=openSnapshot('committed'),s=b.json(stateKey);
  mutate(s);b.replace(stateKey,s);await assert.rejects(call('studio_prepare_render'));
 }
});
run('101 pictures to 113: second approval reuses only exact version proofs and preserves previous clips',async()=>{
 const g=openSnapshot(),{bucket:b,call}=g;
 const first=await approve(g,101),p=await advance(g,first.ref);
 assert.equal(p.total,135);await finish(call,first.ref);
 const mid=await call('studio_get_state'),report=inspect(data,mid);
 assert.equal(report.frames,11268);assert.equal(report.placed,101);assert.equal(report.sound,34);
 b.log=[];
 const last=await approve(g);assert.equal(last.next.verified,135);assert.equal(last.next.reused,135);
 await advance(g,last.ref);await complete(call,last.ref);
 const s=await call('studio_get_state');assert.deepEqual(s.timeline.tracks.video.slice(0,101),mid.timeline.tracks.video);
 for(const l of ['dialogue','action','foley','ambience','music'])assert.deepEqual(s.timeline.tracks[l].slice(0,mid.timeline.tracks[l].length),mid.timeline.tracks[l]);
 assert.equal(b.log.filter(x=>x.op==='get'&&/\/(audio|media)\//.test(x.key)).length,16);
});
