import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import app from './runtime/studio.mjs';
import {projectNativeWorkspace} from './runtime/native/native-engine-projection.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const fixture=(id,title,revision=0,extra={})=>JSON.stringify({id,title,revision,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'scene-heading',text:'INT. ROOM - DAY',blockNumber:1,miniBlockNumber:1},{id:'p2',type:'action',text:'A lantern glows.',blockNumber:1,miniBlockNumber:2}]}},...extra});
const prior=fixture('fictional-prior','Old Lantern',2),draft=fixture('fictional-new-lantern','New Lantern');
function bucket(){
 let n=1;const rows=new Map(),writes=[];
 return {rows,writes,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){const old=rows.get(k),guard=opt.onlyIf;
 if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;
 const etag='etag-'+n++;rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k)}}};
}
const args=(text,expectedRevision,confirmed=true)=>({sourceText:text,confirmed,projectId:JSON.parse(text).id,sourceRevision:JSON.parse(text).revision,ppfSha256:sha(text),expectedRevision});
async function call(env,tool,arguments_={},uid='fictional-owner'){
 const r=await app.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json',...(uid?{'oai-authenticated-user-id':uid}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:tool,arguments:arguments_}})}),env);
 const body=await r.json();return {status:r.status,body,result:body.result?.structuredContent,error:body.result?.content?.[0]?.text};
}
const saved=(env,text,revision,confirmed=true,uid)=>call(env,'studio_save_source_only_project',args(text,revision,confirmed),uid);
const assertOk=r=>{assert.ok(r.result,JSON.stringify(r));return r.result};
const assertErr=r=>{assert.ok(!r.result&&r.body.result?.isError,JSON.stringify(r));return r.error};
import nativePanel from './runtime/native/native-panel.mjs';
import {augmentNativePanel} from './runtime/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './runtime/native/integrated-learn-overlay.mjs';
import {createProductionNativeWorker} from './runtime/native/production-native-worker.mjs';
import {deflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {decodeFirstPng} from './runtime/native/first-image-draft.mjs';
function pngChunk(tag,data){const type=Buffer.from(tag),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1;}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([n,type,data,crc]);}
function png(color=20,filter=0){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(2);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',deflateSync(Buffer.from([filter,color,10,5,color,10,5]))),pngChunk('IEND',Buffer.alloc(0))]);}
const imgArgs=(revision,shot=1,bytes=png(),extra={})=>({projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft),expectedRevision:revision,block:1,miniBlock:1,shot,passageIds:['p1'],sha256:sha(bytes),mime:'image/png',base64:bytes.toString('base64'),label:'Fictional shot '+shot,confirmed:true,...extra});

const film=fixture('fictional-film','Paper Film',0,{sourceEvidence:{screenplay:{passages:[...Array.from({length:3},(_,b)=>Array.from({length:4},(_,m)=>({id:'p'+(b+1)+'-'+(m+1),type:'action',text:'A fictional light changes.',blockNumber:b+1,miniBlockNumber:m+1}))).flat()]}}});
async function rig(){
 const worker=createProductionNativeWorker(app,augmentIntegratedLearnPanel(augmentNativePanel(nativePanel))),{BUCKET,rows,writes}=bucket();
 const rpc=async(name,arguments_={},uid='film-owner')=>{const res=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:4,method:'tools/call',params:{name,arguments:arguments_}})}),{BUCKET});return (await res.json()).result;};
 const ok=async(n,a)=>{const r=await rpc(n,a);assert.ok(r.structuredContent&&!r.isError,JSON.stringify(r));return r.structuredContent;};
 const fail=async(n,a,u)=>{const r=await rpc(n,a,u);assert.ok(r.isError,JSON.stringify(r));return r.content[0].text;};
 const old=await ok('studio_save_source_only_project',args(prior,0)),created=await ok('studio_save_source_only_project',args(film,1));
 const pin={projectId:'fictional-film',sourceRevision:0,ppfSha256:sha(film)};let revision=2;
 const register=async(block,miniBlock,shot,color,lock=true)=>{
  const bytes=png(color),r=(await ok('studio_register_first_image_draft',{...pin,expectedRevision:revision,block,miniBlock,shot,passageIds:['p'+block+'-'+miniBlock],sha256:sha(bytes),mime:'image/png',base64:bytes.toString('base64'),label:'Fictional shot',confirmed:true})).record;revision++;
  const record={...r,block,miniBlock,shot,engineShot:(block-1)*100+(miniBlock-1)*25+shot,bytes};
  if(lock)await setLock(record);return record;
 };
 const setLock=async(r,operation='approve-lock')=>{await ok('studio_native_set_image_lock',{...pin,block:r.block,miniBlock:r.miniBlock,shot:r.shot,expectedRevision:revision,mediaSha256:r.sha256,operation,reason:operation==='unlock'?'Fictional review':'',confirmed:true});revision++;};
 const clip=(r,durationFrames)=>({engineShot:r.engineShot,sha256:r.sha256,durationFrames});
 const scope=async(block)=>({...pin,expectedRevision:revision,expectedTimelineRevision:(await ok('studio_get_state')).timeline.revision,block});
 const append=async(block,clips,extra={})=>({...await scope(block),confirmed:true,clips,...extra});
 const write=async(n,a)=>{const r=await ok(n,a);revision++;return r;};
 return {ok,fail,register,setLock,clip,scope,append,write,pin,old,created,revision:()=>revision,writes,rows,BUCKET};
}

const hscope=async r=>{const {block,...rest}=await r.scope(1);return rest;};
const checkpoint=async r=>{const pin=await hscope(r),preview=await r.ok('studio_check_history_checkpoint',pin);return r.write('studio_checkpoint_history',{...pin,fingerprint:preview.fingerprint,confirmed:true});};
test('checkpoint exact 100-entry history, preserve immutable archive, continue 112 real approved events to 12600 frames and resume',async()=>{
 const r=await rig(),{ok,fail,register,clip,append,write,pin}=r;
 const initial=[];for(let i=1;i<=12;i++)initial.push(clip(await register(1,1,i,i),112));
 await write('studio_assemble_block_picture',{...pin,expectedRevision:r.revision(),block:1,confirmed:true,clips:initial});
 const later=[];for(let i=0;i<88;i++)later.push(clip(await register(2,Math.floor(i/25)+1,i%25+1,i+20),112));
 const before=await ok('studio_get_state'),scope=await hscope(r),checked=await ok('studio_check_history_checkpoint',scope);
 assert.equal(checked.entryCount,100);assert.equal(before.history.length,100);
 for(const extra of [{confirmed:false},{fingerprint:'f'.repeat(64)},{expectedRevision:scope.expectedRevision-1},{expectedTimelineRevision:scope.expectedTimelineRevision-1}])await fail('studio_checkpoint_history',{...scope,fingerprint:checked.fingerprint,confirmed:true,...extra});
 await fail('studio_checkpoint_history',{...scope,fingerprint:checked.fingerprint,confirmed:true},'other-fictional');
 assert.deepEqual(await ok('studio_get_state'),before);
 const archived=await checkpoint(r);assert.equal(archived.receipt.archivedEntries,100);
 const state=await ok('studio_get_state');assert.equal(state.history.length,0);assert.deepEqual(state.reviews,before.reviews);assert.deepEqual(state.timeline,before.timeline);assert.equal(state.sourceDocument,film);
 const key=[...r.rows.keys()].find(k=>k.includes('/undo-checkpoints/')),raw=r.rows.get(key).text;assert.equal(sha(raw),archived.receipt.archiveSha256);assert.deepEqual(JSON.parse(raw).history,before.history);
 for(let i=88;i<100;i++)later.push(clip(await register(2,Math.floor(i/25)+1,i%25+1,i+20),i===99?168:112));
 for(let i=0;i<later.length;i+=4)await write('studio_continue_film_picture',await append(2,later.slice(i,i+4)));
 const full=await ok('studio_get_state');assert.equal(full.timeline.totalFrames,12600);assert.equal(full.timeline.tracks.video.length,112);assert.equal(Object.values(full.reviews).filter(x=>x.locked).length,112);assert.equal(full.history.length,12);assert.equal(r.rows.get(key).text,raw);
 assert.equal((await ok('studio_prepare_render',{})).plan.totalFrames,12600);
 const other=await ok('studio_check_project',{catalogId:r.old.receipt.catalogId});await write('studio_open_project',{catalogId:r.old.receipt.catalogId,expectedRevision:r.revision(),validationFingerprint:other.fingerprint});
 const resumed=await write('studio_save_source_only_project',args(film,r.revision()));assert.equal(resumed.state.timeline.totalFrames,12600);assert.deepEqual(resumed.state.historyCheckpoint,state.historyCheckpoint);assert.equal(resumed.state.sourceDocument,film);assert.equal(r.rows.get(key).text,raw);
 const after=await ok('studio_get_state');await fail('studio_apply_action',{operation:'undo',expectedRevision:r.revision(),ppfSha256:pin.ppfSha256});assert.deepEqual(await ok('studio_get_state'),after);
 const cp=await checkpoint(r),afterCP=await ok('studio_get_state');assert.equal(cp.receipt.archivedEntries,12);await fail('studio_apply_action',{operation:'undo',expectedRevision:r.revision(),ppfSha256:pin.ppfSha256});assert.deepEqual(await ok('studio_get_state'),afterCP);
});
test('ordinary review Undo traverses two immutable checkpoint segments in order; source/account isolation and changed archive fail closed',async()=>{
 const r=await rig(),{ok,fail,register,write,pin}=r;
 const a=await register(1,1,1,10),b=await register(1,1,2,20);
 const first=await checkpoint(r);
 const c=await register(1,1,3,30),second=await checkpoint(r);
 const state=await ok('studio_get_state');assert.equal(state.history.length,0);assert.equal(Object.values(state.reviews).filter(x=>x.locked).length,3);
 const keys=[...r.rows.keys()].filter(k=>k.includes('/undo-checkpoints/'));assert.equal(keys.length,2);
 const secondKey=keys.find(k=>k.includes(second.receipt.archiveSha256)),original=r.rows.get(secondKey).text;
 r.rows.get(secondKey).text=original+' ';await fail('studio_apply_action',{operation:'undo',expectedRevision:r.revision(),ppfSha256:pin.ppfSha256});r.rows.get(secondKey).text=original;
 assert.deepEqual(await ok('studio_get_state'),state);
 await fail('studio_apply_action',{operation:'undo',expectedRevision:r.revision(),ppfSha256:pin.ppfSha256},'other-fictional');
 for(let n=2;n>=0;n--){
  await write('studio_apply_action',{operation:'undo',expectedRevision:r.revision(),ppfSha256:pin.ppfSha256});const now=await ok('studio_get_state');assert.equal(Object.values(now.reviews).filter(x=>x.locked).length,n);
  if(n===1){const old=await ok('studio_check_project',{catalogId:r.old.receipt.catalogId});await write('studio_open_project',{catalogId:r.old.receipt.catalogId,expectedRevision:r.revision(),validationFingerprint:old.fingerprint});const resumed=await write('studio_save_source_only_project',args(film,r.revision()));assert.deepEqual(resumed.state.historyCheckpoint,now.historyCheckpoint);}
 }
 const end=await ok('studio_get_state');assert.equal(end.historyCheckpoint,null);assert.equal(end.history.length,0);assert.equal(end.sourceDocument,film);
 for(const key of keys)assert.ok(r.rows.has(key));assert.equal(r.rows.get(secondKey).text,original);
 await fail('studio_apply_action',{operation:'undo',expectedRevision:r.revision(),ppfSha256:pin.ppfSha256});
});
test('archive CAS failure and failed archive readback do not shorten active history',async()=>{
 const r=await rig(),{ok,fail,register}=r;await register(1,1,1,15);
 const before=await ok('studio_get_state'),pin=await hscope(r),p=await ok('studio_check_history_checkpoint',pin),a={...pin,fingerprint:p.fingerprint,confirmed:true};
 const originalPut=r.BUCKET.put.bind(r.BUCKET),originalGet=r.BUCKET.get.bind(r.BUCKET);
 r.BUCKET.put=async(k,t,o)=>k.endsWith('/third-bell.json')?null:originalPut(k,t,o);
 assert.match(await fail('studio_checkpoint_history',a),/revision conflict/i);r.BUCKET.put=originalPut;
 assert.deepEqual(await ok('studio_get_state'),before);
 const key=[...r.rows.keys()].find(k=>k.includes('/undo-checkpoints/'));assert.ok(key);
 r.BUCKET.get=async(k)=>k===key?{text:async()=>r.rows.get(k).text+'tampered'}:originalGet(k);
 assert.match(await fail('studio_checkpoint_history',a),/missing or changed/i);r.BUCKET.get=originalGet;
 assert.deepEqual(await ok('studio_get_state'),before);
 const result=await checkpoint(r);assert.equal(result.receipt.archivedEntries,1);
});
