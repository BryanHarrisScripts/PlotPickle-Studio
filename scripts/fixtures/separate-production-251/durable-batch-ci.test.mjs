import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {createBatchProofJob} from '../../../web-components/native-studio/batch-proof-job.mjs';
import {decodeFirstPng} from '../../../web-components/native-studio/first-image-draft.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0};
const u32=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x);return b};
const chunk=(name,body)=>{const bytes=Buffer.concat([Buffer.from(name),body]);return Buffer.concat([u32(body.length),bytes,u32(crc(bytes))])};
const png=i=>Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(1),u32(1),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(Buffer.from([0,i,255-i,120,255]))),chunk('IEND',Buffer.alloc(0))]);
const account='a'.repeat(64),approval='b'.repeat(64),dir='fictional-ci-only/';
async function fixture(){
 const items=Array.from({length:20},(_,i)=>({id:'shot-'+(i+1),kind:'png',bytes:png(i).length,sha256:hash(png(i))})), originals=new Map(items.map((x,i)=>[x.id,{bytes:png(i),version:1}]));
 const state={engineRevision:11,timelineRevision:4,stateSha256:'c'.repeat(64),stateEtag:'base'},target={engineRevision:12,timelineRevision:4,stateSha256:'e'.repeat(64)},records=new Map();
 let seq=0,checks=0;
 const bucket={async get(k){const v=records.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text)}},async put(k,text,opt){const o=records.get(k);if(opt.onlyIf.etagMatches?o?.etag!==opt.onlyIf.etagMatches:!!o)return null;const v={etag:'q'+ ++seq,text};records.set(k,v);return {etag:v.etag}}};
 const version=r=>{const o=originals.get(r.id);return {etag:'sha'+hash(o.bytes),version:'authoritative-'+o.version,size:o.bytes.length}};
 const io={readScope:async()=>({...state}),readVersions:async rows=>rows.map(version),verifyOriginal:async(r,v)=>{checks++;const b=originals.get(r.id).bytes;assert.equal(hash(b),r.sha256);assert.equal(b.length,r.bytes);assert.ok((await decodeFirstPng(b)).fullDecodeVerified);return {version:version(r),sha256:hash(b),bytes:b.length,mediaVerified:true,verificationMode:'fresh-png-full-decode'}}};
 const job=await createBatchProofJob({bucket,dir,account,approval,phase:'register',pin:state,target,items,io});return {job,state,target,items,originals,records,io,bucket,checks:()=>checks};
}
test('CI deterministic 20 source originals: bounded proof, actual full PNG decode, one intent, no retry',async()=>{
 const f=await fixture();await f.job.authorize();await assert.rejects(f.job.beginAtomicCommit(),/incomplete/);
 let p;do{p=await f.job.advance();assert.ok(p.checkedThisStep<=4&&p.bytesThisStep<=6*1024*1024);assert.equal(f.state.engineRevision,11);assert.equal(f.state.timelineRevision,4)}while(p.stage!=='ready');
 assert.equal(p.verified,20);assert.equal(f.checks(),20);const reopened=await createBatchProofJob({bucket:f.bucket,dir,account,approval,phase:'register',pin:f.state,target:f.target,items:f.items,io:f.io});assert.equal((await reopened.status()).stage,'ready');
 assert.equal((await reopened.beginAtomicCommit()).versions.length,20);assert.equal((await reopened.status()).stage,'reopen-required');await assert.rejects(reopened.beginAtomicCommit(),/Unknown prior commit/);await assert.rejects(reopened.advance(),/Unknown prior commit/);
});
test('CI both CAS pins, version/byte/checkpoint corruption, and unknown response fail closed',async()=>{
 let f=await fixture();await f.job.authorize();f.state.timelineRevision++;await assert.rejects(f.job.advance(),/CAS pin changed/);
 f=await fixture();await f.job.authorize();f.state.engineRevision++;await assert.rejects(f.job.advance(),/CAS pin changed/);
 f=await fixture();await f.job.authorize();f.originals.get(f.items[0].id).bytes[20]^=1;await assert.rejects(f.job.advance());
 f=await fixture();await f.job.authorize();while((await f.job.advance()).stage!=='ready'){};f.originals.get(f.items[0].id).version++;await assert.rejects(f.job.beginAtomicCommit(),/version changed/);
 f=await fixture();await f.job.authorize();await f.job.advance();const k=[...f.records.keys()].find(x=>x.endsWith('/proofs.json')),v=f.records.get(k),j=JSON.parse(v.text);j.data.rows[0].sha256='0'.repeat(64);v.text=JSON.stringify(j);await assert.rejects(f.job.advance(),/seal/);
 f=await fixture();await f.job.authorize();while((await f.job.advance()).stage!=='ready'){};const put=f.bucket.put;f.bucket.put=async(k,t,o)=>{const r=await put(k,t,o);if(k.endsWith('/commit-intent.json'))throw Error('lost response');return r};await assert.rejects(f.job.beginAtomicCommit(),/lost response/);f.bucket.put=put;assert.equal((await f.job.reopenCommit()).stage,'base-observed');await assert.rejects(f.job.beginAtomicCommit(),/Unknown prior commit/);
});
