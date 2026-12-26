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
 return {ok,fail,register,setLock,clip,scope,append,write,pin,old,created,revision:()=>revision,writes,rows};
}
test('explicit film cross-Block append preserves exact prior picture, audio, original PPF and stale render; guarded failures',async()=>{
 const r=await rig(),{ok,fail,register,setLock,clip,scope,append,write,pin}=r;
 const a=await register(1,1,1,10),b=await register(1,1,2,20);
 await write('studio_assemble_block_picture',{...pin,expectedRevision:r.revision(),block:1,confirmed:true,clips:[clip(a,72),clip(b,90)]});
 const prepared=await ok('studio_prepare_render',{}),folder=mkdtempSync(join(tmpdir(),'fictional-film-render-'));let mp4;
 try{const fa=join(folder,'a.png'),fb=join(folder,'b.png'),out=join(folder,'prior.mp4');writeFileSync(fa,a.bytes);writeFileSync(fb,b.bytes);
 const rendered=spawnSync('ffmpeg',['-v','error','-loop','1','-framerate','24','-t','3','-i',fa,'-loop','1','-framerate','24','-t','3.75','-i',fb,'-filter_complex','[0:v]scale=1920:1080,setsar=1[v0];[1:v]scale=1920:1080,setsar=1[v1];[v0][v1]concat=n=2:v=1:a=0[v]','-map','[v]','-r','24','-frames:v','162','-c:v','libx264','-pix_fmt','yuv420p','-preset','ultrafast','-an','-movflags','+faststart',out]);assert.equal(rendered.status,0,rendered.stderr?.toString());mp4=readFileSync(out);
 }finally{rmSync(folder,{recursive:true,force:true});}
 await write('studio_attach_render',{expectedRevision:r.revision(),ppfSha256:pin.ppfSha256,fingerprint:prepared.fingerprint,sha256:sha(mp4),base64:mp4.toString('base64'),decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:sha(mp4),frames:162,fingerprint:prepared.fingerprint}});
 const wav=Buffer.alloc(44+48000*2);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(48000,24);wav.writeUInt32LE(96000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(96000,40);
 const audio=await write('studio_import_audio',{expectedRevision:r.revision(),ppfSha256:pin.ppfSha256,shot:1,label:'Fictional PCM silence',mime:'audio/wav',sha256:sha(wav),base64:wav.toString('base64'),decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:sha(wav),sampleRate:48000,channels:1,samples:48000}});
 const act={ppfSha256:pin.ppfSha256,audioAssetId:audio.asset.id,mediaSha256:sha(wav)};
 await write('studio_apply_action',{...act,expectedRevision:r.revision(),operation:'lock-audio'});
 await write('studio_apply_action',{...act,expectedRevision:r.revision(),operation:'attach-audio',lane:'dialogue',startFrame:42,durationFrames:24,sourceInFrame:0});
 const c=await register(2,1,1,30,false),d=await register(2,1,2,40);
 const check=await ok('studio_check_continue_film_picture',await scope(2));assert.deepEqual(check.candidates.map(x=>[x.engineShot,x.eligible]),[[101,false],[102,true]]);
 await fail('studio_continue_film_picture',await append(2,[clip(c,72)]));await setLock(c);
 const locked=await ok('studio_get_state');
 for(const bad of [await append(2,[clip(c,72)],{expectedRevision:r.revision()-1}),await append(2,[clip(c,72)],{expectedTimelineRevision:locked.timeline.revision-1}),await append(2,[clip(c,72)],{ppfSha256:'f'.repeat(64)}),await append(2,[clip(c,72)],{sourceRevision:1}),await append(2,[clip(c,72)],{projectId:'foreign'}),await append(2,[clip(c,72)],{confirmed:false}),await append(2,[clip(c,72),clip(c,90)]),await append(2,[clip(d,90),clip(c,72)]),await append(2,[clip(a,72)]),await append(2,[{...clip(c,72),sha256:d.sha256}]),await append(1,[clip(c,72)])])await fail('studio_continue_film_picture',bad);
 await fail('studio_continue_film_picture',await append(2,[clip(c,72)]),'fictional-other');
 assert.deepEqual(await ok('studio_get_state'),locked);
 await setLock(a,'unlock');await fail('studio_continue_film_picture',await append(2,[clip(c,72)]));await setLock(a);
 const before=await ok('studio_get_state');
 const result=await write('studio_continue_film_picture',await append(2,[clip(c,72),clip(d,90)]));
 assert.equal(result.receipt.priorPictureFramesPreserved,162);assert.equal(result.timeline.totalFrames,324);assert.deepEqual(result.timeline.workingCopyFilm.blocks,[1,2]);assert.equal(result.timeline.workingCopyBlock,null);
 assert.deepEqual(result.timeline.tracks.video.slice(0,2),before.timeline.tracks.video);assert.deepEqual(result.timeline.tracks.dialogue,before.timeline.tracks.dialogue);assert.deepEqual(result.timeline.render,before.timeline.render);assert.equal(result.timeline.renderStatus,'stale');await fail('studio_get_render');
 const after=await ok('studio_get_state');assert.equal(after.sourceDocument,film);assert.deepEqual(after.reviews,before.reviews);assert.deepEqual(after.shots.map(({beat,...x})=>x),before.shots.map(({beat,...x})=>x));
 const projected=await ok('studio_native_workspace',{...pin,expectedRevision:r.revision()});assert.equal(projected.workspace.clips.video.length,4);
 const plan=await ok('studio_prepare_render',{});assert.equal(plan.plan.totalFrames,324);assert.deepEqual(plan.plan.tracks.video.map(c=>c.startFrame),[0,72,162,234]);assert.equal(plan.plan.tracks.dialogue[0].startFrame,42);
 await fail('studio_continue_film_picture',await append(2,[clip(c,72)]));await fail('studio_continue_film_picture',await append(1,[clip(a,72)]));
 const action={expectedRevision:r.revision(),ppfSha256:pin.ppfSha256};await fail('studio_apply_action',{...action,operation:'undo'});await fail('studio_apply_action',{...action,operation:'edit-clip',lane:'video',clipId:result.timeline.tracks.video[0].id,startFrame:1});await fail('studio_apply_action',{...action,operation:'add-cue',lane:'music',label:'Outside picture',startFrame:324,durationFrames:1});
 const prior=await ok('studio_check_project',{catalogId:r.old.receipt.catalogId});await write('studio_open_project',{catalogId:r.old.receipt.catalogId,expectedRevision:r.revision(),validationFingerprint:prior.fingerprint});
 const resumed=await write('studio_save_source_only_project',args(film,r.revision()));assert.equal(resumed.state.sourceDocument,film);assert.deepEqual(resumed.state.timeline.workingCopyFilm.blocks,[1,2]);assert.equal(resumed.state.timeline.totalFrames,324);assert.deepEqual(resumed.state.timeline.tracks.dialogue,before.timeline.tracks.dialogue);
});

test('exact 12600-frame film bound on independently locked originals; 14400 maximum, 14401 rejects',async()=>{
 const r=await rig(),{ok,fail,register,clip,append,write,pin}=r;
 const a=await register(1,1,1,10),b=await register(1,1,2,20);
 await write('studio_assemble_block_picture',{...pin,expectedRevision:r.revision(),block:1,confirmed:true,clips:[clip(a,72),clip(b,90)]});
 const c=await register(2,1,1,30),d=await register(2,1,2,40),e=await register(2,1,3,50),f=await register(2,1,4,60);
 await write('studio_continue_film_picture',await append(2,[clip(c,3000),clip(d,3000),clip(e,3219),clip(f,3219)]));
 const full=await ok('studio_get_state');assert.equal(full.timeline.totalFrames,12600);assert.equal(full.timeline.tracks.video.length,6);assert.equal((await ok('studio_prepare_render',{})).plan.totalFrames,12600);
 const g=await register(3,1,1,70);const before=await ok('studio_get_state');
 assert.match(await fail('studio_continue_film_picture',await append(3,[clip(g,1801)])),/14400/);assert.deepEqual(await ok('studio_get_state'),before);
 const bounded=await write('studio_continue_film_picture',await append(3,[clip(g,1800)]));assert.equal(bounded.timeline.totalFrames,14400);assert.equal((await ok('studio_prepare_render',{})).plan.totalFrames,14400);
 const check=await ok('studio_check_continue_film_picture',await r.scope(3));assert.equal(check.remainingFrames,0);assert.equal(check.candidates.length,0);
});
test('actual existing 100-entry review history guard blocks 101st distinct lock without any write',async()=>{
 const r=await rig(),{ok,fail,register,pin}=r;
 for(let i=0;i<100;i++)await register(1,Math.floor(i/25)+1,i%25+1,i+1);
 const extra=await register(2,1,1,201,false);const before=await ok('studio_get_state');const count=r.writes.length;
 assert.match(await fail('studio_native_set_image_lock',{...pin,block:2,miniBlock:1,shot:1,expectedRevision:r.revision(),mediaSha256:extra.sha256,operation:'approve-lock',reason:'',confirmed:true}),/History limit reached/);
 assert.deepEqual(r.writes.slice(count),['studio-controls/v1/film-owner/write-lock.json']);assert.deepEqual(await ok('studio_get_state'),before);
 assert.equal(Object.values(before.reviews).filter(x=>x.locked).length,100);
});
