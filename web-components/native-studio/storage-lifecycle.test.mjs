import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLocationManifest,storageSummary,planCapacity,adaptiveSegmentPlan} from './storage-lifecycle.mjs';
const sha='a'.repeat(64),pin={projectId:'fictional-lantern',ppfSha256:'b'.repeat(64),sourceRevision:0,studioRevision:2,timelineRevision:1};
const asset={id:'shot-1',version:'V001',sha256:sha,bytes:1024,mime:'image/png',registered:true,creatorLocked:true,timelinePlaced:false};
const other={...asset,id:'shot-2',creatorLocked:false};
const receipt={ownerScope:'fixture-owner',pin,provider:'chatgpt-space',role:'original',locator:'opaque-id',sha256:sha,bytes:1024,independentByteRead:true,fullDecode:true,verifiedAt:'2026-01-01T00:00:00Z'};
const create=receipts=>buildLocationManifest({ownerScope:'fixture-owner',pin,assets:[asset,other],receipts});
test('same hash reuses a distinct logical association without combining approval or placement',async()=>{
 const m=await create([receipt]),s=storageSummary(m);
 assert.equal(s.originals.assets,2);assert.equal(s.originals.uniqueBytes,1024);
 assert.equal(s.locked.assets,1);assert.equal(s.placed.assets,0);
 assert.equal(m.pin.sourceRevision,0);assert.equal(m.assets.length,2);
 assert.equal(m.fingerprint,(await create([receipt])).fingerprint);
});
test('reject foreign, stale, missing byte-proof, unsafe locator and mismatching sizes',async()=>{
 for(const patch of [{ownerScope:'foreign'},{pin:{...pin,sourceRevision:1}},{independentByteRead:false},{locator:'https://example.invalid/?token=hidden'},{bytes:2}]){
  await assert.rejects(create([{...receipt,...patch}]));
 }
});
test('known space, shortfall, unknown and desktop offline are distinct; no deletion or writes',async()=>{
 const m=await create([receipt]),base={manifest:m,destination:'plotpickle-studio',selected:[asset,other],workingBytes:50,scratchBytes:100,exportBytes:100};
 let p=planCapacity(base);assert.equal(p.status,'unknown');assert.equal(p.availableBytes,null);assert.equal(p.newBytes,1024);assert.equal(p.plannedPeakBytes,1274);
 p=planCapacity({...base,capacity:{provider:'plotpickle-studio',currentSupportedRead:true,availableBytes:1000}});assert.equal(p.status,'insufficient');assert.equal(p.shortfallBytes,274);
 p=planCapacity({...base,destination:'chatgpt-space'});assert.equal(p.reuseBytes,1024);assert.equal(p.newBytes,0);
 p=planCapacity({...base,destination:'my-computer',capacity:{provider:'my-computer',availability:'offline'}});assert.equal(p.status,'offline');assert.equal(p.autoDelete,false);assert.equal(p.autoWrite,false);
});
test('all five target durations produce exact contiguous frame/audio estimates, never proof of rendering',()=>{
 for(const minutes of [10,30,60,90,120]){
  const totalFrames=minutes*60*24,p=adaptiveSegmentPlan({totalFrames,estimatedBitsPerSecond:15000000});
  assert.ok(p.frameBudget<1800);assert.equal(p.segments.at(-1).endFrameExclusive,totalFrames);
  assert.equal(p.segments.reduce((n,s)=>n+s.frames,0),totalFrames);
  assert.equal(p.segments.at(-1).endSampleExclusive,minutes*60*48000);
  assert.ok(p.segments.every((s,i)=>s.startFrame===(p.segments[i-1]?.endFrameExclusive??0)&&s.status==='estimate-not-rendered'));
 }
 assert.throws(()=>adaptiveSegmentPlan({totalFrames:172801,estimatedBitsPerSecond:15000000}));
});
import {startTransferJournal,advanceTransferJournal,prepareCheckpoint} from './storage-lifecycle.mjs';
test('paused transfer resumes exact staged bytes, refuses stale or duplicate chunks, requires destination proof',async()=>{
 const m=await create([receipt]),plan=planCapacity({manifest:m,destination:'plotpickle-studio',selected:[asset,other]});
 let j=await startTransferJournal({ownerScope:'fixture-owner',manifest:m,plan,jobId:'job1',confirmed:true});
 const base={ownerScope:'fixture-owner',pin,manifestFingerprint:m.fingerprint,sha256:sha};
 j=advanceTransferJournal(j,{...base,expectedRevision:0,offset:0,verifiedChunkBytes:512});
 j=advanceTransferJournal(j,{...base,expectedRevision:1,pauseReason:'quota'});assert.equal(j.pending[0].stagedBytes,512);assert.equal(j.status,'paused-quota');
 assert.throws(()=>advanceTransferJournal(j,{...base,expectedRevision:1,offset:512,verifiedChunkBytes:512}));
 assert.throws(()=>advanceTransferJournal(j,{...base,expectedRevision:2,offset:0,verifiedChunkBytes:512}));
 assert.throws(()=>advanceTransferJournal(j,{...base,expectedRevision:2,offset:512,verifiedChunkBytes:512,receipt}));
 const proof={...receipt,provider:'plotpickle-studio'};
 j=advanceTransferJournal(j,{...base,expectedRevision:2,offset:512,verifiedChunkBytes:512,receipt:proof});
 assert.equal(j.status,'ready-for-atomic-commit');assert.equal(j.pending[0].receipt.bytes,1024);
});
test('checkpoint is exact metadata only, never a verified archive',async()=>{
 const m=await create([receipt]),timeline={fps:24,revision:1,totalFrames:24,tracks:{video:[{id:'one',sha256:sha,startFrame:0,durationFrames:24}],dialogue:[],action:[],foley:[],ambience:[],music:[]}};
 const c=await prepareCheckpoint({manifest:m,pin,timeline,confirmed:true});
 assert.equal(c.status,'metadata-only-not-archived');assert.equal(c.timeline.tracks.video[0].sha256,sha);
 await assert.rejects(prepareCheckpoint({manifest:m,pin:{...pin,timelineRevision:2},timeline,confirmed:true}));
});
import {summarizeNativeWorkspace} from './storage-lifecycle.mjs';
test('native projection gives lower-bound verified bytes, not fake full inventory, quota or location evidence',()=>{
 const workspace={source:pin,timeline:{fps:24,totalFrames:24,revision:1},shots:[{engineShot:1,sha256:sha,bytes:1024,storageVerified:true,verifiedHumanApproval:true},{engineShot:2,sha256:sha,bytes:1024,storageVerified:true,verifiedHumanApproval:false},{engineShot:3,sha256:'c'.repeat(64),bytes:3000,storageVerified:false}],audio:[],clips:{video:[{sha256:sha,engineShot:1}]},counts:{registeredMotion:2,approvedReferences:1}};
 const s=summarizeNativeWorkspace(workspace);
 assert.equal(s.registered.records,3);assert.equal(s.registered.unknownByteRecords,1);assert.equal(s.verified.verifiedUniqueBytes,1024);assert.equal(s.creatorLocked.records,1);assert.equal(s.timelinePlaced.records,1);assert.equal(s.capacity['my-computer'],null);assert.equal(s.archiveStatus,'not-verified');assert.equal(s.noWrites,true);
});
