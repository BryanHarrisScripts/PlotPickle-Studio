import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {deflateSync} from 'node:zlib';
const root=process.env.PLOTPICKLE_STORAGE_KIT;
if(!root)throw Error('Set PLOTPICKLE_STORAGE_KIT to privately staged verified host');
const load=p=>import(pathToFileURL(resolve(root,p)).href);
const {default:engine}=await load('runtime/studio.mjs'),{default:panel}=await load('runtime/native/native-panel.mjs'),{augmentNativePanel}=await load('runtime/native/wardrobe-native-overlay.mjs'),{augmentIntegratedLearnPanel}=await load('runtime/native/integrated-learn-overlay.mjs'),{createProductionNativeWorker}=await load('runtime/native/production-native-worker.mjs');
const html=augmentIntegratedLearnPanel(augmentNativePanel(panel)),app=createProductionNativeWorker(engine,html);
const sha=x=>createHash('sha256').update(x).digest('hex');
const source=JSON.stringify({id:'storage-fixture',title:'Fictional Lantern',revision:0,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'scene-heading',text:'INT. ROOM - DAY',blockNumber:1,miniBlockNumber:1},{id:'p2',type:'action',text:'A lantern glows.',blockNumber:1,miniBlockNumber:1}]}}});
const pin={projectId:'storage-fixture',sourceRevision:0,ppfSha256:sha(source)};
function bucket(){
 let rev=1;const rows=new Map(),writes=[];
 return {writes,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+rev++;rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k)}}};
}
async function call(env,name,args,uid='fictional-owner'){
 const r=await app.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env);
 return (await r.json()).result;
}
test('actual authenticated worker returns a source-pinned partial inventory without writes, foreign read is blocked',async()=>{
 const b=bucket(),env={BUCKET:b.BUCKET};
 const saved=await call(env,'studio_save_source_only_project',{...pin,expectedRevision:0,sourceText:source,confirmed:true});assert.ok(saved.structuredContent,JSON.stringify(saved));
 const before=b.writes.length;
 const current=await call(env,'studio_native_workspace',{...pin,expectedRevision:1});assert.ok(current.structuredContent,JSON.stringify(current));
 const s=current.structuredContent.workspace.storageSummary;assert.equal(s.pin.sourceRevision,0);assert.equal(s.pin.studioRevision,1);assert.equal(s.registered.records,0);assert.equal(s.capacity['chatgpt-space'],null);assert.equal(s.capacity['my-computer'],null);assert.equal(s.noWrites,true);assert.equal(b.writes.length,before);
 const foreign=await call(env,'studio_native_workspace',{...pin,expectedRevision:1},'foreign-fixture');assert.equal(foreign.isError,true);assert.equal(b.writes.length,before);
 assert.match(html,/storageSummary:S\.storageSummary\?\?null/);assert.match(html,/data-storage-summary/);assert.match(html,/No files moved, deleted, locked or exported/);
});
