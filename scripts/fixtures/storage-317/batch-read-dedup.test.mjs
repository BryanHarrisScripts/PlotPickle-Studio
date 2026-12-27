import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {performance} from 'node:perf_hooks';
const before=process.env.PLOTPICKLE_BATCH_BASE,after=process.env.PLOTPICKLE_BATCH_OPT,fixturePath=process.env.PLOTPICKLE_LONGFILM_FIXTURE;
assert.ok(before&&after&&fixturePath);const f=JSON.parse(readFileSync(fixturePath,'utf8'));
const delay=()=>new Promise(r=>setTimeout(r,1));
async function exercise(root,optimized){
 const {default:app}=await import(pathToFileURL(resolve(root,'runtime/studio.mjs')).href);let seq=0,ops=0,latency=false;const rows=new Map();
 const tick=async()=>{ops++;if(latency)await delay()}; const env={BUCKET:{async get(k){await tick();const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async head(k){await tick();return rows.get(k)&&{etag:rows.get(k).etag}},async list({prefix}){await tick();return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){await tick();const old=rows.get(k),g=opt.onlyIf;if(g?.etagDoesNotMatch==='*'&&old||g?.etagMatches&&old?.etag!==g.etagMatches)return null;const etag='etag-'+(++seq);rows.set(k,{text,etag});return {etag}},async delete(k){await tick();rows.delete(k)}}};
 const call=async(name,args)=>{const r=await app.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'synthetic-batch-owner'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args??{}}})}),env);return (await r.json()).result};
 const ok=async(name,args)=>{const r=await call(name,args);assert(!r.isError&&r.structuredContent,JSON.stringify(r).slice(0,500));return r.structuredContent};
 await ok('studio_save_source_only_project',{...f.pin,sourceText:f.source,expectedRevision:0,confirmed:true});
 const selected=f.assets.slice(0,113),args={...f.pin,expectedRevision:1,rows:selected.map(x=>x.row)};
 const p=await ok('studio_preview_image_batch',args),ref={...f.pin,expectedRevision:1,batchId:p.batchId};await ok('studio_begin_image_batch',{...args,batchId:p.batchId,confirmed:true});
 for(let i=0;i<113;i+=4){const items=selected.slice(i,i+4).map((x,j)=>({index:i+j,base64:i===0?f.originals[x.row.sha256]:''}));await ok('studio_stage_image_batch',{...ref,items});}
 const o=ops,t=performance.now();latency=true;const status=await ok('studio_image_batch_status',ref);latency=false;
 const result={ops:ops-o,simulatedMillis:Math.round(performance.now()-t),staged:status.staged};
 assert(status.complete&&status.staged===113);
 if(optimized){
  // Changed storage version behind an identical original: all associated rows must pause.
  const digest=selected[0].row.sha256,[key,v]=[...rows].find(([k])=>k.endsWith('/media/'+digest+'.json'));rows.set(key,{...v,etag:'changed-exact-original'});
  const changed=await ok('studio_image_batch_status',ref),matches=selected.map((x,i)=>({x,i})).filter(({x})=>x.row.sha256===digest).map(({i})=>i);
  assert.deepEqual(changed.remaining.map(x=>x.index),matches);const state=await ok('studio_get_state');assert.equal(state.revision,1);assert.equal(state.shots.length,0);
  assert((await call('studio_commit_image_batch',ref)).isError);assert.deepEqual(await ok('studio_get_state'),state);
  for(let i=0;i<matches.length;i+=4)await ok('studio_stage_image_batch',{...ref,items:matches.slice(i,i+4).map(index=>({index,base64:''}))});
  assert((await ok('studio_image_batch_status',ref)).complete);await ok('studio_commit_image_batch',ref);assert.equal((await ok('studio_get_state')).shots.length,113);
 }
 return result;
}
test('113 exact per-address batch receipts, one original version proof per unique SHA, stale ETag blocks commit',async()=>{
 const a=await exercise(before,false),b=await exercise(after,true);console.log(JSON.stringify({baseline:a,optimized:b,latency:'simulated 1ms per read, not hosted benchmark'}));assert(b.ops<a.ops);assert.equal(a.staged,b.staged);
});
