import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {deflateSync} from 'node:zlib';
const root=process.env.PP354_RUNTIME,oldroot=process.env.PP354_OLD_RUNTIME,snapshot=process.env.PP354_SNAPSHOT,motionPath=process.env.PP354_MOTION_FILE;
assert.ok(root&&oldroot&&snapshot&&motionPath,'Exact fictional full production roots, snapshot and prior motion required');
const load=(r,p)=>import(pathToFileURL(join(r,p))),sha=b=>createHash('sha256').update(b).digest('hex');
const newWorker=(await load(root,'index.js')).default,oldWorker=(await load(oldroot,'index.js')).default;
let worker=newWorker;
const snap=JSON.parse(readFileSync(snapshot,'utf8'));assert.equal(snap.srcScope.originalPin.projectId,'fictional-film');
const owner='synthetic-owner-a',origin='https://plotpickle-studio-300.avairis.chatgpt.site';
const rows=new Map(snap.rows),original=new Map(snap.rows),writes=[];let n=0;
const cfg=JSON.parse(readFileSync(join(root,'full-activation.mjs'),'utf8').match(/const cfg=(\{[^\n]+\});/)[1]);
const receiptKey='studio-migration/v1/'+encodeURIComponent(owner)+'/'+cfg.fingerprint+'/complete.json';
const fakeReceipt=JSON.stringify({...cfg,complete:true,objects:cfg.count,allOriginalBytesVerified:true});
const bucket={
 async get(k){if(k===receiptKey)return{json:async()=>JSON.parse(fakeReceipt)};const v=rows.get(k);return v?{etag:v.etag,text:async()=>v.text,json:async()=>JSON.parse(v.text)}:null},
 async put(k,text,opt={}){const old=rows.get(k),c=opt.onlyIf;if(c?.etagDoesNotMatch==='*'&&old||c?.etagMatches&&old?.etag!==c.etagMatches)return null;const etag='direct-still-'+(++n);rows.set(k,{text,etag});writes.push(k);return {etag}},
 async delete(k){rows.delete(k);writes.push(k)},
 async list({prefix}){return{objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}}
};
async function raw(method,params={},uid=owner,w=worker){const headers={'content-type':'application/json',origin};if(uid)headers['oai-authenticated-user-id']=uid;const r=await w.fetch(new Request(origin+'/mcp',{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),{BUCKET:bucket},{});return {status:r.status,j:await r.json()};}
async function call(name,arguments_,uid=owner){const r=await raw('tools/call',{name,arguments:arguments_},uid);assert.equal(r.status,200,JSON.stringify(r.j).slice(0,300));assert.ok(r.j.result?.structuredContent&&!r.j.result?.isError,r.j.result?.content?.[0]?.text);return r.j.result.structuredContent}
async function denied(name,args,uid=owner){const before=writes.length,r=await raw('tools/call',{name,arguments:args},uid);assert.ok(r.status!==200||r.j.result?.isError||r.j.error,JSON.stringify(r.j).slice(0,300));assert.equal(writes.length,before,'Denied direct operation wrote unexpectedly')}
const open='open_separate_opening_still',stage='studio_agent_stage_separate_opening_chunk',reg='studio_agent_register_separate_opening_image',read='studio_agent_read_separate_opening_chunk',lock='studio_agent_lock_separate_opening_image',place='studio_agent_plan_separate_opening_still';
const scope={...snap.srcScope,acceptedPin:snap.acceptedPin},scopeRead='studio_read_separate_audio_scope',boardArgs={...snap.srcScope,projection:'production-board',expectedWorkspaceRevision:snap.revision},board='studio_read_separate_production_state';
const cas=q=>({expectedEngineRevision:q.engineRevision,expectedTimelineRevision:q.timelineRevision});
function png(w,h,seed){const chunk=(tag,data)=>{const a=Buffer.alloc(8),c=Buffer.alloc(4);a.writeUInt32BE(data.length);a.write(tag,4);let crc=0xffffffff;for(const x of Buffer.concat([a.subarray(4),data])){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}c.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([a,data,c])};const header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=2;let x=seed>>>0;const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)for(let i=1;i<=w*3;i++){x^=x<<13;x^=x>>>17;x^=x<<5;raw[y*(w*3+1)+i]=x&255}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
function run(command,args,input){const q=spawnSync(command,args,{input,maxBuffer:16*1024*1024});assert.equal(q.status,0,q.stderr?.toString());return q.stdout}
const ffhash=run('ffmpeg',['-nostdin','-v','error','-i',motionPath,'-map','0:v:0','-f','framehash','-hash','sha256','-']).toString().split(/\r?\n/).filter(x=>/^0,/.test(x)).map(x=>x.split(',').at(-1).trim());
const motion=readFileSync(motionPath),mv=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',motionPath])).streams[0];assert.equal(ffhash.length,120);assert.notEqual(ffhash[0],ffhash.at(-1));
async function priorMotion(){const q=await call(scopeRead,scope),first=q.anchors[0],id={...scope,...cas(q),shot:first.engineShot,stillSha256:first.sha256,durationFrames:120,sha256:sha(motion),totalBytes:motion.length};for(let off=0;off<motion.length;off+=262144){const b=motion.subarray(off,off+262144);await call('studio_stage_separate_motion_chunk',{...id,chunkIndex:off/262144,chunkSha256:sha(b),base64:b.toString('base64'),confirmed:true})}await call('studio_register_separate_motion',{...id,confirmed:true,decodeEvidence:{fullDecode:true,decoder:'ffmpeg',mediaSha256:id.sha256,frames:120,fps:24,width:mv.width,height:mv.height,codec:'h264',silent:true,firstFrameSha256:ffhash[0],lastFrameSha256:ffhash.at(-1)}});await call('studio_approve_separate_motion',{...id,confirmed:true});return call('studio_place_separate_motion',{...id,confirmed:true});}
test('actual full 3.1.54 entry exposes one selected reader and five strict model-only aliases; cached native schemas and preassembled UI preserved',async()=>{
 const old=(await raw('tools/list',{},owner,oldWorker)).j.result.tools,newer=(await raw('tools/list')).j.result.tools;
 const names=[stage,reg,read,lock,place],appNames=names.map(n=>n.replace('studio_agent_','studio_'));
 assert.deepEqual(newer.filter(x=>!names.includes(x.name)).map(x=>x.name),old.map(x=>x.name));assert.ok(!newer.some(x=>/^qa/.test(x.name)));
 for(const tool of newer){const b=structuredClone(tool);if(names.includes(tool.name)){const a=old.find(x=>x.name===tool.name.replace('studio_agent_','studio_'));assert.deepEqual(tool._meta.ui.visibility,['model']);assert.deepEqual(tool.inputSchema.required,[...a.inputSchema.required,'expectedTimelineRevision','block','miniBlock','shot']);assert.ok(!Object.hasOwn(tool.inputSchema.properties,'previous'));assert.equal(tool.inputSchema.properties.expectedTimelineRevision.type,'integer');continue;}const a=old.find(x=>x.name===tool.name);if(tool.name===open){assert.deepEqual(a._meta.ui.visibility,['app']);assert.deepEqual(tool._meta.ui.visibility,['app','model']);b._meta.ui.visibility=['app'];}if(appNames.includes(tool.name)){assert.deepEqual(tool._meta.ui.visibility,['app']);assert.equal(b.inputSchema.properties.expectedTimelineRevision.type,'integer');delete b.inputSchema.properties.expectedTimelineRevision;}assert.deepEqual(JSON.parse(JSON.stringify(b).replaceAll('3.1.54','3.1.53')),a);}
 assert.equal((await raw('server/discover')).j.result.serverInfo.version,'3.1.54');
 const p=(await load(root,'native/native-panel-preassembled.mjs')).default,o=(await load(oldroot,'native/native-panel-preassembled.mjs')).default;
 assert.equal(p,o.replaceAll('3.1.53','3.1.54'));assert.ok(Buffer.byteLength(p)<3400000);
 const home=newer.find(t=>t.name==='open_studio_home')._meta.ui.resourceUri;
 assert.equal((await raw('resources/read',{uri:home.replace('3.1.54','3.1.53')})).j.result.contents[0].text,p);
 const g=await call('studio_learn_in_action',{query:'eye trace',stage:'Edit'});assert.equal(g.groups['optional-reference'].length,1);assert.equal(writes.length,0);
});
test('direct signed-in scoped original stage/recovery/range/explicit lock/place, two new cross-block originals, previous motion/PCM and non-story state preserved',async()=>{
 const motionPlaced=await priorMotion();assert.ok(motionPlaced.timelineMotionAttached);
 const prior=await call(board,boardArgs);assert.equal(prior.production.videoClips,2);assert.equal(prior.production.totalFrames,504);assert.equal(prior.production.inventory[0].motion.sha256,sha(motion));assert.equal(prior.production.audioClips.length,1);
 const beforeAdd=new Map(rows),receipts=[],activeKey=[...beforeAdd.keys()].find(k=>k.includes('/engine/')&&k.endsWith('/third-bell.json')),mirrorKey=[...beforeAdd.keys()].find(k=>k.includes('/engine/')&&/\/projects\/[a-f0-9]{64}\.json$/.test(k));assert.ok(activeKey&&mirrorKey);let lastRegistrationMirror=null;const a1={block:2,miniBlock:1,shot:1},a2={block:2,miniBlock:1,shot:2};
 const images=[png(1024,850,0x12345678),png(8,8,87654321)];assert.ok(images[0].length>2500000&&images[0].length<3000000);
 for(const [i,address] of [a1,a2].entries()){
  let selected=await call(open,{...scope,...address});assert.equal(selected.openingImage,null);assert.equal(selected.openingClip,null);
  const passage=selected.openingEvidence.find(x=>x.scene>=0);assert.ok(passage,'Fictional exact scene required');
  const bytes=images[i],digest=sha(bytes),base={...scope,...address,...cas(selected),sha256:digest},makeChunk=index=>{const p=bytes.subarray(index*262144,(index+1)*262144);return {...base,totalBytes:bytes.length,passageIds:[passage.id],label:'Fictional direct still '+address.shot+'.png',index,chunkSha256:sha(p),base64:p.toString('base64'),confirmed:true}};
  const chunk=makeChunk(0);const {expectedTimelineRevision:omitted,...missingTimeline}=chunk;const {block:missingBlock,...missingAddress}=chunk;await denied(stage,missingTimeline);await denied(stage,missingAddress);await denied(stage,{...chunk,previous:{id:'12345678-1234-1234-1234-123456789012',sha256:'0'.repeat(64)}});
  for(const [args,uid] of [[{...chunk,expectedTimelineRevision:selected.timelineRevision+1},owner],[{...chunk,expectedEngineRevision:selected.engineRevision-1},owner],[{...chunk,acceptedPin:{...scope.acceptedPin,ppfSha256:'0'.repeat(64)}},owner],[{...chunk,originalPin:{...scope.originalPin,projectId:'another-fictional-project'}},owner],[{...chunk,expectedScreenplayRevision:scope.expectedScreenplayRevision+1},owner],[{...chunk,expectedScreenplaySha256:'0'.repeat(64)},owner],[{...chunk,passageIds:['not-a-source-passage']},owner],[{...chunk,chunkSha256:'0'.repeat(64)},owner],[{...chunk,totalBytes:6291457},owner],[{...chunk,confirmed:false},owner],[chunk,'another-account'],[chunk,'']])await denied(stage,args,uid);
  await call(stage,chunk);
  const partial=await call(open,{...scope,...address});assert.equal(partial.openingImage,null);
  if(i===0)await denied(reg,{...base,confirmed:true});
  const w=writes.length;assert.ok((await call(stage,chunk)).replayed);assert.equal(writes.length,w);
  for(let j=1;j<Math.ceil(bytes.length/262144);j++)await call(stage,makeChunk(j));
  const {expectedTimelineRevision:omittedReg,...missingReg}=base;await denied(reg,{...missingReg,confirmed:true});const saved=await call(reg,{...base,confirmed:true});assert.ok(saved.openingImage.originalBytesVerified&&saved.openingImage.workingCopySaved&&!saved.openingImage.workingCopyLocked&&!saved.openingClip);assert.equal(saved.timelineRevision,selected.timelineRevision);assert.equal(saved.engineRevision,selected.engineRevision+1);lastRegistrationMirror=JSON.parse(rows.get(mirrorKey).text);const registeredActive=JSON.parse(rows.get(activeKey).text);const normalizeRegistration=x=>({...x,shots:x.shots.map(y=>{const z={...y};if(z.approvalEvidence===null)delete z.approvalEvidence;return z})});assert.deepEqual(normalizeRegistration(lastRegistrationMirror),normalizeRegistration(registeredActive));assert.equal(lastRegistrationMirror.revision,saved.engineRevision);
  const id=saved.openingImage.id,readback={...scope,...address,...cas(saved),sha256:digest,id};
  const w2=writes.length;const again=await call(reg,{...base,confirmed:true});assert.ok(again.replayed);assert.equal(writes.length,w2);
  await denied(read,{...readback,expectedTimelineRevision:saved.timelineRevision+1,offset:0,length:262144});await denied(read,{...readback,offset:bytes.length,length:262144});await denied(read,{...readback,id:'wrong-record',offset:0,length:262144});
  await denied(place,{...readback,durationFrames:120,confirmed:true});
  const parts=[];for(let offset=0;offset<bytes.length;offset+=262144){const q=await call(read,{...readback,offset,length:262144}),b=Buffer.from(q.base64,'base64');assert.equal(q.offset,offset);assert.equal(q.rangeSha256,sha(b));assert.equal(q.timelineRevision,saved.timelineRevision);parts.push(b)}assert.ok(Buffer.concat(parts).equals(bytes));
  const {expectedTimelineRevision:omittedRead,...missingRead}=readback;await denied(read,{...missingRead,offset:0,length:262144});await denied(lock,{...missingRead,confirmed:true});await denied(lock,{...readback,confirmed:false});
  const locked=await call(lock,{...readback,confirmed:true});assert.ok(locked.openingImage.workingCopyLocked&&!locked.openingClip);assert.equal(locked.timelineRevision,saved.timelineRevision);
  const placement={...readback,...cas(locked),durationFrames:i?144:120,confirmed:true};const {expectedTimelineRevision:omittedPlace,...missingPlace}=placement;await denied(place,missingPlace);await denied(place,{...placement,expectedTimelineRevision:locked.timelineRevision+1});
  const placed=await call(place,placement);assert.ok(placed.openingImage.workingCopyLocked&&placed.openingClip.planVerified);assert.equal(placed.timelineRevision,locked.timelineRevision+1);assert.equal(placed.openingClip.frames,placement.durationFrames);assert.equal(placed.openingClip.startFrame,504+(i?120:0));
  const w3=writes.length;assert.ok((await call(place,placement)).replayed);assert.equal(writes.length,w3);
  const r=await call(open,{...scope,...address});assert.equal(r.openingImage.sha256,digest);assert.equal(r.openingClip.frames,placement.durationFrames);assert.equal(r.timelineRevision,placed.timelineRevision);
  receipts.push({address,sha256:digest,bytes:bytes.length,id,frames:placement.durationFrames,engineRevision:r.engineRevision,timelineRevision:r.timelineRevision});
 }
 const badAddress={block:2,miniBlock:1,shot:3},badSelected=await call(open,{...scope,...badAddress}),bad=Buffer.from('Not a PNG; synthetic diagnostic only.'),badSha=sha(bad),badBase={...scope,...badAddress,...cas(badSelected),sha256:badSha};await call(stage,{...badBase,totalBytes:bad.length,passageIds:[badSelected.openingEvidence.find(x=>x.scene>=0).id],label:'Fictional invalid PNG',index:0,chunkSha256:badSha,base64:bad.toString('base64'),confirmed:true});await denied(reg,{...badBase,confirmed:true});assert.equal((await call(open,{...scope,...badAddress})).openingImage,null);
 const final=await call(board,boardArgs);assert.equal(final.production.totalFrames,768);assert.equal(final.production.videoClips,4);assert.deepEqual(final.production.inventory.slice(0,2),prior.production.inventory);assert.deepEqual(final.production.audioClips,prior.production.audioClips);
 const a=await call(scopeRead,scope),audio=a.audioAssets.find(x=>x.id===snap.aid);assert.equal(audio.sha256,snap.ah);
 const ar=await call('studio_read_separate_audio_chunk',{...scope,...cas(a),audioAssetId:audio.id,sha256:audio.sha256,offset:0,length:262144});assert.equal(sha(Buffer.from(ar.base64,'base64')),snap.ah);
 const exact=await call('studio_plan_separate_film_segments',{...scope,...cas(a),seconds:15});assert.equal(exact.totalFrames,768);assert.ok(exact.segments.some(s=>s.plan.tracks.video.some(x=>x.sha256===sha(motion))));
 // No original prior data changed except the scoped engine CAS record/history.
 const changed=[...beforeAdd].filter(([k,v])=>JSON.stringify(rows.get(k))!==JSON.stringify(v));
 assert.equal(changed.length,2);
 assert.ok(changed.every(([k])=>k.includes('/engine/')&&(k.endsWith('/third-bell.json')||/\/projects\/[a-f0-9]{64}\.json$/.test(k))));
 const active=changed.find(([k])=>k.endsWith('/third-bell.json')),mirror=changed.find(([k])=>k.includes('/projects/'));
 assert.ok(active&&mirror);assert.deepEqual(JSON.parse(rows.get(mirror[0]).text),lastRegistrationMirror);assert.equal(lastRegistrationMirror.revision,receipts.at(-1).engineRevision-2);
 for(const [k,old] of [active]){const a=JSON.parse(old.text),b=JSON.parse(rows.get(k).text);
  for(const field of ['sourceDocument','project','scope','referenceAssets','assets','audioAssets','sourceContext','approvalPolicy'])assert.deepEqual(b[field],a[field],field);
  for(const field of ['shots','firstImageDrafts','sourceClips'])assert.deepEqual(b[field].slice(0,a[field].length),a[field],field);
  assert.deepEqual(Object.fromEntries(Object.keys(a.reviews).map(x=>[x,b.reviews[x]])),a.reviews);
  for(const lane of ['dialogue','action','foley','ambience','music'])assert.deepEqual(b.timeline.tracks[lane],a.timeline.tracks[lane]);
  assert.deepEqual(b.timeline.tracks.video.slice(0,a.timeline.tracks.video.length),a.timeline.tracks.video);
  assert.equal(b.revision,a.revision+6);assert.equal(b.timeline.revision,a.timeline.revision+2);
 }
 assert.ok([...original].filter(([k])=>!k.includes('/engine/')).every(([k,v])=>JSON.stringify(rows.get(k))===JSON.stringify(v)));
 const before=writes.length;for(const entry of receipts){const r=await call(open,{...scope,...entry.address});assert.equal(r.openingImage.sha256,entry.sha256);assert.ok(r.openingImage.workingCopyLocked&&r.openingClip);const q=await call(read,{...scope,...entry.address,...cas(r),sha256:entry.sha256,id:entry.id,offset:0,length:262144});assert.equal(sha(Buffer.from(q.base64,'base64')),q.rangeSha256);}assert.equal(writes.length,before);
 console.log('Direct actual entry synthetic',JSON.stringify({receipts,finalFrames:final.production.totalFrames,motionPreserved:true,priorAudioPreserved:true,nonStoryPreserved:true}));
 if(process.env.PP354_TEST_RECEIPT){const out=process.env.PP354_TEST_RECEIPT;writeFileSync(out,JSON.stringify({receipts,final,planFingerprint:exact.source.fingerprint,fixtureOnly:true},null,2));if(process.env.PP354_FIXTURE_EXPORT){const dest=process.env.PP354_FIXTURE_EXPORT;writeFileSync(join(dest,'prior-motion-audio-baseline.json'),JSON.stringify({...snap,rows:[...beforeAdd],rev:prior.engineRevision,tr:prior.timelineRevision,board:prior.production}));for(const [i,b] of images.entries())writeFileSync(join(dest,'fictional-direct-B02-S0'+(i+1)+'.png'),b);}}
});
