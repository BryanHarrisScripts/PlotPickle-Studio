import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
const older=process.env.PP353_OLD_ROOT,newer=process.env.PP353_NEW_ROOT,snapshot=process.env.PP353_SNAPSHOT;
assert.ok(older&&newer&&snapshot,'Actual production roots and fictional snapshot required');
const load=(r,p)=>import(pathToFileURL(join(r,p)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const [oldWorker,newWorker]=await Promise.all([load(older,'index.js'),load(newer,'index.js')]).then(xs=>xs.map(x=>x.default));
const oldPanel=(await load(older,'native/native-panel.mjs')).default;
const newSource=(await load(newer,'native/native-panel.mjs')).default;
const [oldWard,newWard,oldLearn,newLearn]=await Promise.all([load(older,'native/wardrobe-native-overlay.mjs'),load(newer,'native/wardrobe-native-overlay.mjs'),load(older,'native/integrated-learn-overlay.mjs'),load(newer,'native/integrated-learn-overlay.mjs')]);
const dynamicOld=oldLearn.augmentIntegratedLearnPanel(oldWard.augmentNativePanel(oldPanel));
const dynamicNew=newLearn.augmentIntegratedLearnPanel(newWard.augmentNativePanel(newSource));
const precomposed=(await load(newer,'native/native-panel-preassembled.mjs')).default;
const origin='https://plotpickle-studio-300.avairis.chatgpt.site',owner='synthetic-owner-a';
const snap=JSON.parse(readFileSync(snapshot,'utf8'));assert.equal(snap.srcScope.originalPin.projectId,'fictional-film');
const rows=new Map(snap.rows),before=new Map(snap.rows),reads=[],writes=[];
let n=0;
// Mock fixture storage only: the actual production activation gate is exercised.
// This is not proof of an actual owner's migration receipt or a hosted sign-in.
const cfg=JSON.parse(readFileSync(join(newer,'full-activation.mjs'),'utf8').match(/const cfg=(\{[^\n]+\});/)[1]);
const receiptKey='studio-migration/v1/'+encodeURIComponent(owner)+'/'+cfg.fingerprint+'/complete.json';
const fakeReceipt=JSON.stringify({...cfg,complete:true,objects:cfg.count,allOriginalBytesVerified:true});
let receiptEnabled=true;
const bucket={async get(k){reads.push(k);if(k===receiptKey&&receiptEnabled)return{json:async()=>JSON.parse(fakeReceipt)};let v=rows.get(k);return v?{etag:v.etag,text:async()=>v.text,json:async()=>JSON.parse(v.text)}:null},async put(k,text,opt={}){const old=rows.get(k),c=opt.onlyIf;if(c?.etagDoesNotMatch==='*'&&old||c?.etagMatches&&old?.etag!==c.etagMatches)return null;const etag='startup-'+(++n);rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k);writes.push(k)},async list({prefix}){return{objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}}};
async function raw(worker,method,params={},uid=owner,requestOrigin=origin,path='/mcp'){const headers={'content-type':'application/json',origin:requestOrigin};if(uid)headers['oai-authenticated-user-id']=uid;const r=await worker.fetch(new Request(origin+path,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),{BUCKET:bucket},{});return {status:r.status,j:await r.json()}}
async function call(worker,name,arguments_,uid=owner){const r=await raw(worker,'tools/call',{name,arguments:arguments_},uid);assert.equal(r.status,200,JSON.stringify(r.j).slice(0,400));assert.ok(r.j.result?.structuredContent&&!r.j.result?.isError,r.j.result?.content?.[0]?.text);return r.j.result.structuredContent;}
const normalize=o=>JSON.stringify(o).replaceAll('3.1.52','3.1.53');
test('full entry precomposition byte-identical, old behavior unchanged except version and alias',async()=>{
 assert.equal(precomposed,dynamicNew);assert.equal(dynamicNew,dynamicOld.replaceAll('3.1.52','3.1.53'));assert.equal(Buffer.byteLength(precomposed),3378101);assert.ok(Buffer.byteLength(precomposed)<3400000);assert.equal(sha(precomposed),'d21d5b77caa7f38ddb9f7c1883c38d8abc638418066e3473368a46e4fd03b65d');
 const oldTools=(await raw(oldWorker,'tools/list')).j.result.tools,newTools=(await raw(newWorker,'tools/list')).j.result.tools;
 assert.equal(normalize(oldTools),JSON.stringify(newTools));assert.ok(!newTools.some(t=>/^qa251|^qa152/.test(t.name)));assert.ok(newTools.some(t=>t.name==='studio_read_separate_audio_scope'));
 const discover=(await raw(newWorker,'server/discover')).j.result;assert.equal(discover.serverInfo.version,'3.1.53');
 const home=newTools.find(t=>t.name==='open_studio_home')._meta.ui.resourceUri;
 for(const uri of [home,home.replace('3.1.53','3.1.52'),home.replace('3.1.53','3.1.51')]){
  const result=(await raw(newWorker,'resources/read',{uri})).j.result;assert.equal(result.contents[0].text,precomposed);
 }
 const graphQuestion={query:'eye trace',stage:'Edit'};
 const x=await call(newWorker,'studio_learn_in_action',graphQuestion);
 assert.equal(x.groups['optional-reference'].length,1);assert.deepEqual(x.trace.applied,[]);assert.deepEqual(x.trace.consulted,[]);
 assert.equal(writes.length,0);
 console.log('Actual full-entry discovery',newTools.length,'tools, exact assembled UI and Graph lookup, zero writes',sha(precomposed));
});
test('actual migration gate and retired routes fail closed; static assets and WASM identical',async()=>{
 for(const p of ['/','/studio?story=FICTIONAL','/studio/old-action','/assets/composer-icon.png','/privacy/']) {
  const a=await oldWorker.fetch(new Request(origin+p),{BUCKET:bucket},{}),b=await newWorker.fetch(new Request(origin+p),{BUCKET:bucket},{});
  assert.equal(a.status,b.status,p);assert.equal(a.headers.get('location'),b.headers.get('location'),p);
  const bytesA=Buffer.from(await a.arrayBuffer()),bytesB=Buffer.from(await b.arrayBuffer());
  if(p==='/')assert.equal(bytesA.toString().replaceAll('3.1.52','3.1.53'),bytesB.toString());else assert.deepEqual(bytesA,bytesB,p);
 }
 assert.equal(sha(readFileSync(join(older,'voice/pocket-payload.wasm'))),sha(readFileSync(join(newer,'voice/pocket-payload.wasm'))));
 receiptEnabled=false;assert.equal((await raw(newWorker,'tools/list')).status,409);receiptEnabled=true;
 assert.equal((await raw(newWorker,'tools/list',{},'synthetic-other')).status,409);
 const untrusted=await raw(newWorker,'tools/call',{name:'studio_read_separate_audio_scope',arguments:{...snap.srcScope,acceptedPin:snap.acceptedPin}},owner,'https://untrusted.invalid');
 assert.ok(untrusted.status!==200||untrusted.j?.result?.isError||untrusted.j?.error);
 assert.equal(writes.length,0);assert.deepEqual(rows,before);
});
test('actual full production entry source audio scope/PCM stage/reopen/lock/place and prior state preserved',async()=>{
 const pin={...snap.srcScope,acceptedPin:snap.acceptedPin};
 const route='studio_read_separate_audio_scope',scope=await call(newWorker,route,pin),old=await call(oldWorker,route,pin);
 assert.deepEqual(scope,old);assert.equal(scope.eligibleAnchorCount,2);assert.equal(scope.audioPlacements.length,1);assert.equal(scope.totalFrames,504);
 const cas=r=>({...pin,expectedEngineRevision:r.engineRevision,expectedTimelineRevision:r.timelineRevision});
 // Diagnostic 0.5-second silence as valid PCM, parsed and decoded by ffmpeg in
 // the prior source fixture tests; run actual ffmpeg again for this exact WAV.
 const wav=Buffer.alloc(44+48000);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(48000,24);wav.writeUInt32LE(96000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(48000,40);
 const {spawnSync}=await import('node:child_process');const decoded=spawnSync('ffmpeg',['-nostdin','-v','error','-xerror','-i','pipe:0','-map','0:a:0','-f','s16le','pipe:1'],{input:wav,maxBuffer:1024*1024});assert.equal(decoded.status,0);assert.ok(decoded.stdout.equals(wav.subarray(44)));
 const hash=sha(wav),meta={...cas(scope),shot:scope.anchors[1].engineShot,label:'Fictional startup PCM',mime:'audio/wav',sha256:hash,totalBytes:wav.length,confirmed:true},payload={...meta,chunkIndex:0,chunkSha256:hash,base64:wav.toString('base64')};
 const bad=await raw(newWorker,'tools/call',{name:'studio_stage_separate_audio_chunk',arguments:{...payload,chunkSha256:'0'.repeat(64)}});assert.ok(bad.j.result?.isError);assert.equal(writes.length,0);
 await call(newWorker,'studio_stage_separate_audio_chunk',payload);
 const reg=await call(newWorker,'studio_commit_separate_audio',{...meta,decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:hash,sampleRate:48000,channels:1,samples:24000}});
 assert.ok(!reg.workingCopyLocked&&!reg.placed);const current=await call(newWorker,route,pin);const id=reg.audioAsset.id,read={...cas(current),audioAssetId:id,sha256:hash,offset:0,length:262144};
 assert.ok(Buffer.from((await call(newWorker,'studio_read_separate_audio_chunk',read)).base64,'base64').equals(wav));
 await call(newWorker,'studio_lock_separate_audio',{...cas(current),audioAssetId:id,sha256:hash,confirmed:true});const locked=await call(newWorker,route,pin);
 await call(newWorker,'studio_place_separate_audio',{...cas(locked),audioAssetId:id,sha256:hash,lane:'foley',startFrame:125,durationFrames:12,sourceInFrame:0,gainDb:-9,confirmed:true});
 const final=await call(newWorker,route,pin);assert.equal(final.totalFrames,504);assert.deepEqual(final.anchors,scope.anchors);assert.equal(final.audioPlacements.length,2);assert.deepEqual(final.audioPlacements[0],scope.audioPlacements[0]);
 assert.ok(Buffer.from((await call(newWorker,'studio_read_separate_audio_chunk',{...cas(final),audioAssetId:id,sha256:hash,offset:0,length:262144})).base64,'base64').equals(wav));
 assert.ok([...before].filter(([k])=>!k.includes('/engine/')).every(([k,v])=>JSON.stringify(rows.get(k))===JSON.stringify(v)));
 console.log('Actual production entry source-scoped exact audio, original picture and prior PCM unchanged',hash);
});
