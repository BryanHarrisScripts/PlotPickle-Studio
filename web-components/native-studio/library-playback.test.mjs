import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {importPlaybackFile,finalizePlayback,playbackInventory,readPlaybackChunk,playbackImportRoute} from './library-playback.mjs';
const pin={projectId:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:53,expectedRevision:97};
const buf=Buffer.from('1234ftypTEST1234');const hash=createHash('sha256').update(buf).digest('hex');
const m={name:'fixture.mp4',mime:'video/mp4',bytes:buf.length,sha256:hash,durationMs:3000};
const ref={name:m.name,mime:m.mime,bytes:m.bytes,url:'https://chatgpt.com/library?file_id=libfile_fixture123&account_id=personal',kind:'motion',block:1,mini:1,shot:1,linked:false};
const source={revision:97,project:{id:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:pin.sourceRevision}};
const file=b=>({name:m.name,size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});
const key='studio/v1/owner/third-bell.json';
function setup(){
 const db=new Map([[key,Buffer.from(JSON.stringify(source))],['studio-library/v1/owner/fixture/'+pin.ppfSha256+'/references.json',Buffer.from(JSON.stringify({...pin,media:[ref]}))]]);
 const bucket={get:async(k,o)=>{let b=db.get(k);if(!b)return null;if(o?.range)b=b.subarray(o.range.offset,o.range.offset+o.range.length);return {size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),text:async()=>b.toString(),json:async()=>JSON.parse(b.toString())}},head:async k=>db.has(k)?{size:db.get(k).length}:null,put:async(k,v,o)=>{if(db.has(k)&&o?.onlyIf?.etagDoesNotMatch==='*')return null;db.set(k,typeof v==='string'?Buffer.from(v):Buffer.from(v));return {size:db.get(k).length}}};return {bucket,db};
}
test('Imports exact detached originals, independently confirms bytes, finalizes and reads SHA-pinned bounded ranges without source changes',async()=>{
 const {bucket,db}=setup(),original=db.get(key).toString();await assert.rejects(()=>finalizePlayback(bucket,'owner',{...pin,media:[m]}),/not independently verified/);
 assert.equal((await importPlaybackFile(bucket,'owner',pin,m,file(buf))).verified,true);
 assert.equal((await importPlaybackFile(bucket,'owner',pin,m,file(buf))).verified,true);
 const r=await finalizePlayback(bucket,'owner',{...pin,media:[m]});assert.equal(r.count,1);assert.equal(r.bytes,buf.length);assert.equal(r.nativePpfModified,false);
 const [v]=await playbackInventory(bucket,'owner',pin,[ref]);assert.equal(v.playback.sha256,hash);
 const x=await readPlaybackChunk(bucket,'owner',{...pin,name:m.name,sha256:hash,offset:2,length:8});assert.deepEqual(Buffer.from(x.base64,'base64'),buf.subarray(2,10));assert.equal(x.totalBytes,buf.length);assert.equal(db.get(key).toString(),original);
});
test('Rejects modified bytes, wrong references, stale project, foreign account, incomplete and out-of-range requests',async()=>{
 const {bucket,db}=setup();const altered=Buffer.from(buf);altered[4]^=1;
 await assert.rejects(()=>importPlaybackFile(bucket,'owner',pin,m,file(altered)),/hash mismatch/);
 await assert.rejects(()=>importPlaybackFile(bucket,'owner',pin,{...m,bytes:m.bytes+1},file(buf)),/does not match/);
 await assert.rejects(()=>importPlaybackFile(bucket,'owner',{...pin,expectedRevision:96},m,file(buf)),/source changed/);
 await assert.rejects(()=>importPlaybackFile(bucket,'other',pin,m,file(buf)),/source changed/);
 await importPlaybackFile(bucket,'owner',pin,m,file(buf));await finalizePlayback(bucket,'owner',{...pin,media:[m]});
 await assert.rejects(()=>readPlaybackChunk(bucket,'owner',{...pin,name:m.name,sha256:hash,offset:0,length:buf.length+1}),/range unavailable/);
 await assert.rejects(()=>readPlaybackChunk(bucket,'other',{...pin,name:m.name,sha256:hash,offset:0,length:1}),/source changed/);
 const bad=await playbackImportRoute(new Request('https://fixture.example/studio/library-playback-import',{method:'POST',headers:{origin:'https://other.example','oai-authenticated-user-id':'owner','x-plotpickle-action':'library-playback-v1'}}),{BUCKET:bucket});assert.equal(bad.status,403);
 assert.equal(db.get(key).toString(),JSON.stringify(source));
});
