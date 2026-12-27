// Exact lossless packing for the seeded, synthetic QA files only.
// Recover the fixed-deflate decisions of the original Python encoder.
// The compressed byte stream, checksums, headers and all file hashes must match.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=n=>readFileSync(join(process.argv[2],n));
const input=read('plan.json');assert.equal(sha(input),'bda44af8e00f5eca21b04d4e1ad3636cb937744c672d6bb4e4ce4f2c399d8f10');
const plan=JSON.parse(input),source=read('source.ppf');assert.equal(sha(source),plan.pin.ppfSha256);
const fixed=new Uint16Array(512);
const rev=(x,n)=>{let y=0;for(let i=0;i<n;i++){y=y*2+(x&1);x>>=1}return y};
for(let i=0;i<288;i++){
 const n=i<144?8:i<256?9:i<280?7:8,code=i<144?i+48:i<256?i+256:i<280?i-256:i-88;
 for(let j=rev(code,n);j<512;j+=1<<n)fixed[j]=n*512+i;
}
function pack(png,index){
 const raw=inflateSync(png.subarray(41,-16));
 let bit=43*8,pos=0,changes=[],last=false;
 const peek=n=>{const p=bit>>3;return ((png[p]|png[p+1]<<8|png[p+2]<<16|png[p+3]<<24) >>> (bit&7)) & ((1<<n)-1)};
 const skip=n=>{const v=peek(n);bit+=n;return v};
 function keep(from){
   const stop=bit;bit=from;
   while(bit<stop){const len=Math.min(20,stop-bit);changes.push([pos,len,skip(len)]);}
 }
 while(!last){
   const begin=bit;last=skip(1);const type=skip(2);
   assert.equal(type,1,'Fixed-code QA expected at '+bit+' in file '+index);
   keep(begin);
   for(;;){
     const start=bit,entry=fixed[peek(9)],sym=entry&511;bit+=entry>>9;
     if(sym<256){if(raw[pos++]!==sym)throw Error('Source byte mismatch');continue;}
     if(sym===256){keep(start);break;}
     const i=sym-257,extra=Math.max(0,(i>>2)-1);
     const len=i===28?258:i<8?i+3:3+((4+(i&3))<<extra)+skip(extra);
     const distance=rev(skip(5),5);skip(Math.max(0,(distance>>1)-1));
     keep(start);changes.push([pos,0,len]);pos+=len;
   }
 }
 assert.equal(pos,raw.length);assert.equal(Math.ceil(bit/8),png.length-20);
 return {header:png.subarray(0,43).toString('base64'),tail:png.subarray(-20).toString('base64'),changes};
}
const frames=plan.images.map((f,i)=>{const b=read(f.file);assert.equal(sha(b),f.row.sha256);return pack(b,i+1)});
const wav=plan.audio.map(a=>{const b=read(a.file);assert.equal(sha(b),a.sha256);return b.subarray(0,44).toString('base64')});
const doc=JSON.stringify({plan,source:source.toString('utf8'),frames,wav});
writeFileSync(process.argv[3],doc);console.log('Exact control data',doc.length,'bytes');
