import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [oldRoot,newRoot,fixtureRoot]=process.argv.slice(2);
assert.ok(oldRoot&&newRoot&&fixtureRoot,'Prior and candidate exact runtime roots and fictional QA fixture required');
const load=(r,p)=>import(pathToFileURL(resolve(r,p)));
const [{default:old},{default:current},{default:panel},{default:md},{default:seeds}]=await Promise.all([
load(oldRoot,'index.js'),load(newRoot,'index.js'),load(newRoot,'native/native-panel-preassembled.mjs'),load(fixtureRoot,'metadata.mjs'),load(fixtureRoot,'seed-imports.mjs')]);
const actor='synthetic-owner-a',origin='https://plotpickle-studio-300.avairis.chatgpt.site',sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(md.scope.originalPin.projectId,'fictional-film');
const rows=new Map();
const safe=k=>typeof k==='string'&&k.length<2000&&!k.includes('..')&&(k.startsWith('studio/v1/'+actor+'/')||k.startsWith('studio-isolated-intake/v1/'+actor+'/')||k.startsWith('studio-separate-production/v1/'+actor+'/'));
for(let i=0;i<seeds.length;i++){const {default:p}=await seeds[i]();const raw=gunzipSync(Buffer.from(p.base64,'base64'));assert.equal(sha(raw),p.sha256);assert.equal(p.sha256,md.seedParts[i].sha256);for(const [k,v] of JSON.parse(raw.toString('utf8'))){assert.ok(safe(k)&&!rows.has(k)&&!k.endsWith('/write-lock.json'));rows.set(k,v)}}
const before=new Map(rows),cfg=JSON.parse(readFileSync(join(newRoot,'full-activation.mjs'),'utf8').match(/const cfg=(\{[^\n]+\});/)[1]);
const key='studio-migration/v1/'+actor+'/'+cfg.fingerprint+'/complete.json';
const receipt=JSON.stringify({...cfg,complete:true,objects:cfg.count,allOriginalBytesVerified:true});
let writes=0,gets=0,hasReceipt=true;
const bucket={async get(k){gets++;const v=k===key?(hasReceipt?receipt:undefined):rows.get(k);return v===undefined?null:{etag:'fixture:'+k,text:async()=>v,json:async()=>JSON.parse(v)}},async list(o={}){return {objects:[...rows.keys()].filter(k=>k.startsWith(o.prefix??'')).map(key=>({key})),truncated:false}},async put(){writes++;throw Error('Read only')},async delete(){writes++;throw Error('Read only')}};
async function rpc(w,method,params={},who=actor){const r=await w.fetch(new Request(origin+'/mcp',{method:'POST',headers:{'content-type':'application/json',origin,'oai-authenticated-user-id':who},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),{BUCKET:bucket},{});return {status:r.status,body:await r.json()}}
async function call(w,name,arguments_={}){const r=await rpc(w,'tools/call',{name,arguments:arguments_});assert.equal(r.status,200);assert.ok(r.body.result?.structuredContent&&!r.body.result.isError,r.body.result?.content?.[0]?.text);return r.body.result.structuredContent}
const scope={...md.scope,acceptedPin:md.acceptedPin},boardScope={...md.scope,expectedWorkspaceRevision:md.workspaceRevision,projection:'production-board'};
test('exact production entry, same tools and version aliases, no write',async()=>{
 const newTools=['studio_begin_separate_opening_batch','studio_finish_separate_opening_batch_row','studio_save_separate_opening_batch','studio_place_separate_opening_batch','studio_verify_separate_opening_batch_row','studio_stage_separate_opening_batch_chunk','studio_advance_separate_opening_batch_job','studio_finish_separate_opening_batch_job'];
 const a=(await rpc(old,'tools/list')).body.result.tools,b=(await rpc(current,'tools/list')).body.result.tools;assert.deepEqual(a,b.filter(t=>!newTools.includes(t.name)));assert.deepEqual(b.filter(t=>newTools.includes(t.name)).map(t=>t.name).sort(),newTools.slice().sort());
 assert.equal((await rpc(current,'server/discover')).body.result.serverInfo.version,'3.1.57');
 const home=b.find(t=>t.name==='open_studio_home')._meta.ui.resourceUri;
 for(const uri of [home,home.replace('3.1.57','3.1.56'),home.replace('3.1.57','3.1.55'),home.replace('3.1.57','3.1.54')]) assert.equal((await rpc(current,'resources/read',{uri})).body.result.contents[0].text,panel);
 assert.equal(sha(panel),'308bd9bf7bf0d4f73aba6de794289c397f6a8daee41f76facd2af45b45d667bc');assert.equal(Buffer.byteLength(panel),3389626);
 assert.ok(panel.includes('Read-only selected clip')&&panel.includes('no word-level timing'));
 assert.equal((await call(current,'open_studio_home')).releaseTarget,'3.1.57');
 hasReceipt=false;assert.equal((await rpc(current,'tools/list')).status,409);hasReceipt=true;assert.equal((await rpc(current,'tools/list',{},'synthetic-other')).status,409);assert.equal(writes,0);
});
async function ranges(name,args,len,hash){const chunks=[];for(let offset=0;offset<len;offset+=262144){const r=await call(current,name,{...args,offset,length:262144});const b=Buffer.from(r.base64,'base64');assert.equal(r.offset,offset);assert.equal(b.length,Math.min(262144,len-offset));assert.equal(sha(b),r.rangeSha256);chunks.push(b)}assert.equal(sha(Buffer.concat(chunks)),hash)}
test('selected exact still/motion screenplay evidence and prior PCM untouched across versions',async()=>{
 const a=await call(old,'studio_read_separate_production_state',boardScope),b=await call(current,'studio_read_separate_production_state',boardScope);assert.deepEqual(a,b);assert.deepEqual(b.production,md.baseline);assert.equal(b.engineRevision,11);assert.equal(b.timelineRevision,4);assert.equal(b.production.totalFrames,504);
 for(const x of b.production.inventory){const address={block:x.block,miniBlock:x.miniBlock,shot:x.shot};const d=await call(current,'open_separate_opening_still',{...scope,...address}),oldD=await call(old,'open_separate_opening_still',{...scope,...address});assert.deepEqual(d,oldD);assert.equal(d.readbackVerified,true);assert.equal(d.openingImage.workingCopyLocked,true);assert.equal(d.openingImage.originalBytesVerified,true);assert.equal(d.engineRevision,b.engineRevision);assert.equal(d.timelineRevision,b.timelineRevision);assert.equal(d.openingClip.startFrame,x.startFrame);assert.equal(d.openingClip.frames,x.frames);for(const id of x.passageIds)assert.equal(d.openingEvidence.filter(p=>p.id===id).length,1);await ranges('studio_read_separate_opening_chunk',{...scope,...address,id:x.id,sha256:x.sha256,expectedEngineRevision:b.engineRevision},x.bytes,x.sha256);
 if(x.motion){const m=x.motion;await ranges('studio_read_separate_motion_chunk',{...scope,expectedEngineRevision:b.engineRevision,expectedTimelineRevision:b.timelineRevision,shot:x.engineShot,stillSha256:x.sha256,sha256:m.sha256,totalBytes:m.bytes,durationFrames:m.frames},m.bytes,m.sha256);}}
 const audio=await call(current,'studio_read_separate_audio_scope',scope);assert.equal(audio.audioPlacements.length,1);assert.deepEqual(audio,await call(old,'studio_read_separate_audio_scope',scope));
 const q=await call(current,'studio_learn_in_action',{query:'motion intent versus result',stage:'Edit'});assert.ok(q.groups['optional-reference'].some(x=>x.source.sha256==='2b99503f11aacbdaaa456ec434c06fcfd87fb7dfa5a8ef17f80ba171b8e985c4'));
 assert.equal(writes,0);assert.deepEqual(rows,before);console.log('Fictional exact full-entry readbacks, unchanged source/timeline/PCM, zero writes',gets);
});
