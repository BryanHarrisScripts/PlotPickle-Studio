import {buildPrivateExportZip} from './runtime/native/private-export-zip.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=process.env.PLOTPICKLE_SCENE_PASS_KIT||fileURLToPath(new URL('.',import.meta.url));
if(!root)throw Error('Set PLOTPICKLE_SCENE_PASS_KIT to the verified extracted clean 3.0.12 kit');
const load=relative=>import(pathToFileURL(resolve(root,relative)).href);
const {default:engine}=await load('runtime/studio.mjs');
const {default:panel}=await load('runtime/native/native-panel.mjs');
const {augmentNativePanel}=await load('runtime/native/wardrobe-native-overlay.mjs');
const {augmentIntegratedLearnPanel}=await load('runtime/native/integrated-learn-overlay.mjs');
const {createProductionNativeWorker}=await load('runtime/native/production-native-worker.mjs');
const app=createProductionNativeWorker(engine,augmentIntegratedLearnPanel(augmentNativePanel(panel)));
import {propose,review,next} from './skills-overlay/skills/plotpickle-editor/scripts/scene-pass.mjs';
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
import {deflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,unlinkSync,rmdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

function pngChunk(tag,data){const type=Buffer.from(tag),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1;}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([n,type,data,crc]);}
function png(color=20,filter=0){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(2);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',deflateSync(Buffer.from([filter,color,10,5,color,10,5]))),pngChunk('IEND',Buffer.alloc(0))]);}
const imgArgs=(revision,shot=1,bytes=png(),extra={})=>({projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft),expectedRevision:revision,block:1,miniBlock:1,shot,passageIds:['p1'],sha256:sha(bytes),mime:'image/png',base64:bytes.toString('base64'),label:'Fictional shot '+shot,confirmed:true,...extra});
const renderer=fileURLToPath(new URL('./skills-overlay/skills/plotpickle-editor/scripts/render-studio-draft.mjs',import.meta.url));
const audio=(amplitude,period)=>{
 const n=48000,buf=Buffer.alloc(44+n*2);buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(48000,24);buf.writeUInt32LE(96000,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)buf.writeInt16LE((i%period<period/2?1:-1)*amplitude,44+i*2);
 return buf;
};
const ev=bytes=>{const r=spawnSync('ffmpeg',['-v','error','-xerror','-i','pipe:0','-f','s16le','pipe:1'],{input:bytes});assert.equal(r.status,0);assert.equal(r.stdout.length,96000);return {fullDecode:true,decoder:'ffmpeg',mediaSha256:sha(bytes),sampleRate:48000,channels:1,samples:48000}};
test('actual host Scene Pass: one reviewed playable audition, six idempotent audio steps plus final render; original picture/voice unchanged',async t=>{
 const {BUCKET}=bucket(),env={BUCKET};
 const ok=async(n,a={})=>assertOk(await call(env,n,a));
 const fail=async(n,a={})=>assertErr(await call(env,n,a));
 const dir=mkdtempSync(join(tmpdir(),'pp-scene-pass-fixture-'));
 t.after(()=>{for(const f of readdirSync(dir))unlinkSync(join(dir,f));rmdirSync(dir);});
 await ok('studio_save_source_only_project',args(prior,0));await ok('studio_save_source_only_project',args(draft,1));
 const sourcePin={projectId:'fictional-new-lantern',sourceRevision:0,ppfSha256:sha(draft)},scope={...sourcePin,block:1,miniBlock:2};let rev=2;
 const records=[];
 for(const [i,c] of [[1,10],[2,220]]){
  const r=await ok('studio_register_first_image_draft',imgArgs(rev++,i,png(c),{miniBlock:2,passageIds:['p2']}));records.push(r.record);
  await ok('studio_native_set_image_lock',{...scope,expectedRevision:rev++,shot:i,mediaSha256:r.record.sha256,operation:'approve-lock',reason:'',confirmed:true});
 }
 await ok('studio_assemble_block_picture',{...sourcePin,block:1,expectedRevision:rev++,confirmed:true,clips:records.map((r,i)=>({engineShot:26+i,sha256:r.sha256,durationFrames:i?90:72}))});
 const voice=audio(2500,24),rain=audio(1000,37),score=audio(1200,63); // technical PCM test signals, not generated music
 const audioBytes=new Map([[sha(voice),voice],[sha(rain),rain],[sha(score),score]]);
 const initial=await ok('studio_import_audio',{expectedRevision:rev++,ppfSha256:sha(draft),shot:26,label:'Existing fictional voice test signal',mime:'audio/wav',sha256:sha(voice),base64:voice.toString('base64'),decodeEvidence:ev(voice)});
 const a={ppfSha256:sha(draft),audioAssetId:initial.asset.id,mediaSha256:sha(voice)};
 await ok('studio_apply_action',{...a,expectedRevision:rev++,operation:'lock-audio'});
 await ok('studio_apply_action',{...a,expectedRevision:rev++,operation:'attach-audio',lane:'dialogue',startFrame:42,durationFrames:24,sourceInFrame:0,gainDb:0});
 const baseline=await ok('studio_get_state'),prepared=await ok('studio_prepare_render');
 const inputs=[];
 for(const [i,r] of records.entries()){
  const got=await ok('studio_read_first_image_draft',{...sourcePin,expectedRevision:rev,id:r.id});
  const original=Buffer.from(got.dataUrl.split(',')[1],'base64');assert.equal(sha(original),r.sha256);
  await ok('studio_verify_working_copy_lock',{shot:26+i,ppfSha256:sha(draft),mediaSha256:r.sha256});
  const f=join(dir,'image-'+i+'.png');writeFileSync(f,original);inputs.push({clipId:prepared.plan.tracks.video[i].id,path:f});
 }
 const candidates=[{label:'Fictional rain ambience test',shot:26,passageIds:['p2'],sha256:sha(rain),mime:'audio/wav',sampleRate:48000,channels:1,samples:48000,lane:'ambience',startFrame:0,durationFrames:24,sourceInFrame:0,gainDb:-8},{label:'Fictional score test signal',shot:27,passageIds:['p2'],sha256:sha(score),mime:'audio/wav',sampleRate:48000,channels:1,samples:48000,lane:'music',startFrame:72,durationFrames:24,sourceInFrame:0,gainDb:-12}];
 const brief='Hold the established picture and voice; audition two quiet additional sound layers.';
 const request={state:baseline,prepared,brief,candidates};
 const proposal=propose(request);
 const render=(prep,name,mode)=>{
  const audioInputs=prep.plan.audioAssets.map((a,i)=>{const f=join(dir,name+'-audio-'+i+'.wav');const bytes=audioBytes.get(a.sha256);assert.ok(bytes);writeFileSync(f,bytes);return {audioAssetId:a.id,path:f}});
  const output=join(dir,name+'.mp4'),r=spawnSync(process.execPath,[renderer],{input:JSON.stringify({prepared:prep,inputs,audioInputs,output,...(mode?{mode}:{})}),encoding:'utf8',maxBuffer:8*1024*1024});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);
 };
 const previewReceipt=render(proposal.previewPrepared,'audition','scene-pass-preview');
 assert.equal(previewReceipt.approval,'scene-pass-review-preview-only');assert.equal(previewReceipt.decodeEvidence.frames,162);assert.equal(previewReceipt.decodeEvidence.audioSources.length,3);
 assert.deepEqual(await ok('studio_get_state'),baseline); // no Studio write before decision
 const reviewed=review({...request,previewReceipt});assert.equal(reviewed.approval,'not-authorized');
 const common={baseline,reviewed:reviewed.reviewed,reviewedFingerprint:reviewed.reviewedFingerprint};
 const authorization={confirmed:true,reviewedFingerprint:reviewed.reviewedFingerprint,creatorDecisionRef:'fictional explicitly approved reviewed candidates and placements'};
 const check=(state,extras={})=>next({...common,state,authorization,...extras});
 assert.throws(()=>next({...common,state:baseline,authorization:{confirmed:false}}),/authorization/);
 assert.throws(()=>check(baseline,{reviewed:{...reviewed.reviewed,brief:'changed'}}),/authorization/);
 assert.throws(()=>check({...baseline,revision:baseline.revision+1}),/drift/);
 const different=structuredClone(baseline);different.project.id='different-fictional';assert.throws(()=>check(different),/scope changed/);
 const edited=structuredClone(baseline);edited.timeline.tracks.video[0].durationFrames--;assert.throws(()=>check(edited),/picture/);
 assert.throws(()=>propose({...request,candidates:[candidates[0],candidates[0]]}),/Duplicate/);
 assert.throws(()=>review({...request,previewReceipt:{...previewReceipt,sha256:'f'.repeat(64)}}),/preview receipt/);
 // A preview fingerprint is deliberately not a native attachment fingerprint.
 await fail('studio_attach_render',{expectedRevision:rev,ppfSha256:sha(draft),fingerprint:previewReceipt.fingerprint,sha256:previewReceipt.sha256,base64:readFileSync(previewReceipt.output).toString('base64'),decodeEvidence:previewReceipt.decodeEvidence});
 let writes=0;
 for(let i=0;i<6;i++){
  const current=await ok('studio_get_state'),step=check(current);assert.equal(step.status,'next');
  if(step.tool==='studio_import_audio'){
   const bytes=audioBytes.get(step.args.sha256);assert.ok(bytes);await ok(step.tool,{...step.args,base64:bytes.toString('base64'),decodeEvidence:ev(bytes)});
   // Simulate lost response: fresh read returns same imported asset, next lock, never repeat import.
   const recovered=await ok('studio_get_state');assert.equal(check(recovered).args.operation,'lock-audio');
   await fail(step.tool,{...step.args,expectedRevision:recovered.revision,base64:bytes.toString('base64'),decodeEvidence:ev(bytes)});
   const corrupt=structuredClone(recovered);corrupt.audioAssets.at(-1).sha256='b'.repeat(64);assert.throws(()=>check(corrupt),/asset import|Candidate/);
  }else{
   await ok(step.tool,step.args);
   const fresh=await ok('studio_get_state');
   await fail(step.tool,{...step.args,expectedRevision:fresh.revision}); // duplicate lock/placement blocked
   if(step.args.operation==='attach-audio'){const duplicate=structuredClone(fresh);duplicate.timeline.tracks[step.args.lane].push({...duplicate.timeline.tracks[step.args.lane].at(-1),id:'duplicate'});assert.throws(()=>check(duplicate),/Duplicate/);}
  }
  writes++;
 }
 assert.equal(writes,6);
 const current=await ok('studio_get_state');assert.equal(current.revision,baseline.revision+6);assert.equal(current.timeline.revision,baseline.timeline.revision+2);
 assert.deepEqual(current.timeline.tracks.video,baseline.timeline.tracks.video);assert.deepEqual(current.timeline.tracks.dialogue,baseline.timeline.tracks.dialogue);
 assert.equal(current.timeline.tracks.ambience.length,1);assert.equal(current.timeline.tracks.music.length,1);assert.equal(current.sourceDocument,draft);
 assert.equal(check(current).tool,'studio_prepare_render');
 const final=await ok('studio_prepare_render');assert.equal(check(current,{prepared:final}).status,'render-local');
 const receipt=render(final,'final');
 assert.throws(()=>check(current,{prepared:final,finalReceipt:previewReceipt}),/final native-plan/);
 const action=check(current,{prepared:final,finalReceipt:receipt});assert.equal(action.tool,'studio_attach_render');
 await ok(action.tool,{...action.args,base64:readFileSync(receipt.output).toString('base64')});
 const savedState=await ok('studio_get_state'),readback=await ok('studio_get_render'),reprepared=await ok('studio_prepare_render');
 const result=check(savedState,{prepared:reprepared,finalReceipt:receipt,renderReadback:readback});
 assert.equal(result.status,'complete');assert.equal(result.frames,162);assert.equal(result.studioRevision,baseline.revision+7);assert.equal(result.timelineRevision,baseline.timeline.revision+2);
 assert.equal(savedState.sourceDocument,draft);assert.deepEqual(savedState.timeline.tracks.video,baseline.timeline.tracks.video);assert.deepEqual(savedState.timeline.tracks.dialogue,baseline.timeline.tracks.dialogue);
 assert.deepEqual(savedState.shots.map(({beat,...raw})=>raw),baseline.shots.map(({beat,...raw})=>raw));assert.equal(result.renderSha256,receipt.sha256);
 assert.equal(check(await ok('studio_get_state'),{prepared:await ok('studio_prepare_render'),finalReceipt:receipt,renderReadback:await ok('studio_get_render')}).status,'complete');
 const exportPin={projectId:sourcePin.projectId,ppfSha256:sourcePin.ppfSha256,sourceRevision:0,expectedRevision:savedState.revision};
 const noDraft=await ok('studio_native_export_package',{...exportPin,includeDraftReel:false});
 assert.equal(noDraft.manifest.items.find(x=>x.kind==='pitch-reel').status,'not-approved');
 assert.equal(noDraft.files.length,1);assert.equal(noDraft.files[0].name,'screenplay-source-passages.json');
 const exportPkg=await ok('studio_native_export_package',{...exportPin,includeDraftReel:true});
 assert.equal(exportPkg.files.length,2);assert.equal(exportPkg.manifest.items.find(x=>x.kind==='pitch-reel').approval,'editorial-draft-only');
 const reel=exportPkg.files.find(x=>x.name==='pitch-reel-editorial-draft.mp4');
 assert.equal(reel.sha256,receipt.sha256);assert.deepEqual(Buffer.from(reel.base64,'base64'),readFileSync(receipt.output));
 const script=JSON.parse(Buffer.from(exportPkg.files.find(x=>x.name==='screenplay-source-passages.json').base64,'base64').toString('utf8'));
 assert.equal(script.passages[1].text,'A lantern glows.');assert.equal(script.source.ppfSha256,sha(draft));
 assert.equal(exportPkg.manifest.items.find(x=>x.kind==='pitch-deck').status,'missing');
 assert.equal(exportPkg.manifest.items.find(x=>x.kind==='poster-key-art').status,'missing');
 assert.equal(exportPkg.manifest.items.find(x=>x.kind==='screenplay-original').status,'missing');
 assert.equal(exportPkg.manifest.sharing.remoteLink,false);
 const zip=await buildPrivateExportZip(exportPkg,exportPin);assert.equal(sha(zip.bytes),zip.sha256);
 writeFileSync(join(dir,zip.filename),zip.bytes);
 const verify=spawnSync(process.platform==='win32'?'py':'python3',[...(process.platform==='win32'?['-3.14']:[]),'-c','import hashlib,json,sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); m=json.loads(z.read("MANIFEST.json")); assert z.testzip() is None; assert set(z.namelist())==set(["MANIFEST.json"]+[f["name"] for f in m["files"]]); assert all(hashlib.sha256(z.read(f["name"])).hexdigest()==f["sha256"] for f in m["files"]); print("Verified ZIP:",z.namelist())',join(dir,zip.filename)],{encoding:'utf8'});
 assert.equal(verify.status,0,verify.stderr);t.diagnostic(verify.stdout.trim());
 await assert.rejects(buildPrivateExportZip(exportPkg,{...exportPin,expectedRevision:0}),/source/);
 const bad=structuredClone(exportPkg);bad.files[0].base64=bad.files[0].base64.replace(/^./,bad.files[0].base64[0]==='A'?'B':'A');
 await assert.rejects(buildPrivateExportZip(bad,exportPin),/hash/);
 await fail('studio_native_export_package',{...exportPin,expectedRevision:0,includeDraftReel:true});
 await fail('studio_native_export_package',{...exportPin,projectId:'foreign-story',includeDraftReel:true});
 const foreign=await call(env,'studio_native_export_package',{...exportPin,includeDraftReel:true},'other-fictional-owner');assertErr(foreign);
 assert.deepEqual(await ok('studio_get_state'),savedState);
 t.diagnostic('One fictional recorded decision; 6 exact audio writes + 1 attached final render, prior 2 pictures and 1 voice track unchanged, 162 frames; repeated resume complete without writes.');
});
