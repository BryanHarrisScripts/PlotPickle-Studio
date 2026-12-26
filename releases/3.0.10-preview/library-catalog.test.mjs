import test from 'node:test';
import assert from 'node:assert/strict';
import app from './runtime/studio.mjs';
const p='a'.repeat(64), uid='fictional-owner', id='fictional-paper-anchor';
const state={project:{id,title:'Paper Anchor',sourceRevision:0,ppfSha256:p},sourceDocument:'fictional contents',revision:7,shots:[],assets:[],referenceAssets:[],reviews:{}};
const entry=(path,revision=0,sha256=p)=>({title:'Paper Anchor',projectId:id,entryId:path,libraryPath:path,source:{kind:'ppf',path,revision,sha256}});
const registry={revision:2,entries:[entry('/PlotPickle/Stories/Paper Anchor - rev000.ppf'),entry('/Personal/Paper Anchor.ppf'),entry('/Personal/Paper Anchor - rev001.ppf',1),entry('/Personal/Unknown.ppf',null),entry('/Personal/Conflict.ppf',0,'b'.repeat(64))]};
const before=JSON.stringify([state,registry]),calls=[];
const BUCKET={async get(key){calls.push(key);if(key==='studio/v1/'+uid+'/third-bell.json')return {etag:'state',json:async()=>structuredClone(state)};if(key==='studio/v1/'+uid+'/discovery/registry.json')return {etag:'registry',json:async()=>structuredClone(registry)};return null},async list({prefix}){calls.push(prefix);return {objects:[],truncated:false}},put(){throw Error('Writes forbidden')}};
async function catalogue(account){
 const r=await app.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':account},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'studio_list_projects',arguments:{}}})}),{BUCKET});
 assert.equal(r.status,200);const payload=await r.json();assert.ok(!payload.result?.isError,JSON.stringify(payload));return payload.result.structuredContent;
}
test('actual hosted catalogue groups exact revision-zero sources without overwriting or crossing accounts',async()=>{
 globalThis.fetch=()=>{throw Error('Network forbidden')};
 const result=await catalogue(uid);
 assert.equal(result.projects.length,1);
 assert.equal(result.studioRevision,7);
 const saved=result.availableStories.find(s=>s.entryType==='studio');
 assert.equal(saved.sourceRevision,0);
 assert.equal(saved.sourceReferences.length,2);
 assert.equal(result.availableStories.filter(s=>s.entryType==='source-reference').length,3);
 assert.equal(result.nativePpfModified,false);
 assert.equal(JSON.stringify([state,registry]),before);
 assert.ok(calls.every(k=>k.startsWith('studio/v1/'+uid+'/')));
 calls.length=0;
 const other=await catalogue('fictional-other');
 assert.equal(other.projects.length,0);assert.equal(other.availableStories.length,0);
 assert.ok(calls.every(k=>k.startsWith('studio/v1/fictional-other/')));
});
