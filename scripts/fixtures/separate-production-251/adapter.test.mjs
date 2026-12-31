import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fictionalProductionAdapter,isolatedBucket,proofPrefix} from './adapter.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const enginePath=process.env.PLOTPICKLE_251_ENGINE;
assert.ok(enginePath,'Set PLOTPICKLE_251_ENGINE to exact local verified 3.1.35 engine path');
const load=p=>import(pathToFileURL(resolve(enginePath,'..',p)));
const {default:engine}=await import(pathToFileURL(resolve(enginePath)));
const {default:nativePanel}=await load('native/native-panel.mjs');
const {augmentNativePanel}=await load('native/wardrobe-native-overlay.mjs');
const {augmentIntegratedLearnPanel}=await load('native/integrated-learn-overlay.mjs');
const {createProductionNativeWorker}=await load('native/production-native-worker.mjs');
const worker=createProductionNativeWorker(engine,augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)));
const uid='fictional-owner';
const fixture=(id,revision,text)=>JSON.stringify({id,title:'Fictional '+id,revision,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'scene-heading',text:'INT. FICTIONAL ROOM - DAY',blockNumber:1,miniBlockNumber:1},{id:'p2',type:'action',text,blockNumber:1,miniBlockNumber:1}]}},structure:{blocks:[{number:1,title:'Fictional block',miniBlocks:[{number:1,title:'Fictional scene'}]}]}});
const pin=sourceText=>({projectId:JSON.parse(sourceText).id,sourceRevision:JSON.parse(sourceText).revision,ppfSha256:sha(sourceText)});
function storage(){
 let n=0;const rows=new Map(),writes=[];
 const bucket={
  async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},
  async put(k,text,opt={}){const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+(++n);rows.set(k,{etag,text});writes.push({op:'put',k});return {etag}},
  async delete(k){rows.delete(k);writes.push({op:'delete',k})},
  async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}}
 };
 return {bucket,rows,writes};
}
const rpc=async(bucket,name,args={},user=uid)=>{
 const r=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),{BUCKET:bucket});
 const body=await r.json(),result=body?.result;
 if(result?.isError||!result?.structuredContent)throw Error(result?.content?.[0]?.text??'Fixture RPC failed');
 return result.structuredContent;
};
function chunk(tag,data){const type=Buffer.from(tag),size=Buffer.alloc(4),crc=Buffer.alloc(4);size.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([size,type,data,crc]);}
function image(){const h=Buffer.alloc(13);h.writeUInt32BE(2);h.writeUInt32BE(1,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(Buffer.from([0,20,10,5,20,10,5]))),chunk('IEND',Buffer.alloc(0))]);}
test('#251 fictional separate source acceptance, original asset, explicit lock and 24fps editorial lane preserve old state/fence/other story',async()=>{
 const {bucket,rows,writes}=storage();
 const legacy=fixture('fictional-legacy',0,'An old lantern stays untouched.');
 const original=fixture('fictional-film',0,'A fictional lantern is dark.');
 const accepted=fixture('fictional-film',1,'A fictional lantern glows.');
 const other=fixture('fictional-other',0,'A separate lantern remains untouched.');
 await rpc(bucket,'studio_save_source_only_project',{...pin(legacy),sourceText:legacy,expectedRevision:0,confirmed:true});
 await bucket.put('studio-controls/v1/'+uid+'/write-lock.json',JSON.stringify({id:'stale-legacy',at:'2020-01-01T00:00:00Z',operation:'studio_save_source_only_project'}));
 await rpc(bucket,'studio_save_separate_story_intake',{...pin(original),sourceText:original,confirmed:true});
 await rpc(bucket,'studio_save_separate_story_intake',{...pin(other),sourceText:other,confirmed:true});
 const originalPin=pin(original),acceptedPin=pin(accepted);
 let record=await rpc(bucket,'studio_read_separate_story_intake',originalPin);
 const content={text:JSON.parse(accepted).sourceEvidence.screenplay.passages.map(p=>p.text).join('\n'),evidenceIds:['p1','p2']};
 const op=(operation)=>({...originalPin,section:'Screenplay',operation,operationId:randomUUID(),expectedWorkspaceRevision:record.creative.revision,expectedSectionRevision:record.creative.sections.Screenplay.revision,contentJson:operation==='stage'?JSON.stringify(content):null,contentSha256:operation==='stage'?null:record.creative.sections.Screenplay.contentSha256,reason:null,confirmed:true});
 record=await rpc(bucket,'studio_edit_separate_story_section',op('stage'));
 record=await rpc(bucket,'studio_edit_separate_story_section',op('approve'));
 const legacyKeys=[...rows].filter(([k])=>!k.startsWith(proofPrefix(uid,originalPin.projectId))).map(([k,v])=>[k,JSON.stringify(v)]);
 const beforeWrites=writes.length,options={worker,bucket,uid,originalPin,expectedWorkspaceRevision:record.creative.revision,acceptedSourceText:accepted,acceptedPin,confirmed:true};
 await assert.rejects(fictionalProductionAdapter({...options,confirmed:false}),/Explicit fictional/);
 await assert.rejects(fictionalProductionAdapter({...options,acceptedPin:{...acceptedPin,ppfSha256:'f'.repeat(64)}}),/pin differs/);
 await assert.rejects(fictionalProductionAdapter({...options,uid:'other-user'}),/fictional/i);
 await assert.rejects(fictionalProductionAdapter({...options,uid:'fictional-other-owner'}),/not found|scope/i);
 assert.equal(writes.length,beforeWrites);
 const adapter=await fictionalProductionAdapter(options);
 const get=()=>adapter.invoke(acceptedPin,'studio_get_state');
 let state=await get();
 assert.equal(state.sourceDocument,accepted);assert.equal(state.timeline.fps,24);assert.equal(state.shots.length,0);
 const reopenedWrites=writes.length;
 await fictionalProductionAdapter(options);assert.equal(writes.length,reopenedWrites,'exact source acceptance replay cannot write');
 await assert.rejects(adapter.invoke({...acceptedPin,sourceRevision:0},'studio_get_state'),/Stale pin/);
 await assert.rejects(adapter.invoke(acceptedPin,'studio_prepare_image_job'),/unauthorized/);
 assert.equal(writes.length,reopenedWrites);
 const bytes=image(),sha256=sha(bytes);
 const args={...acceptedPin,expectedRevision:state.revision,block:1,miniBlock:1,shot:1,passageIds:['p2'],sha256,mime:'image/png',base64:bytes.toString('base64'),label:'Fictional original still',confirmed:true};
 await assert.rejects(adapter.invoke(acceptedPin,'studio_register_first_image_draft',{...args,confirmed:false}),/confirmation required/);
 const img=await adapter.invoke(acceptedPin,'studio_register_first_image_draft',args);
 assert.equal(img.record.sha256,sha256);state=await get();
 assert.equal(state.shots.length,1);assert.equal(state.shots[0].humanApprovalVerified,false);assert.notEqual(state.shots[0].locked,true);assert.equal(state.timeline.tracks.video.length,0);
 const imageWrites=writes.length;
 await assert.rejects(adapter.invoke(acceptedPin,'studio_register_first_image_draft',args),/current revision/);
 await assert.rejects(adapter.invoke(acceptedPin,'studio_register_first_image_draft',{...args,expectedRevision:state.revision}),/already registered|overwrite/);
 assert.equal(writes.length,imageWrites);
 const clip={engineShot:1,sha256,durationFrames:72};
 const assembly={...acceptedPin,expectedRevision:state.revision,block:1,clips:[clip],confirmed:true};
 const preflight=await adapter.invoke(acceptedPin,'studio_check_block_picture',{...acceptedPin,expectedRevision:state.revision,block:1});
 assert.ok(preflight.candidates.some(c=>c.engineShot===1&&c.eligible===false));
 await assert.rejects(adapter.invoke(acceptedPin,'studio_assemble_block_picture',assembly));
 assert.equal((await get()).timeline.tracks.video.length,0);
 // Separate explicit fixture approval, never implicit on registration.
 await adapter.invoke(acceptedPin,'studio_native_set_image_lock',{...acceptedPin,block:1,miniBlock:1,shot:1,expectedRevision:state.revision,mediaSha256:sha256,operation:'approve-lock',reason:'',confirmed:true});
 state=await get();
 await adapter.invoke(acceptedPin,'studio_assemble_block_picture',{...assembly,expectedRevision:state.revision});
 const reopened=await fictionalProductionAdapter(options);
 state=await reopened.invoke(acceptedPin,'studio_get_state');
 assert.equal(state.timeline.fps,24);assert.equal(state.timeline.totalFrames,72);
 assert.equal(state.timeline.tracks.video.length,1);assert.equal(state.timeline.tracks.video[0].sha256,sha256);assert.equal(state.timeline.tracks.video[0].durationFrames,72);
 assert.equal(state.sourceDocument,accepted);
 const originalBytes=await reopened.invoke(acceptedPin,'studio_read_first_image_draft',{...acceptedPin,expectedRevision:state.revision,id:img.record.id});
 assert.equal(originalBytes.readbackVerified,true);assert.equal(originalBytes.record.sha256,sha256);assert.equal(originalBytes.dataUrl,'data:image/png;base64,'+bytes.toString('base64'));
 assert.equal(state.timeline.renderStatus,'stale');assert.ok(!state.timeline.render,'No render attached');
 const prepared=await reopened.invoke(acceptedPin,'studio_prepare_render');
 assert.equal(prepared.plan.fps,24);assert.equal(prepared.plan.totalFrames,72);assert.equal(prepared.plan.ppfSha256,acceptedPin.ppfSha256);assert.equal(prepared.plan.tracks.video[0].sha256,sha256);
 assert.ok(writes.slice(beforeWrites).every(w=>w.k.startsWith(proofPrefix(uid,originalPin.projectId))));
 for(const [k,v] of legacyKeys)assert.equal(JSON.stringify(rows.get(k)),v,k);
 assert.equal((await rpc(bucket,'studio_get_state')).sourceDocument,legacy);
 assert.equal((await rpc(bucket,'studio_read_separate_story_intake',originalPin)).sourceText,original);
 assert.equal((await rpc(bucket,'studio_read_separate_story_intake',pin(other))).sourceText,other);
 const isolated=isolatedBucket(bucket,uid,originalPin.projectId);
 assert.throws(()=>isolated.get('studio/v1/fictional-other-user/third-bell.json'),/Unexpected engine storage/);
 assert.throws(()=>isolated.get('studio-isolated-intake/v1/'+uid+'/record'),/Unexpected engine storage/);
 await assert.rejects(isolated.list({prefix:''}),/Unscoped/);
 // A later independent creative revision must stale the accepted proof without touching engine state.
 record=await rpc(bucket,'studio_read_separate_story_intake',originalPin);
 await rpc(bucket,'studio_edit_separate_story_section',{...originalPin,section:'Screenplay',operation:'needs-work',operationId:randomUUID(),expectedWorkspaceRevision:record.creative.revision,expectedSectionRevision:record.creative.sections.Screenplay.revision,contentJson:null,contentSha256:record.creative.sections.Screenplay.contentSha256,reason:'Fictional later revision',confirmed:true});
 const staleWrites=writes.length;await assert.rejects(reopened.invoke(acceptedPin,'studio_get_state'),/workspace changed/);assert.equal(writes.length,staleWrites);
});
