import {data,rig,seed,approve,advance,openSnapshot,stats,storage,snapshot} from './host-rig.mjs';
import {writeFileSync} from 'node:fs';
import {inspect} from './fixture-steps.mjs';
import assert from 'node:assert/strict';
const r=process.argv[2]?openSnapshot(process.argv[2]):rig(),{call,bucket}=r;
try{
 if(!process.argv[2]||process.argv[2]==='registered'||process.argv[2]==='unlocked')await seed(r);
 const state=await call('studio_get_state'),before=inspect(data,state);
 console.log('opening',before.revision,before.frames,before.prepared,before.locks);
 const {ref,next}=await approve(r);console.log('approved',next.stage,next.total);
 snapshot(bucket,'approved');
 let p=next;
 while(p.stage==='verifying'){
  p=await call('studio_advance_scene_save',ref);
  if(p.verified%20===0)console.log('proved',p.verified,p.bytesThisStep);
 }
 assert.equal(p.stage,'ready');snapshot(bucket,'ready');
 const committed=await call('studio_finish_scene_save',ref);
 assert.equal(committed.receipt.alreadyCommitted,false);
 const retry=await call('studio_finish_scene_save',ref);
 assert.equal(retry.receipt.alreadyCommitted,true);
 const s=await call('studio_get_state'),after=inspect(data,s);
 assert.equal(after.frames,12600);assert.equal(after.sound,38);
 assert.equal(after.locks,151);assert.equal(after.placed,113);
 assert.equal(after.revision,before.revision+1);
 assert.equal(after.timeline,before.timeline+1);
 assert.equal(state.sourceDocument,s.sourceDocument);
 assert.deepEqual(s.timeline.tracks.video[0],state.timeline.tracks.video[0]);
 const projected=await call('studio_native_workspace',{...data.plan.pin,expectedRevision:s.revision});
 assert.ok(projected.workspace);
 const render=await call('studio_prepare_render',{});
 snapshot(bucket,'committed');
 writeFileSync(storage+'/render.json',JSON.stringify(render));
 console.log('complete',after.revision,after.timeline,after.frames,after.locks,after.sound,committed.verifiedBytes);
}finally{
 writeFileSync(storage+'/metrics-'+(process.argv[2]||'full')+'.json',JSON.stringify(stats(r.timings),null,2));
}
