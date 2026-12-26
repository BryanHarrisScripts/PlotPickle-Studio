import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildPrivateExportZip} from './private-export-zip.mjs';
import {exportTool,handleExportTool} from './private-export-package.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const source=JSON.stringify({id:'test-fixture-export',title:'Fictional title',revision:0,assetRegistry:{assets:[]},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'action',text:'A light flickers.',blockNumber:1,miniBlockNumber:2}]}}});
const pp=sha(source),pin={projectId:'test-fixture-export',ppfSha256:pp,sourceRevision:0,expectedRevision:9};
const state={project:{id:pin.projectId,title:'Fictional title',sourceRevision:0,ppfSha256:pp},revision:9,sourceDocument:source,timeline:{revision:2,totalFrames:24,renderStatus:'missing'}};
// A mocked tool-boundary fixture (NOT an actual playable MP4). Real MP4 attachment,
 // exact byte reopen, ZIP CRC and hash checks run separately with the clean worker.
const mockBytes=Buffer.from([0,0,0,12,102,116,121,112,0,0,0,0]);
const fingerprint='b'.repeat(64),reel={sourcePpfSha256:pp,timelineRevision:2,approval:'editorial-draft-only',sha256:sha(mockBytes),bytes:mockBytes.length,frames:24,fps:24,fingerprint,decodeEvidence:{fullDecode:true,mediaSha256:sha(mockBytes),fingerprint},dataUrl:'data:video/mp4;base64,'+mockBytes.toString('base64')};
function factory({current=state,render=reel,after=current}={}){
 let reads=0;const calls=[];
 return {calls,run:(args={...pin,includeDraftReel:false},uid='fixture-account')=>handleExportTool({args,uid,callOriginal:async(name)=>{
  calls.push(name);if(name==='studio_get_state')return structuredClone(reads++?after:current);if(name==='studio_get_render')return structuredClone(render);throw Error('Unexpected connector operation');
 }})};
}
function zipEntries(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),entries={};let off=0;
 while(d.getUint32(off,true)===0x04034b50){
  const count=d.getUint32(off+18,true),n=d.getUint16(off+26,true),x=d.getUint16(off+28,true),name=new TextDecoder().decode(bytes.slice(off+30,off+30+n)),start=off+30+n+x;
  assert.equal(d.getUint16(off+8,true),0);entries[name]=bytes.slice(start,start+count);off=start+count;
 }
 assert.equal(d.getUint32(off,true),0x02014b50);assert.equal(d.getUint32(bytes.length-22,true),0x06054b50);return entries;
}
test('manifest is exact source-scoped, no inferred screenplay file, poster/deck, sharing or writes',async()=>{
 const f=factory(),pkg=await f.run(),out=await buildPrivateExportZip(pkg,pin),entries=zipEntries(out.bytes);
 assert.deepEqual(f.calls,['studio_get_state','studio_get_state']);
 assert.equal(exportTool.annotations.readOnlyHint,true);
 assert.deepEqual(Object.keys(entries),['MANIFEST.json','screenplay-source-passages.json']);
 assert.equal(out.sha256,sha(out.bytes));assert.equal(out.filename,'PlotPickle-private-export-rev000.zip');
 const man=JSON.parse(Buffer.from(entries['MANIFEST.json']));assert.deepEqual(man,pkg.manifest);
 for(const rec of man.files)assert.equal(sha(entries[rec.name]),rec.sha256);
 assert.equal(man.items.find(x=>x.kind==='screenplay-original').status,'missing');assert.equal(man.items.find(x=>x.kind==='pitch-deck').status,'missing');
 assert.equal(man.sharing.remoteLink,false);assert.equal(man.sharing.publicShareApproved,false);assert.equal(man.sharing.passwordSupported,false);
 const data=JSON.parse(Buffer.from(entries['screenplay-source-passages.json']));assert.equal(data.passages[0].text,'A light flickers.');
 assert.match(data.coverage,/completeness not established/);
});
test('explicit draft opt-in only; independent render readback and exact hash required',async()=>{
 const current={...state,timeline:{...state.timeline,renderStatus:'current',render:reel}};
 const blocked=factory({current}),a=await blocked.run();
 assert.equal(blocked.calls.includes('studio_get_render'),false);assert.equal(a.manifest.items.find(x=>x.kind==='pitch-reel').status,'not-approved');
 const allowed=factory({current}),b=await allowed.run({...pin,includeDraftReel:true});
 assert.deepEqual(allowed.calls,['studio_get_state','studio_get_render','studio_get_state']);
 assert.equal(b.manifest.items.find(x=>x.kind==='pitch-reel').approval,'editorial-draft-only');
 const zip=await buildPrivateExportZip(b,pin);assert.deepEqual(Buffer.from(zipEntries(zip.bytes)['pitch-reel-editorial-draft.mp4']),mockBytes);
 await assert.rejects(factory({current,render:{...reel,sha256:'c'.repeat(64)}}).run({...pin,includeDraftReel:true}),/verification changed/);
});
test('fails closed for wrong source, stale revision, source drift, malformed file or approval metadata',async()=>{
 for(const args of [{...pin,projectId:'foreign',includeDraftReel:false},{...pin,sourceRevision:1,includeDraftReel:false},{...pin,expectedRevision:8,includeDraftReel:false},{...pin,includeDraftReel:false,uid:'external'}]){
  await assert.rejects(factory().run(args),/source/i);
 }
 await assert.rejects(factory().run({...pin,includeDraftReel:false},''),/sign-in/);
 await assert.rejects(factory({current:{...state,sourceDocument:source+' '}}).run(),/PPF bytes/);
 await assert.rejects(factory({after:{...state,revision:10}}).run(),/source changed/);
 const pkg=await factory().run();
 await assert.rejects(buildPrivateExportZip(pkg,{...pin,sourceRevision:1}),/source/);
 const altered=structuredClone(pkg);altered.files[0].base64=altered.files[0].base64.replace(/^./,'A');
 await assert.rejects(buildPrivateExportZip(altered,pin),/hash/);
 const changed=structuredClone(pkg);changed.manifest.items.find(x=>x.status==='included').approval='final';
 await assert.rejects(buildPrivateExportZip(changed,pin),/approval/);
 // Serialized helper must work independently of module lexical state as in the native UI.
 const injected=(0,eval)('('+buildPrivateExportZip.toString()+')');
 assert.equal((await injected(pkg,pin)).sha256,(await buildPrivateExportZip(pkg,pin)).sha256);
});
