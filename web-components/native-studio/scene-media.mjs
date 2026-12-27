// Host-owned proofs. No caller-provided receipt, requested filename, or lock flag is evidence.
import {decodeFirstPng,verifyWorkingCopyRecord} from './first-image-draft.mjs';
export const ensure=(test,msg)=>{if(!test)throw Error(msg)};
export const digest=async value=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))));
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export const isHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export function decodeBase64(s){
 ensure(typeof s==='string'&&s.length>0&&s.length<=16777216&&s.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(s),'Invalid bounded original data');
 const raw=atob(s),b=new Uint8Array(raw.length);
 for(let i=0;i<b.length;i++)b[i]=raw.charCodeAt(i);
 return b;
}
export function versionOf(o){
 ensure(typeof o?.etag==='string'&&o.etag,'Storage cannot attest an exact object version');
 return {etag:o.etag,version:o.version??null,size:o.size??null};
}
export const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const lanes=['dialogue','foley','ambience','music'];
const flagged=r=>r?.flag||['Flagged','Revision requested','Needs review'].includes(r?.status);
export function createMediaVerifier(io){
 const kinds=['media','audio'];
 function key(req,item){return (item.kind==='media'?io.mediaKey:io.audioKey)(req,item.sha256);}
 async function checkSource(s){
  ensure(s.project?.id&&typeof s.sourceDocument==='string'&&await io.hashBytes(new TextEncoder().encode(s.sourceDocument))===s.project.ppfSha256,'Original source bytes changed');
  const d=JSON.parse(s.sourceDocument);
  ensure(d.id===s.project.id&&d.revision===s.project.sourceRevision,'PPF identity changed');
  return d;
 }
 // Each logical use is verified, even if many placements point at one physical file.
 async function inventory(s){
  const doc=await checkSource(s),unique=new Map(),used=new Set(),links=[];
  const add=item=>{
   const k=item.kind+'/'+item.sha256,prior=unique.get(k);
   ensure(isHash(item.sha256)&&Number.isSafeInteger(item.bytes)&&item.bytes>0&&(!prior||equal(prior,item)),'Conflicting physical original');
   unique.set(k,item);
  };
  let cursor=0,last=0;
  for(const c of s.timeline.tracks.video){
   const a=c.sourceShot,shots=s.shots.filter(t=>t.shot===a?.shot),x=shots[0],r=s.reviews['image:'+a?.shot];
   const originals=s.sourceClips.filter(t=>t.id===c.id&&t.sha256===c.sha256&&equal(t.sourceShot,a));
   ensure(shots.length===1&&originals.length===1&&originals[0].kind==='image'&&originals[0].workingCopyApproved&&
    c.kind==='image'&&c.workingCopyApproved&&c.imageVerified&&c.enabled!==false&&c.startFrame===cursor&&c.sourceInFrame===0&&
    Number.isSafeInteger(c.durationFrames)&&c.durationFrames>0&&c.durationFrames<=7200&&a.shot>last&&
    x.origin==='studio-working-copy'&&x.sha256===c.sha256&&c.mime===x.mime&&x.address.block===a.block&&
    x.address.miniBlock===a.miniBlock&&x.address.shot===a.localShot&&x.passageIds?.length,'Timeline or source address changed');
   verifyWorkingCopyRecord(s,x,doc);
   ensure(!flagged(r)&&io.exactWorkingCopyApproval(s,x)&&equal(r.passageIds,x.passageIds),'Creator picture lock changed');
   add({kind:'media',sha256:x.sha256,mime:x.mime,bytes:x.bytes,width:x.width,height:x.height});
   links.push([c.id,a,x.workingCopyId,x.sha256,x.passageIds,c.startFrame,c.durationFrames]);
   used.add(x.workingCopyId);cursor+=c.durationFrames;last=a.shot;
  }
  ensure(cursor>0&&cursor===s.timeline.totalFrames&&s.sourceClips.length===s.timeline.tracks.video.length,'Film extent changed');
  for(const lane of lanes)for(const c of s.timeline.tracks[lane]){
   if(!c.audioAssetId)continue; // Unbound design markers do not become sound.
   const a=io.audioAsset(s,c.audioAssetId),r=s.reviews['audio:'+a.id],shots=s.shots.filter(x=>x.shot===a.shot),x=shots[0];
   ensure(s.audioAssets.filter(t=>t.id===a.id).length===1&&a.sha256===c.sha256&&a.sourceRevision===s.project.sourceRevision&&
    c.sourceShot?.shot===a.shot&&equal(c.passageIds,a.passageIds)&&shots.length===1&&equal(x.passageIds,a.passageIds)&&
    !c.reviewRequired&&r?.humanApproved===true&&!flagged(r)&&io.audioLocked(s,a)&&equal(r.passageIds,a.passageIds),
    'Creator sound lock or placement changed');
   if(a.workingCopyId){
    ensure(x.workingCopyId===a.workingCopyId&&x.sha256===a.workingCopyImageSha256&&io.exactWorkingCopyApproval(s,x)&&
     !flagged(s.reviews['image:'+a.shot]),'Audio anchor is not creator-locked');
    verifyWorkingCopyRecord(s,x,doc);
    add({kind:'media',sha256:x.sha256,mime:x.mime,bytes:x.bytes,width:x.width,height:x.height});
   }
   add({kind:'audio',sha256:a.sha256,mime:a.mime,bytes:a.bytes,codec:a.codec,channels:a.channels,sampleRate:a.sampleRate,samples:a.samples});
   links.push([lane,c.id,a.id,a.shot,a.sha256,c.startFrame,c.durationFrames,c.sourceInFrame,c.gainDb,!!c.muted]);
  }
  ensure(unique.size<=700,'Oversized film inventory');
  return {items:[...unique.values()],links:await digest(links),used:[...used]};
 }
 async function metadata(req,env,items){
  const bucket=env.BUCKET,keys=items.map(x=>key(req,x)),known=new Map(),wanted=new Set(keys);
  // A list includes ETags and object versions on R2. Never use an unversioned listing as proof.
  for(const kind of kinds){
   const example=items.find(x=>x.kind===kind);if(!example||!bucket.list)continue;
   const prefix=key(req,example).slice(0,-69); // 64 hex digits and ".json"
   let cursor;
   for(let i=0;i<8;i++){
    const page=await bucket.list({prefix,limit:1000,...(cursor?{cursor}:{})});
    for(const o of page.objects??[])if(wanted.has(o.key)&&o.etag&&o.version)known.set(o.key,versionOf(o));
    if(!page.truncated||!page.cursor)break;
    cursor=page.cursor;
   }
  }
  const missing=keys.filter(k=>!known.has(k));
  ensure(bucket.head||missing.length<=8,'Bounded storage metadata access required');
  for(let i=0;i<missing.length;i+=6)await Promise.all(missing.slice(i,i+6).map(async k=>{
   const o=bucket.head?await bucket.head(k):await bucket.get(k);
   known.set(k,versionOf(o));
  }));
  return keys.map(k=>known.get(k));
 }
 async function prove(req,env,item,version){
  const bucket=env.BUCKET,original=await bucket.get(key(req,item));
  ensure(equal(versionOf(original),version),'Original storage version changed. Review again.');
  const saved=await original.json(),image=item.kind==='media',prefix='data:'+item.mime+';base64,';
  ensure(saved.sha256===item.sha256&&(image?saved.dataUrl?.startsWith(prefix):saved.mime===item.mime),'Storage identity changed');
  const b=decodeBase64(image?saved.dataUrl.slice(prefix.length):saved.base64);
  ensure(b.length===item.bytes&&await io.hashBytes(b)===item.sha256,'Original SHA-256 or byte length differs');
  let decoder;
  if(image){
   const png=item.mime==='image/png';
   const p=png?await decodeFirstPng(b):item.mime==='image/webp'&&await env.PLOTPICKLE_MEDIA?.decodeImage?.({
     actorId:req.headers.get('oai-authenticated-user-id'),bytes:b,mimeType:item.mime});
   ensure(p?.fullDecodeVerified&&p.width===item.width&&p.height===item.height,'Trusted full image decode required');
   decoder=png?'png-zlib-scanlines':'trusted-host-webp';
  }else{
   const a=io.inspectAudio(b,item.mime);
   ensure(a.codec===item.codec&&a.channels===item.channels&&a.sampleRate===item.sampleRate,'Sound format changed');
   if(a.codec==='pcm'){
    ensure(a.containerSamples===item.samples,'Sound sample extent changed');
    // Signed integer PCM has no compressed packets. Walk every interleaved sample, including 24-bit words.
    const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let width=0,dataAt=0,n=0;
    for(let i=12;i<b.length;){const size=v.getUint32(i+4,true),tag=v.getUint32(i);
     if(tag===0x666d7420)width=v.getUint16(i+22,true)/8;
     if(tag===0x64617461){dataAt=i+8;n=size;}i+=8+size+(size&1);
    }
    ensure([2,3,4].includes(width)&&dataAt&&n===a.channels*item.samples*width,'PCM sample layout changed');
    let peak=0;
    for(let j=dataAt;j<dataAt+n;j+=width){
     const value=width===2?v.getInt16(j,true):width===4?v.getInt32(j,true):v.getUint16(j,true)+(v.getInt8(j+2)<<16);
     peak=Math.max(peak,Math.abs(value));
    }
    decoder='pcm-full-'+(width*8)+'-peak-'+peak;
   }else{
    const m=await env.PLOTPICKLE_MEDIA?.decodeAudio?.({actorId:req.headers.get('oai-authenticated-user-id'),bytes:b,mimeType:item.mime});
    ensure(m?.fullDecodeVerified&&m.samples===item.samples&&m.channels===item.channels&&m.sampleRate===item.sampleRate,'Trusted full audio decode required');
    decoder='trusted-host-mp3';
   }
  }
  const current=bucket.head?await bucket.head(key(req,item)):await bucket.get(key(req,item));
  ensure(equal(versionOf(current),version),'Storage version changed during verification');
  return {item,version,decoder};
 }
 // Before a first Scene Pass, a registered (but not necessarily locked) original can
 // be projected using its own host-created batch readback evidence. This establishes
 // byte availability only. It never approves an image or a sound placement.
 async function registrations(req,env,s,covered){
  const id=s.lastImageBatch?.batchId;
  if(!id||!s.project?.sourceOnly||s.shots.every(x=>covered.has(x.workingCopyId)))return;
  ensure(isHash(id),'Registration batch changed');
  const doc=await checkSource(s),dir=io.keyFor(req)+'/image-batches/'+id+'/';
  const data=await (await env.BUCKET.get(dir+'manifest.json'))?.json();
  if(!data)return;
  const m=data.manifest;
  ensure(data.confirmed===true&&await digest(m)===id&&m.scope.projectId===s.project.id&&m.scope.ppfSha256===s.project.ppfSha256&&
   m.scope.sourceRevision===s.project.sourceRevision&&m.scope.expectedRevision+1===s.lastImageBatch.revision&&
   s.lastImageBatch.revision<=s.revision&&m.rows.length<=113,'Exact registered batch unavailable');
  const selected=[];
  for(const [i,r] of m.rows.entries()){
   const a={block:r.block,miniBlock:r.miniBlock,shot:r.shot},found=s.shots.filter(t=>equal(t.address,a)),x=found[0];
   ensure(found.length===1&&x.sha256===r.sha256&&x.mime===r.mime&&x.bytes===r.bytes&&equal(x.passageIds,r.passageIds),
    'Registration source changed');
   verifyWorkingCopyRecord(s,x,doc);
   if(!covered.has(x.workingCopyId)&&!r.existingId)selected.push({i,x});
  }
  const versions=await metadata(req,env,selected.map(({x})=>({kind:'media',sha256:x.sha256})));
  for(let offset=0;offset<selected.length;offset+=6)await Promise.all(selected.slice(offset,offset+6).map(async({i,x},j)=>{
   const o=await env.BUCKET.get(dir+'receipts/'+i+'.json'),p=await o?.json(),v=versions[offset+j];
   ensure(p?.fullDecodeVerified===true&&p.readbackVerified===true&&p.index===i&&p.etag===v.etag&&
    (!p.version||p.version===v.version)&&p.sha256===x.sha256&&p.bytes===x.bytes&&p.mime===x.mime&&
    p.width===x.width&&p.height===x.height,'Original registration version changed');
   covered.add(x.workingCopyId);
  }));
 }
 return {inventory,metadata,prove,checkSource,registrations};
}
