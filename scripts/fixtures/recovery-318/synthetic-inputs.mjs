// Reconstruct the *existing* fictional QA samples without embedding 330 MB in a Site.
// Python Random(integer).randbytes reads little-endian MT19937 words.
function words(seed){
 const a=new Uint32Array(624);a[0]=19650218;
 for(let i=1;i<624;i++)a[i]=Math.imul(a[i-1]^(a[i-1]>>>30),1812433253)+i;
 let i=1;
 for(const round of [0,1])for(let k=624-round;k;k--){
  const v=a[i-1];a[i]=(a[i]^Math.imul(v^(v>>>30),round?1566083941:1664525))+(round?-i:seed);
  if(++i>=624){a[0]=a[623];i=1;}
 }
 a[0]=0x80000000;i=624;
 return ()=>{
  if(i===624){
   for(let j=0;j<624;j++){
    const w=(a[j]&0x80000000)|(a[(j+1)%624]&0x7fffffff);
    a[j]=a[(j+397)%624]^(w>>>1)^((w&1)?0x9908b0df:0);
   }
   i=0;
  }
  let x=a[i++];x^=x>>>11;x^=(x<<7)&0x9d2c5680;x^=(x<<15)&0xefc60000;x^=x>>>18;return x;
 };
}
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function base64(b){
 let chunks=[];for(let i=0;i<b.length;i+=16384)chunks.push(String.fromCharCode(...b.subarray(i,i+16384)));
 return btoa(chunks.join(''));
}
const fixed=new Uint16Array(256);
for(let i=0;i<256;i++){
 let n=i<144?8:9,x=i<144?i+48:i+256,r=0;
 for(let j=0;j<n;j++){r=(r<<1)|(x&1);x>>=1;}
 fixed[i]=r;
}
export function picture(data,index){
 const row=data.plan.images[index]?.row,rec=data.frames[index];
 if(!row||!rec||row.bytes>3100000)throw Error('Unknown synthetic original');
 const next=words(318001+index),raw=new Uint8Array(3841*720),v=new DataView(raw.buffer);
 for(let y=0;y<720;y++)for(let j=0;j<960;j++)v.setUint32(y*3841+1+j*4,next(),true);
 const file=new Uint8Array(row.bytes);file.set(bytes(rec.header));
 let at=43,bits=0,acc=0,i=0;
 function push(n,c){acc|=c<<bits;bits+=n;while(bits>=8){file[at++]=acc;acc>>>=8;bits-=8;}}
 for(const [pos,width,value] of rec.changes){
  if(pos<i||pos>raw.length)throw Error('Inconsistent test vector');
  while(i<pos){const sym=raw[i++];push(sym<144?8:9,fixed[sym]);}
  if(!width)i+=value;else push(width,value);
 }
 if(bits)file[at++]=acc;
 if(i!==raw.length||at!==file.length-20)throw Error('Unexpected synthetic PNG extent');
 file.set(bytes(rec.tail),at);return file;
}
export function audio(data,index){
 const a=data.plan.audio[index];if(!a)throw Error('Unknown synthetic audio');
 const b=new Uint8Array(a.bytes);b.set(bytes(data.wav[index]));
 new DataView(b.buffer).setInt16(44+2*(index+1),index+2,true);return b;
}
