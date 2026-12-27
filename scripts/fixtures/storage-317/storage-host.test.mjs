import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {deflateSync} from 'node:zlib';
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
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
function chunk(tag,data){const type=Buffer.from(tag),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1;}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([n,type,data,crc]);}
function png(){const h=Buffer.alloc(13);h.writeUInt32BE(2);h.writeUInt32BE(1,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(Buffer.from([0,20,10,5,20,10,5]))),chunk('IEND',Buffer.alloc(0))]);}
test('checkpoint uses real Studio source/registered original, immutable CAS, one receipt, exact range and foreign isolation',async()=>{
 const b=bucket(),env={BUCKET:b.BUCKET};
 const ok=async(n,a,uid)=>{const r=await call(env,n,a,uid);assert.ok(!r.isError&&r.structuredContent,JSON.stringify(r));return r.structuredContent};
 const fail=async(n,a,uid)=>{const r=await call(env,n,a,uid);assert.equal(r.isError,true,JSON.stringify(r));return r};
 await ok('studio_save_source_only_project',{...pin,expectedRevision:0,sourceText:source,confirmed:true});
 const image=png();
 for(let shot=1;shot<=2;shot++){
  await ok('studio_register_first_image_draft',{...pin,expectedRevision:shot,block:1,miniBlock:1,shot,passageIds:['p2'],sha256:sha(image),mime:'image/png',base64:image.toString('base64'),label:'Fictional lamp',confirmed:true});
 }
 for(let shot=1;shot<=2;shot++)await ok('studio_native_set_image_lock',{...pin,expectedRevision:shot+2,block:1,miniBlock:1,shot,mediaSha256:sha(image),operation:'approve-lock',reason:'',confirmed:true});
 const assembly=await ok('studio_assemble_block_picture',{projectId:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:0,expectedRevision:5,block:1,confirmed:true,clips:[{engineShot:1,sha256:sha(image),durationFrames:72},{engineShot:2,sha256:sha(image),durationFrames:90}]});
 assert.equal(assembly.timeline.totalFrames,162);
 const s=await ok('studio_get_state',{}),n=b.writes.length;
 const req={...pin,expectedRevision:s.revision,expectedTimelineRevision:s.timeline.revision,pictures:[2,1],audioIds:[],destination:'my-computer'};
 const p=await ok('studio_preview_storage_checkpoint',req);
 assert.equal(p.manifest.files.length,2);assert.equal(p.manifest.assets.length,2);assert.equal(p.manifest.timeline.totalFrames,162);assert.equal(p.manifest.missingPlacements.length,0);assert.equal(p.manifest.expectedBytes,Buffer.byteLength(source)+image.length);
 assert.equal(p.manifest.capacity.availableBytes,null);assert.equal(b.writes.length,n);
 await fail('studio_create_storage_checkpoint',{...req,confirmed:false,previewFingerprint:p.previewFingerprint});
 await fail('studio_create_storage_checkpoint',{...req,pictures:[1],confirmed:true,previewFingerprint:p.previewFingerprint});
 assert.equal(b.writes.length,n);
 const args={...req,confirmed:true,previewFingerprint:p.previewFingerprint};
 const c=await ok('studio_create_storage_checkpoint',args);
 assert.equal(c.checkpointStored,true);assert.equal(c.externalArchiveVerified,false);assert.equal(b.writes.length,n+1);
 assert.deepEqual(await ok('studio_create_storage_checkpoint',args),c);assert.equal(b.writes.length,n+1);
 assert.deepEqual(await ok('studio_read_storage_checkpoint',{checkpointId:c.checkpointId}),c);
 await fail('studio_read_storage_checkpoint',{checkpointId:c.checkpointId},'foreign');
 const all=[];
 for(let offset=0;offset<image.length;offset+=20){
  const r=await ok('studio_read_checkpoint_range',{checkpointId:c.checkpointId,fileSha256:sha(image),offset,length:Math.min(20,image.length-offset)});
  const bytes=Buffer.from(r.base64,'base64');assert.equal(sha(bytes),r.chunkSha256);assert.equal(r.destinationVerified,false);all.push(bytes);
 }
 assert.deepEqual(Buffer.concat(all),image);
 const pp=await ok('studio_read_checkpoint_range',{checkpointId:c.checkpointId,fileSha256:pin.ppfSha256,offset:0,length:Buffer.byteLength(source)});
 assert.equal(Buffer.from(pp.base64,'base64').toString(),source);
 await fail('studio_read_checkpoint_range',{checkpointId:c.checkpointId,fileSha256:sha(image),offset:0,length:262145});
 await fail('studio_read_checkpoint_range',{checkpointId:c.checkpointId,fileSha256:sha(image),offset:0,length:10},'foreign');
 const dest=mkdtempSync(join(tmpdir(),'plotpickle-317-archive-'));
 const cp=join(dest,'checkpoint-input.json'),range=join(dest,'range-input.json');
 writeFileSync(cp,JSON.stringify(c));
 const python=process.platform==='win32'?['py','-3.14']:['python3'];
 const helper=resolve('skills/plotpickle-assets/scripts/archive_checkpoint.py');
 const run=(action,extra=[])=>spawnSync(python[0],[...python.slice(1),helper,'--archive-dir',dest,'--checkpoint',cp,action,...extra],{encoding:'utf8'});
 function pass(action,extra=[]){const r=run(action,extra);assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)}
 assert.equal(pass('status').missing.length,2);assert.notEqual(run('finalize').status,0);
 const pic=await ok('studio_read_checkpoint_range',{checkpointId:c.checkpointId,fileSha256:sha(image),offset:0,length:image.length});
 writeFileSync(range,JSON.stringify(pic));assert.equal(pass('ingest',['--range-response',range]).localChunkVerified,true);
 assert.equal(pass('status').missing.length,1);assert.equal(pass('ingest',['--range-response',range]).localChunkVerified,true);
 // New CLI process resumes from the durable on-disk receipt (no memory session).
 writeFileSync(range,JSON.stringify(pp));pass('ingest',['--range-response',range]);assert.equal(pass('status').missing.length,0);
 const receipt=pass('finalize');assert.equal(receipt.allSelectedBytesVerified,true);assert.equal(receipt.allSelectedMediaFullDecodeVerified,true);assert.equal(receipt.nativeRestoreVerified,false);
 assert.deepEqual(await pass('finalize'),receipt);
 assert.deepEqual(readFileSync(join(dest,'PlotPickle-checkpoint-'+c.checkpointId,'originals',sha(image)+'.png')),image);
 const restore=pass('restore-preview');assert.equal(restore.readyToReviewSelectedRestore,true);assert.equal(restore.nativeRestoreVerified,false);
 // Explicitly approved FICTIONAL recovery in a new isolated account, using the archive bytes only.
 const restoredSource=readFileSync(join(dest,'PlotPickle-checkpoint-'+c.checkpointId,restore.sourceFile),'utf8');
 const actor='isolated-restore-fixture';
 await ok('studio_save_source_only_project',{...pin,expectedRevision:0,sourceText:restoredSource,confirmed:true},actor);
 let rev=1;
 for(const a of restore.assets){
  const original=readFileSync(join(dest,'PlotPickle-checkpoint-'+c.checkpointId,'originals',a.sha256+'.png'));
  assert.equal(sha(original),a.sha256);
  await ok('studio_register_first_image_draft',{...pin,expectedRevision:rev++,block:a.sourceAddress.block,miniBlock:a.sourceAddress.miniBlock,shot:a.sourceAddress.shot,passageIds:a.passageIds,sha256:a.sha256,mime:a.mime,base64:original.toString('base64'),label:'Restored fictional lamp',confirmed:true},actor);
  assert.equal(a.creatorApproval,'verified-working-copy-lock');
  await ok('studio_native_set_image_lock',{...pin,expectedRevision:rev++,block:a.sourceAddress.block,miniBlock:a.sourceAddress.miniBlock,shot:a.sourceAddress.shot,mediaSha256:a.sha256,operation:'approve-lock',reason:'Explicit fictional restore approval',confirmed:true},actor);
 }
 const recovered=await ok('studio_assemble_block_picture',{...pin,expectedRevision:rev,block:1,confirmed:true,clips:restore.timeline.tracks.video.map(c=>({engineShot:c.engineShot,sha256:c.sha256,durationFrames:c.durationFrames}))},actor);
 assert.equal(recovered.timeline.totalFrames,restore.timeline.totalFrames);
 assert.deepEqual(recovered.timeline.tracks.video.map(c=>[c.sourceShot.shot,c.sha256,c.startFrame,c.durationFrames,c.sourceInFrame]),restore.timeline.tracks.video.map(c=>[c.engineShot,c.sha256,c.startFrame,c.durationFrames,c.sourceInFrame]));
 const reopened=await ok('studio_get_state',{},actor);assert.equal(reopened.sourceDocument,source);assert.equal(reopened.shots.filter(a=>a.humanApprovalVerified===true).length,2);
 const after=await ok('studio_get_state',{});assert.equal(after.revision,s.revision);assert.deepEqual(after.timeline,s.timeline);assert.deepEqual(after.reviews,s.reviews);assert.equal(after.sourceDocument,source);
});
