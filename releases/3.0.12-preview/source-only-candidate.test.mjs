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
test('read-only preview does not save; explicit source-only PPF save preserves exact original, source review and resume',async()=>{
 const {BUCKET,rows,writes}=bucket();const env={BUCKET};
 const initial=assertOk(await saved(env,prior,0));assert.equal(initial.state.revision,1);const id1=initial.receipt.catalogId;
 const before=writes.length;
 const preview=assertOk(await call(env,'studio_validate_project',{expectedRevision:1,sourceText:draft,files:[]}));
 assert.equal(preview.readOnly,true);assert.equal(preview.readyForImport,false);assert.equal(writes.length,before);
 assert.match(assertErr(await saved(env,draft,1,false)),/confirmation/i);
 assert.match(assertErr(await call(env,'studio_save_source_only_project',{...args(draft,1),ppfSha256:'f'.repeat(64)})),/identity|bytes/i);
 assert.match(assertErr(await saved(env,draft,0)),/revision changed/i);
 const created=assertOk(await saved(env,draft,1));const id2=created.receipt.catalogId;
 assert.notEqual(id2,id1);assert.equal(created.receipt.previousProjectSaved,true);assert.equal(created.state.sourceDocument,draft);
 assert.equal(created.state.project.sourceRevision,0);assert.equal(created.state.project.ppfSha256,sha(draft));assert.equal(created.state.revision,2);assert.deepEqual(created.state.shots,[]);assert.deepEqual(created.state.referenceAssets,[]);
 assert.equal(created.receipt.newlyLockedShots,0);assert.equal(created.receipt.nativePpfModified,false);assert.equal(created.receipt.providerJobSubmitted,false);
 assert.ok([...rows.keys()].some(x=>x.includes('/archives/')));assert.ok(![...rows.keys()].some(x=>x.includes('/media/')));
 const projected=await projectNativeWorkspace(created.state,{projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft)});
 assert.equal(projected.unpagedPassages.length,2);assert.equal(projected.shots.length,0);assert.equal(projected.counts.verifiedNativeLocks,0);
 const repeated=assertOk(await saved(env,draft,2));assert.equal(repeated.receipt.alreadySaved,true);assert.equal(repeated.state.revision,2);
 const catalog=assertOk(await call(env,'studio_list_projects'));assert.equal(catalog.projects.length,2);assert.ok(catalog.projects.find(x=>x.catalogId===id2).sourceOnly);
 assert.match(assertErr(await saved(env,fixture('fictional-new-lantern','Conflict'),2)),/different saved version/i);
 assert.match(assertErr(await saved(env,fixture('fictional-new-lantern','New Lantern',1),2)),/different saved version/i);
 const check=assertOk(await call(env,'studio_check_project',{catalogId:id1}));assert.equal(check.status,'ready-source-only');
 const back=assertOk(await call(env,'studio_open_project',{catalogId:id1,expectedRevision:2,validationFingerprint:check.fingerprint}));
 assert.equal(back.state.sourceDocument,prior);assert.equal(back.state.revision,3);
 const resume=assertOk(await saved(env,draft,3));assert.equal(resume.state.sourceDocument,draft);assert.equal(resume.state.revision,4);assert.equal(resume.receipt.alreadySaved,true);
 assert.equal(assertOk(await call(env,'studio_list_projects')).projects.length,2);
 const other=assertOk(await call(env,'studio_list_projects',{},'other-fictional'));assert.deepEqual(other.projects,[]);
 assert.match(assertErr(await call(env,'studio_check_project',{catalogId:id2},'other-fictional')),/not found/i);
 const unauthorized=await saved(env,draft,0,true,'');assert.equal(unauthorized.status,401);
});
test('explicit source-only save refuses registered artwork and never routes to media import',async()=>{
 const {BUCKET,rows}=bucket();const env={BUCKET};const art=fixture('fictional-art','Art Story',0,{assetRegistry:{assets:[{id:'art',variations:[]}]}});
 assert.match(assertErr(await saved(env,art,0)),/registered assets/i);
 assert.equal(rows.size,0);
});
import nativePanel from './runtime/native/native-panel.mjs';
import {augmentNativePanel} from './runtime/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './runtime/native/integrated-learn-overlay.mjs';
import {createProductionNativeWorker} from './runtime/native/production-native-worker.mjs';
test('actual native MCP wrapper exposes source-only save tool and explicit two-stage surface',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)),worker=createProductionNativeWorker(app,html);
 const {BUCKET}=bucket();
 const rpc=async(method,params={})=>(await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'native-fictional'},body:JSON.stringify({jsonrpc:'2.0',id:2,method,params})}),{BUCKET})).json();
 const t=(await rpc('tools/list')).result.tools.find(x=>x.name==='studio_save_source_only_project');assert.ok(t);assert.equal(t.annotations.readOnlyHint,false);assert.equal(t.inputSchema.properties.confirmed.const,true);
 const payload=(await rpc('tools/call',{name:t.name,arguments:args(draft,0)})).result.structuredContent;assert.equal(payload.receipt.readbackVerified,true);assert.equal(payload.state.sourceDocument,draft);
 for(const label of ['Prepare save and open','Save and open exact PPF','I authorize saving and opening this exact PPF','studio_save_source_only_project'])assert.ok(html.includes(label));
});

import {deflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {decodeFirstPng} from './runtime/native/first-image-draft.mjs';
function pngChunk(tag,data){const type=Buffer.from(tag),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1;}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([n,type,data,crc]);}
function png(color=20,filter=0){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(2);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',deflateSync(Buffer.from([filter,color,10,5,color,10,5]))),pngChunk('IEND',Buffer.alloc(0))]);}
const imgArgs=(revision,shot=1,bytes=png(),extra={})=>({projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft),expectedRevision:revision,block:1,miniBlock:1,shot,passageIds:['p1'],sha256:sha(bytes),mime:'image/png',base64:bytes.toString('base64'),label:'Fictional shot '+shot,confirmed:true,...extra});
test('first draft image deep PNG decode, address/source pin, immutable PPF/timeline/approvals, resume and no replacement',async()=>{
 const {BUCKET,rows}=bucket(),env={BUCKET};await saved(env,prior,0);const initial=assertOk(await saved(env,draft,1)),catalogId=initial.receipt.catalogId;
 const before=await call(env,'studio_get_state');
 for(const invalid of [imgArgs(1),imgArgs(2,1,png(),{confirmed:false}),imgArgs(2,1,png(),{passageIds:['p2']}),imgArgs(2,1,png(),{sha256:'f'.repeat(64)}),imgArgs(2,1,png(20,5))])assertErr(await call(env,'studio_register_first_image_draft',invalid));
 const corrupted=png();corrupted[corrupted.length-1]^=1;assert.match(assertErr(await call(env,'studio_register_first_image_draft',imgArgs(2,1,corrupted))),/CRC/);
 const a=assertOk(await call(env,'studio_register_first_image_draft',imgArgs(2)));
 assert.equal(a.receipt.nativePpfModified,false);assert.equal(a.receipt.newlyLockedShots,0);assert.equal(a.record.fullDecodeVerified,true);
 assert.match(assertErr(await call(env,'studio_register_first_image_draft',imgArgs(3,1,png(90)))),/address already/i);
 const b=assertOk(await call(env,'studio_register_first_image_draft',imgArgs(3,2,png(90))));
 assert.match(assertErr(await call(env,'studio_register_first_image_draft',imgArgs(4,3,png(50),{passageIds:['missing']}))),/passage/i);
 const now=assertOk(await call(env,'studio_get_state'));assert.equal(now.sourceDocument,draft);assert.equal(now.shots.length,2);assert.ok(now.shots.every(x=>x.origin==="studio-working-copy"&&x.nativePpfLockVerified===false));assert.deepEqual(now.reviews,before.result.reviews);assert.deepEqual(now.timeline,before.result.timeline);assert.equal(now.firstImageDrafts.length,2);
 const readArgs={projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft),expectedRevision:4,id:a.record.id};const read=assertOk(await call(env,'studio_read_first_image_draft',readArgs));assert.equal(read.dataUrl,'data:image/png;base64,'+png().toString('base64'));
 assertErr(await call(env,'studio_read_first_image_draft',readArgs,'other-owner'));
 const repeated=assertOk(await saved(env,draft,4));assert.equal(repeated.state.firstImageDrafts.length,2);
 const catalog=assertOk(await call(env,'studio_list_projects'));const priorId=catalog.projects.find(x=>x.projectId==='fictional-prior').catalogId;
 const check=assertOk(await call(env,'studio_check_project',{catalogId:priorId}));assertOk(await call(env,'studio_open_project',{catalogId:priorId,expectedRevision:4,validationFingerprint:check.fingerprint}));
 const resumed=assertOk(await saved(env,draft,5));assert.equal(resumed.state.firstImageDrafts.length,2);assert.equal(resumed.state.sourceDocument,draft);assert.equal(resumed.receipt.catalogId,catalogId);assert.equal(assertOk(await call(env,'studio_read_first_image_draft',{...readArgs,expectedRevision:6})).dataUrl,'data:image/png;base64,'+png().toString('base64'));
 assertErr(await call(env,'studio_apply_action',{operation:'approve-lock',kind:'image',shot:1,expectedRevision:5,ppfSha256:sha(draft),mediaSha256:a.record.sha256}));
 const invalidWorkingCopy={...resumed.state,shots:[{address:{block:1,miniBlock:1,shot:1},shot:1,sha256:a.record.sha256,mediaVerified:true,ppfSaved:false,nativePpfSaveVerified:false,nativePpfLockVerified:false,passageIds:['p1']}]};
 await assert.rejects(projectNativeWorkspace(invalidWorkingCopy,{projectId:'fictional-new-lantern',ppfSha256:sha(draft),sourceRevision:0}),/raw source asset identity/);
 await assert.rejects(projectNativeWorkspace(resumed.state,{projectId:'fictional-new-lantern',ppfSha256:sha(draft),sourceRevision:0}),/independently verified/);const honest=await projectNativeWorkspace(resumed.state,{projectId:'fictional-new-lantern',ppfSha256:sha(draft),sourceRevision:0},new Set([a.record.id,b.record.id]));assert.equal(honest.counts.verifiedNativeLocks,0);assert.equal(honest.counts.mappedShots,0);assert.equal(honest.counts.workingCopyShots,2);
});
test('native wrapper first-image tool discovery, exact draft attach/read, and no native mapping or lock',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)),worker=createProductionNativeWorker(app,html),{BUCKET}=bucket();
 const rpc=async(method,params={})=>(await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'native-draft-fictional'},body:JSON.stringify({jsonrpc:'2.0',id:3,method,params})}),{BUCKET})).json();
 const tools=(await rpc('tools/list')).result.tools;assert.equal(tools.find(x=>x.name==='studio_register_first_image_draft')?.inputSchema.properties.confirmed.const,true);
 assert.equal(tools.find(x=>x.name==='studio_read_first_image_draft')?.annotations.readOnlyHint,true);
 await rpc('tools/call',{name:'studio_save_source_only_project',arguments:args(draft,0)});
 const registered=(await rpc('tools/call',{name:'studio_register_first_image_draft',arguments:imgArgs(1)})).result.structuredContent;
 assert.equal(registered.receipt.readbackVerified,true);assert.equal(registered.record.nativePpfRegistered,false);
 const read=(await rpc('tools/call',{name:'studio_read_first_image_draft',arguments:{projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft),expectedRevision:2,id:registered.record.id}})).result.structuredContent;
 assert.equal(read.record.sha256,sha(png()));assert.equal(read.readbackVerified,true);
 const view=(await rpc('tools/call',{name:'studio_native_workspace',arguments:{projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft),expectedRevision:2}})).result.structuredContent;
 assert.ok(view);assert.equal(view.workspace.shots.length,1);assert.equal(view.workspace.shots[0].origin,'studio-working-copy');assert.equal(view.workspace.counts.mappedShots,0);
 for(const label of ['Attach working-copy image','Register Studio working-copy image','I confirm this exact address','View original draft'])assert.ok(html.includes(label));
});
test('source-only -> two Studio originals -> separate native UI lock -> exact Block editor -> resume',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)),worker=createProductionNativeWorker(app,html),{BUCKET,rows}=bucket();
 const rpc=async(name,arguments_={})=>{const response=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'native-full-fictional'},body:JSON.stringify({jsonrpc:'2.0',id:4,method:'tools/call',params:{name,arguments:arguments_}})}),{BUCKET});return (await response.json()).result;};
 const ok=async(name,args)=>{const r=await rpc(name,args);assert.ok(r.structuredContent&&!r.isError,JSON.stringify(r));return r.structuredContent;};
 const old=await ok('studio_save_source_only_project',args(prior,0)),created=await ok('studio_save_source_only_project',args(draft,1));
 const a=await ok('studio_register_first_image_draft',imgArgs(2)),b=await ok('studio_register_first_image_draft',imgArgs(3,2,png(90)));
 const pin={projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft)},scope={...pin,block:1,miniBlock:1};
 const before=await ok('studio_check_block_picture',{...pin,expectedRevision:4,block:1});assert.ok(before.candidates.every(c=>!c.eligible));
 for(const [i,r] of [a,b].entries()){
  const lock=await ok('studio_native_set_image_lock',{...scope,expectedRevision:4+i,shot:i+1,mediaSha256:r.record.sha256,operation:'approve-lock',reason:'',confirmed:true});
  assert.equal(lock.receipt.readbackVerified,true);assert.equal(lock.receipt.nativePpfModified,false);
 }
 const current=await ok('studio_native_workspace',{...pin,expectedRevision:6});assert.equal(current.workspace.counts.workingCopyShots,2);assert.equal(current.workspace.counts.verifiedNativeLocks,0);assert.equal(current.workspace.counts.verifiedHumanApprovals,2);assert.equal(current.workspace.counts.mappedShots,0);
 const eligible=await ok('studio_check_block_picture',{...pin,expectedRevision:6,block:1});assert.ok(eligible.candidates.every(x=>x.approvalBasis==='verified-working-copy'));
 const assembly=await ok('studio_assemble_block_picture',{...pin,expectedRevision:6,block:1,confirmed:true,clips:[{engineShot:1,sha256:a.record.sha256,durationFrames:72},{engineShot:2,sha256:b.record.sha256,durationFrames:90}]});
 assert.equal(assembly.timeline.totalFrames,162);assert.equal(assembly.receipt.nativePpfModified,false);
 const edited=await ok('studio_edit_block_picture',{...pin,expectedRevision:7,block:1,operation:'set-duration',confirmed:true,clipId:assembly.timeline.tracks.video[0].id,mediaSha256:a.record.sha256,durationFrames:96});
 assert.equal(edited.timeline.totalFrames,186);
 const check=await ok('studio_check_project',{catalogId:old.receipt.catalogId});await ok('studio_open_project',{catalogId:old.receipt.catalogId,expectedRevision:8,validationFingerprint:check.fingerprint});
 const resumed=await ok('studio_save_source_only_project',args(draft,9));assert.equal(resumed.state.sourceDocument,draft);assert.equal(resumed.state.firstImageDrafts.length,2);assert.equal(resumed.state.timeline.totalFrames,186);assert.equal(resumed.state.shots.filter(s=>s.nativePpfLockVerified).length,0);assert.equal(resumed.state.reviews['image:1'].locked,true);
 const final=await ok('studio_native_workspace',{...pin,expectedRevision:10});assert.equal(final.workspace.clips.video.length,2);assert.equal(final.workspace.counts.verifiedNativeLocks,0);
 const bad=await rpc('studio_save_beats',{expectedRevision:10,ppfSha256:sha(draft),beats:[{shot:1}]});assert.equal(bad.isError,true);
 const wav=Buffer.alloc(44+48000*2);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(48000,24);wav.writeUInt32LE(96000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(96000,40);
 const decoded=spawnSync('ffmpeg',['-v','error','-i','pipe:0','-f','s16le','pipe:1'],{input:wav});assert.equal(decoded.status,0);assert.equal(decoded.stdout.length,96000);
 const audio=await ok('studio_import_audio',{expectedRevision:10,ppfSha256:sha(draft),shot:1,label:'Fictional one-second PCM silence',mime:'audio/wav',sha256:sha(wav),base64:wav.toString('base64'),decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:sha(wav),sampleRate:48000,channels:1,samples:48000}});
 assert.equal(audio.asset.beatId,null);assert.equal(audio.asset.workingCopyId,a.record.id);
 const lockArgs={expectedRevision:11,ppfSha256:sha(draft),audioAssetId:audio.asset.id,mediaSha256:sha(wav)};
 assert.equal((await rpc('studio_apply_action',{...lockArgs,operation:'attach-audio',lane:'dialogue',startFrame:0,durationFrames:24})).isError,true);
 await ok('studio_apply_action',{...lockArgs,operation:'lock-audio'});
 await ok('studio_apply_action',{...lockArgs,expectedRevision:12,operation:'attach-audio',lane:'dialogue',startFrame:0,durationFrames:24,sourceInFrame:0});
 const plan=await ok('studio_prepare_render',{});assert.equal(plan.plan.approval,'editorial-draft-only');assert.equal(plan.plan.totalFrames,186);assert.equal(plan.plan.audio,'verified-audio-mix-48k');assert.equal(plan.plan.tracks.video.length,2);assert.equal(plan.plan.tracks.dialogue.length,1);assert.equal(plan.plan.audioAssets[0].sha256,sha(wav));
 const bytes=await ok('studio_get_audio',{audioAssetId:audio.asset.id});assert.equal(bytes.asset.sha256,sha(wav));assert.equal(bytes.readbackVerified,true);assert.equal(bytes.locked,true);

});
test('MB02 global 26/27 audio works; independently locked later stills append without shifting first 162 frames or sound',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)),worker=createProductionNativeWorker(app,html),{BUCKET}=bucket();
 const rpc=async(name,arguments_={},uid='film-fictional')=>{const response=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:8,method:'tools/call',params:{name,arguments:arguments_}})}),{BUCKET});return (await response.json()).result;};
 const ok=async(name,args)=>{const r=await rpc(name,args);assert.ok(r.structuredContent&&!r.isError,JSON.stringify(r));return r.structuredContent;};
 const fail=async(name,args,uid)=>{const r=await rpc(name,args,uid);assert.equal(r.isError,true,JSON.stringify(r));return r.content[0].text;};
 const priorSaved=await ok('studio_save_source_only_project',args(prior,0)),created=await ok('studio_save_source_only_project',args(draft,1));
 const pin={projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft)},scope={...pin,block:1,miniBlock:2};let revision=2;
 const reg=async(n,c)=>{const x=await ok('studio_register_first_image_draft',imgArgs(revision,n,png(c),{miniBlock:2,passageIds:['p2']}));revision++;return x.record;};
 const lock=async(r)=>{await ok('studio_native_set_image_lock',{...scope,expectedRevision:revision,shot:r.shot,mediaSha256:r.sha256,operation:'approve-lock',reason:'',confirmed:true});revision++;};
 const a=await reg(1,10),b=await reg(2,20);await lock(a);await lock(b);
 const read=await ok('studio_native_workspace',{...pin,expectedRevision:revision});assert.deepEqual(read.workspace.shots.map(x=>x.engineShot),[26,27]);assert.equal(read.workspace.counts.verifiedNativeLocks,0);
 const initial=await ok('studio_assemble_block_picture',{...pin,block:1,expectedRevision:revision,confirmed:true,clips:[{engineShot:26,sha256:a.sha256,durationFrames:72},{engineShot:27,sha256:b.sha256,durationFrames:90}]});revision++;assert.equal(initial.timeline.totalFrames,162);
 const silentPlan=await ok('studio_prepare_render',{});const folder=mkdtempSync(join(tmpdir(),'fictional-pp-render-'));
 let mp4;try{
  const f1=join(folder,'a.png'),f2=join(folder,'b.png'),out=join(folder,'cut.mp4');writeFileSync(f1,png(10));writeFileSync(f2,png(20));
  const render=spawnSync('ffmpeg',['-v','error','-loop','1','-framerate','24','-t','3','-i',f1,'-loop','1','-framerate','24','-t','3.75','-i',f2,'-filter_complex','[0:v]scale=1920:1080,setsar=1[v0];[1:v]scale=1920:1080,setsar=1[v1];[v0][v1]concat=n=2:v=1:a=0[v]','-map','[v]','-r','24','-frames:v','162','-c:v','libx264','-pix_fmt','yuv420p','-preset','ultrafast','-an','-movflags','+faststart',out]);
  assert.equal(render.status,0,render.stderr?.toString());
  const decoded=spawnSync('ffmpeg',['-v','error','-i',out,'-f','null','-']);assert.equal(decoded.status,0,decoded.stderr?.toString());mp4=readFileSync(out);
 }finally{rmSync(folder,{recursive:true,force:true});}
 const attached=await ok('studio_attach_render',{expectedRevision:revision,ppfSha256:sha(draft),fingerprint:silentPlan.fingerprint,sha256:sha(mp4),base64:mp4.toString('base64'),decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:sha(mp4),frames:162,fingerprint:silentPlan.fingerprint}});revision++;
 assert.equal((await ok('studio_get_state')).timeline.renderStatus,'current');assert.equal((await ok('studio_get_render')).sha256,sha(mp4));
 const wav=Buffer.alloc(44+48000*2);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(48000,24);wav.writeUInt32LE(96000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(96000,40);
 const decoded=spawnSync('ffmpeg',['-v','error','-i','pipe:0','-f','s16le','pipe:1'],{input:wav});assert.equal(decoded.status,0);assert.equal(decoded.stdout.length,96000);
 const audioArgs=(shot)=>({expectedRevision:revision,ppfSha256:sha(draft),shot,label:'Fictional PCM silence',mime:'audio/wav',sha256:sha(wav),base64:wav.toString('base64'),decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:sha(wav),sampleRate:48000,channels:1,samples:48000}});
 for(const bad of [0,25,28,2401])await fail('studio_import_audio',audioArgs(bad));
 for(const [shot,frame,r] of [[26,0,a],[27,72,b]]){
  const audio=await ok('studio_import_audio',audioArgs(shot));revision++;
  assert.equal(audio.asset.shot,shot);assert.equal(audio.asset.workingCopyId,r.id);assert.equal(audio.asset.beatId,null);
  const act={expectedRevision:revision,ppfSha256:sha(draft),audioAssetId:audio.asset.id,mediaSha256:sha(wav)};
  await fail('studio_apply_action',{...act,operation:'attach-audio',lane:'dialogue',startFrame:frame,durationFrames:24});
  await ok('studio_apply_action',{...act,operation:'lock-audio'});revision++;
  await ok('studio_apply_action',{...act,expectedRevision:revision,operation:'attach-audio',lane:'dialogue',startFrame:frame,durationFrames:24,sourceInFrame:0});revision++;
 }
 const before=await ok('studio_get_state');assert.equal(before.timeline.totalFrames,162);
 const c=await reg(3,30),d=await reg(4,40);
 await fail('studio_register_first_image_draft',imgArgs(revision,3,png(55),{miniBlock:2,passageIds:['p2']}));
 let check=await ok('studio_check_block_picture',{...pin,block:1,expectedRevision:revision});assert.equal(check.canAppend,true);assert.ok(check.candidates.every(x=>!x.appendEligible));
 const append=(clips,extra={})=>({...pin,block:1,expectedRevision:revision,expectedTimelineRevision:before.timeline.revision,confirmed:true,clips,...extra});
 const clip=(r,n)=>({engineShot:25+r.shot,sha256:r.sha256,durationFrames:n});
 await fail('studio_append_block_picture',append([clip(c,72)])); // unlocked
 await lock(c);await lock(d);
 check=await ok('studio_check_block_picture',{...pin,block:1,expectedRevision:revision});assert.deepEqual(check.candidates.filter(x=>x.appendEligible).map(x=>x.engineShot),[28,29]);
 const lockedBefore=await ok('studio_get_state');
 for(const bad of [append([clip(c,72)],{expectedRevision:revision-1}),append([clip(c,72)],{expectedTimelineRevision:before.timeline.revision-1}),append([clip(c,72)],{ppfSha256:'f'.repeat(64)}),append([clip(a,72)]),append([clip(c,72),clip(c,72)]),append([clip(c,72)],{block:2}),append([clip(c,72)],{confirmed:false}),append([{...clip(c,72),sha256:d.sha256}])])await fail('studio_append_block_picture',bad);
 await fail('studio_append_block_picture',append([clip(c,72)]),'other-fictional');
 assert.deepEqual(await ok('studio_get_state'),lockedBefore);
 // Unlock a prior still: append must fail closed, then after explicit re-lock keep old cut and audio.
 await ok('studio_native_set_image_lock',{...scope,expectedRevision:revision,shot:1,mediaSha256:a.sha256,operation:'unlock',reason:'Fictional recheck',confirmed:true});revision++;
 check=await ok('studio_check_block_picture',{...pin,block:1,expectedRevision:revision});assert.equal(check.canAppend,false);
 await fail('studio_append_block_picture',append([clip(c,72)]));
 await lock(a);
 const preAppend=await ok('studio_get_state'),ap=await ok('studio_append_block_picture',append([clip(c,72),clip(d,90)]));revision++;
 assert.equal(ap.receipt.priorPictureFramesPreserved,162);assert.equal(ap.receipt.appendedFrames,162);assert.equal(ap.receipt.priorRenderPreserved,true);assert.equal(ap.timeline.totalFrames,324);assert.deepEqual(ap.timeline.render,preAppend.timeline.render);assert.equal(ap.timeline.render.sha256,sha(mp4));await fail('studio_get_render',{});
 assert.deepEqual(ap.timeline.tracks.video.slice(0,2),preAppend.timeline.tracks.video);
 for(const lane of ['dialogue','action','foley','ambience','music'])assert.deepEqual(ap.timeline.tracks[lane],before.timeline.tracks[lane]);
 const reopened=await ok('studio_get_state');assert.deepEqual(reopened.reviews,preAppend.reviews);assert.equal(reopened.sourceDocument,draft);assert.equal(reopened.project.sourceRevision,0);assert.equal(reopened.project.ppfSha256,sha(draft));assert.equal(reopened.firstImageDrafts.length,4);
 assert.deepEqual(reopened.timeline.tracks.video.map(x=>x.sourceShot.shot),[26,27,28,29]);assert.equal(reopened.timeline.renderStatus,'stale');
 const plan=await ok('studio_prepare_render',{});assert.equal(plan.plan.totalFrames,324);assert.equal(plan.plan.tracks.dialogue.length,2);
 const previous=await ok('studio_check_project',{catalogId:priorSaved.receipt.catalogId});await ok('studio_open_project',{catalogId:priorSaved.receipt.catalogId,expectedRevision:revision,validationFingerprint:previous.fingerprint});revision++;
 const resumed=await ok('studio_save_source_only_project',args(draft,revision));assert.equal(resumed.state.timeline.totalFrames,324);assert.equal(resumed.state.timeline.tracks.dialogue.length,2);assert.equal(resumed.state.sourceDocument,draft);assert.equal(resumed.state.firstImageDrafts.length,4);assert.equal(resumed.receipt.catalogId,created.receipt.catalogId);
});
