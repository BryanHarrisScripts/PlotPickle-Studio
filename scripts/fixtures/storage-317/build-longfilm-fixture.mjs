import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const sha=x=>createHash('sha256').update(x).digest('hex');
function chunk(tag,data){const type=Buffer.from(tag),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1;}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([n,type,data,crc]);}
function png(color){const h=Buffer.alloc(13);h.writeUInt32BE(2);h.writeUInt32BE(1,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(Buffer.from([0,color,10,5,color,10,5]))),chunk('IEND',Buffer.alloc(0))]);}
const source=JSON.stringify({id:'fictional-30minute',title:'Fictional 30-minute fixture',revision:0,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:Array.from({length:4},(_,b)=>Array.from({length:4},(_,m)=>({id:'p'+(b+1)+'-'+(m+1),type:'action',text:'A fictional light changes.',blockNumber:b+1,miniBlockNumber:m+1}))).flat()}}});
const pin={projectId:'fictional-30minute',sourceRevision:0,ppfSha256:sha(source)};
assert.equal(pin.ppfSha256,'e5d2eb4f1bc48e49bcf80fa7c9c6d3b9d8e9fd2a8388cf587a723df6754268e3');
const imgs=[png(20),png(40),png(60)],assets=Array.from({length:388},(_,i)=>{
 const block=Math.floor(i/100)+1,miniBlock=Math.floor(i%100/25)+1,shot=i%25+1,bytes=imgs[i%3];
 return {engineShot:i+1,row:{block,miniBlock,shot,passageIds:['p'+block+'-'+miniBlock],sha256:sha(bytes),bytes:bytes.length,mime:'image/png',label:'Fictional shot '+(i+1),libraryFileId:'synthetic-fixture-'+(i%3)}};
});
const originals=Object.fromEntries(imgs.map(x=>[sha(x),x.toString('base64')]));
const dir=process.argv[2],out=process.argv[3];assert.ok(dir&&out,'Provide exact verified 30-minute synthetic export directory and output JSON.');
const receipt=JSON.parse(readFileSync(join(dir,'verified-native-join-receipt.json'),'utf8'));
assert.equal(receipt.source.ppfSha256,pin.ppfSha256);assert.equal(receipt.frames,43200);assert.equal(receipt.pictureFramesIdentical,true);assert.equal(receipt.fullDecode,true);assert.equal(receipt.sourceStatePreserved,true);
const segments=Array.from({length:24},(_,i)=>{
 const name='segment-'+String(i+1).padStart(3,'0')+'.mp4',bytes=readFileSync(join(dir,name)),r=JSON.parse(readFileSync(join(dir,name+'.receipt.json'),'utf8'));
 assert.equal(r.parentFingerprint,receipt.source.fingerprint);assert.equal(r.frames,1800);assert.equal(r.index,i+1);assert.equal(r.sha256,sha(bytes));assert.equal(receipt.segments[i].sha256,r.sha256);assert.equal(r.decodeEvidence.fullDecode,true);assert.equal(r.decodeEvidence.fingerprint,r.segmentFingerprint);
 return {name,index:i+1,sha256:r.sha256,bytes:bytes.length,frames:r.frames,segmentFingerprint:r.segmentFingerprint,decodeEvidence:r.decodeEvidence};
});
const fixture={pin,source,assets,originals,parentFingerprint:receipt.source.fingerprint,joinedFingerprint:receipt.joinFingerprint,joinedSha:receipt.sha256,segments};
writeFileSync(out,JSON.stringify(fixture));console.log(JSON.stringify({source:pin.ppfSha256,rows:assets.length,segments:segments.length,parentFingerprint:fixture.parentFingerprint}));
