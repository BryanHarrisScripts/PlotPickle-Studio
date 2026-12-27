import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {attach,checkedJoin,currentPlan} from './segment-check.mjs';
const folder=process.env.QA318_SEGMENTS;
const run=folder&&process.env.QA318_HOST?test:test.skip;
run('all seven exact segments decode externally, attach, reopen, verify 21 ranges and prepare source-pinned join',async()=>{
 const {data,openSnapshot,storage,stateKey,stats}=await import('./host-rig.mjs');
 const {call,bucket:b,timings}=openSnapshot('committed'),prior=b.val(stateKey);
 const rows=JSON.parse(readFileSync(join(folder,'segments.json'))),encoded=i=>readFileSync(join(folder,rows[i-1].name)).toString('base64');
 await assert.rejects(checkedJoin(call,data,rows));
 for(const row of rows){
  const i=row.index,x=await attach(call,data,rows,encoded(i),i);
  assert.equal(x.parts,3);assert.equal(x.frames,1800);
 }
 const out=await checkedJoin(call,data,rows);
 assert.equal(out.join.segments.length,7);assert.equal(out.join.totalFrames,12600);
 assert.equal(out.joinedExportVerified,false);assert.equal(out.originalSegmentsReadbackVerified,true);
 assert.equal(b.val(stateKey),prior);
 const {pin}=await currentPlan(call,data);
 const bad=[...b.rows.keys()].find(k=>k.includes('/film-segments/')&&k.endsWith('/7.json')),o=b.json(bad);
 o.base64=o.base64.substring(0,60)+'X1y2'+o.base64.substring(64);b.replace(bad,o);
 await assert.rejects(call('studio_prepare_film_join',pin));
 await assert.rejects(call('studio_read_film_segment',{...pin,index:7,offset:262144,length:262144}));
 assert.equal(b.log.filter(x=>x.op==='get'&&/\/(audio|media)\//.test(x.key)).length,0);
 writeFileSync(join(storage,'local-join.json'),JSON.stringify(out.join));
 writeFileSync(join(storage,'local-join-proof.json'),JSON.stringify({joinFingerprint:out.joinFingerprint,metrics:stats(timings)}));
});
