import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const core=(await import(pathToFileURL(resolve(process.argv[2],'dist/server/index.js')))).default;
const prefix='qa251-native-host/v1/fixed-fixture/',rows=new Map();let serial=0,writes=0;
const bucket={
 async get(k){const r=rows.get(k);return r?{etag:r.etag,text:async()=>r.text,json:async()=>JSON.parse(r.text)}:null},
 async put(k,text,o={}){assert.ok(k.startsWith(prefix));const old=rows.get(k),g=o.onlyIf;if((g?.etagDoesNotMatch==='*'&&old)||(g?.etagMatches&&g.etagMatches!==old?.etag))return null;const etag='etag-'+(++serial);rows.set(k,{text,etag});writes++;return {etag}},
 async delete(k){assert.ok(k.startsWith(prefix));rows.delete(k);writes++},
 async list({prefix:p}){assert.ok(p.startsWith(prefix));return {objects:[...rows.keys()].filter(k=>k.startsWith(p)).map(key=>({key})),truncated:false}}
};
const raw=async(method,params={},auth=true)=>{const r=await core.fetch(new Request('https://plotpickle-native-qa.avairis.chatgpt.site/mcp',{method:'POST',headers:{'content-type':'application/json',...(auth?{'oai-authenticated-user-id':'synthetic-host-header'}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),{BUCKET:bucket});return (await r.json()).result;};
const args={confirmation:'RUN FICTIONAL SEPARATE PRODUCTION QA'},call=(name,arguments_=args,auth=true)=>raw('tools/call',{name,arguments:arguments_},auth);
test('existing QA MCP exact extension; one fixed fixture only; hosted interface with simulated R2',async()=>{
 const list=await raw('tools/list');assert.ok(list.tools.some(t=>t.name==='qa_seed_separate_workspace'));assert.ok(list.tools.some(t=>t.name==='qa251_run_separate_production_proof'));
 assert.ok((await call('qa251_run_separate_production_proof',args,false)).isError);
 assert.ok((await call('qa251_run_separate_production_proof',{...args,projectId:'not-allowed'})).isError);assert.equal(writes,0);
 const result=await call('qa251_run_separate_production_proof');assert.ok(!result.isError,result.content?.[0]?.text);assert.equal(result.structuredContent.frames,72);assert.equal(result.structuredContent.conditionalR2Verified,true);assert.equal(result.structuredContent.productionTouched,false);
 const n=writes, second=await call('qa251_reopen_separate_production_proof');assert.ok(!second.isError,second.content?.[0]?.text);assert.equal(second.structuredContent.reopenZeroWrites,true);assert.equal(writes,n);
 const replay=await call('qa251_run_separate_production_proof');assert.ok(!replay.isError,replay.content?.[0]?.text);assert.equal(replay.structuredContent.reopenZeroWrites,true);assert.equal(writes,n);
});
