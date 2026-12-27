// Private storage checkpoint controller. Existing Studio owns the source, timeline and originals.
// Never grant access to raw storage keys; actor comes from authenticated request.
const SHA=/^[a-f0-9]{64}$/;
const enc=new TextEncoder();
const positive=n=>Number.isSafeInteger(n)&&n>0;
const revision=n=>Number.isSafeInteger(n)&&n>=0;
const check=(v,msg)=>{if(!v)throw Error(msg)};
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
const fingerprint=o=>hash(enc.encode(JSON.stringify(canonical(o))));
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const scope={projectId:{type:'string',minLength:1,maxLength:160},ppfSha256:{type:'string',pattern:SHA.source},sourceRevision:{type:'integer',minimum:0},expectedRevision:{type:'integer',minimum:0},expectedTimelineRevision:{type:'integer',minimum:0}};
const baseProps={...scope,pictures:{type:'array',maxItems:2400,items:{type:'integer',minimum:1,maximum:2400}},audioIds:{type:'array',maxItems:2400,items:{type:'string',maxLength:160}},destination:{type:'string',enum:['chatgpt-space','my-computer']}};
const checkpointId={checkpointId:{type:'string',pattern:SHA.source}};
const tool=(name,description,properties,readOnlyHint)=>({name,title:description.split('.')[0],description,inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}});
export const storageCheckpointTools=[
 tool('studio_preview_storage_checkpoint','Review selected original identities and exact timeline checkpoint. No writes, no claims about available external storage.',baseProps,true),
 tool('studio_create_storage_checkpoint','Creator-confirmed immutable Studio metadata checkpoint. No external transfer, new approvals, or story/timeline change.',{...baseProps,previewFingerprint:{type:'string',pattern:SHA.source},confirmed:{type:'boolean',const:true}},false),
 tool('studio_read_storage_checkpoint','Read exact saved private metadata checkpoint. No project mutation or claim of a verified external archive.',checkpointId,true),
 tool('studio_read_checkpoint_range','Read one bounded verified source or media range from a private checkpoint, while its original source is active and unchanged. No destination receipt is inferred.',{...checkpointId,fileSha256:{type:'string',pattern:SHA.source},offset:{type:'integer',minimum:0},length:{type:'integer',minimum:1,maximum:262144}},true)
];
const exact=(obj,props)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(',')===Object.keys(props).sort().join(',');
function validateScope(a,s){
 check(typeof a.projectId==='string'&&a.projectId.length>0&&a.projectId.length<=160&&SHA.test(a.ppfSha256)&&revision(a.sourceRevision)&&revision(a.expectedRevision)&&revision(a.expectedTimelineRevision),'Exact source and edit pin required');
 check(s.project?.id===a.projectId&&s.project?.ppfSha256===a.ppfSha256&&s.project?.sourceRevision===a.sourceRevision&&s.revision===a.expectedRevision&&s.timeline?.revision===a.expectedTimelineRevision&&s.timeline?.fps===24,'Active source or timeline changed; reopen and review');
 return Object.fromEntries(Object.keys(scope).map(k=>[k,a[k]]));
}
const fileExt={ 'image/png':'png','image/webp':'webp','audio/wav':'wav','audio/mpeg':'mp3' };
const identity=(kind,id,x)=>({
 kind,id,sha256:x.sha256,bytes:x.bytes,mime:x.mime,
 sourceAddress:kind==='picture'?{block:x.address.block,miniBlock:x.address.miniBlock,shot:x.address.shot}:null,
 passageIds:kind==='picture'?(x.passageIds??[]):[],
 creatorApproval:kind==='picture'&&x.humanApprovalVerified===true?'verified-working-copy-lock':'not-asserted-by-checkpoint',
 origin:'plotpickle-studio',
});
function selectedManifest(a,s,sourceBytes){
 check(Array.isArray(a.pictures)&&a.pictures.length<=2400&&new Set(a.pictures).size===a.pictures.length&&a.pictures.every(x=>positive(x)&&x<=2400)&&Array.isArray(a.audioIds)&&a.audioIds.length<=2400&&new Set(a.audioIds).size===a.audioIds.length&&a.audioIds.every(x=>typeof x==='string'&&x.length>0&&x.length<=160)&&['chatgpt-space','my-computer'].includes(a.destination),'Explicit unique selection and destination required');
 const assets=[];
 for(const shot of [...a.pictures].sort((x,y)=>x-y)){
  const hits=(s.shots??[]).filter(x=>x.shot===shot);
  check(hits.length===1&&hits[0].mediaVerified===true&&SHA.test(hits[0].sha256)&&positive(hits[0].bytes)&&hits[0].address&&['image/png','image/webp'].includes(hits[0].mime),'Selected picture lacks exact original record');
  assets.push(identity('picture',shot,hits[0]));
 }
 for(const id of [...a.audioIds].sort()){
  const hits=(s.audioAssets??[]).filter(x=>x.id===id&&x.projectId===a.projectId&&x.ppfSha256===a.ppfSha256&&x.sourceRevision===a.sourceRevision);
  check(hits.length===1&&hits[0].mediaVerified===true&&SHA.test(hits[0].sha256)&&positive(hits[0].bytes)&&['audio/wav','audio/mpeg'].includes(hits[0].mime),'Selected audio lacks exact original record');
  assets.push(identity('audio',id,hits[0]));
 }
 const originals=new Map();
 for(const x of assets){const old=originals.get(x.sha256);check(!old||old.bytes===x.bytes&&old.mime===x.mime,'Same hash has conflicting identity');if(!old)originals.set(x.sha256,{sha256:x.sha256,bytes:x.bytes,mime:x.mime,name:x.sha256+'.'+fileExt[x.mime]});}
 const lanes=['video','dialogue','action','foley','ambience','music'];
 check(revision(s.timeline.totalFrames)&&s.timeline.totalFrames<=172800&&lanes.every(l=>Array.isArray(s.timeline.tracks?.[l])),'Exact six-track timeline required');
 const tracks=Object.fromEntries(lanes.map(l=>[l,s.timeline.tracks[l].map(c=>{
  check(typeof c.id==='string'&&revision(c.startFrame)&&positive(c.durationFrames)&&c.startFrame+c.durationFrames<=s.timeline.totalFrames&&revision(c.sourceInFrame??0)&&SHA.test(c.sha256),'Invalid timeline placement');
  return {id:c.id,sha256:c.sha256,engineShot:c.sourceShot?.shot??null,audioAssetId:c.audioAssetId??null,startFrame:c.startFrame,durationFrames:c.durationFrames,sourceInFrame:c.sourceInFrame??0,gainDb:c.gainDb??0,muted:c.muted===true,reviewRequired:c.reviewRequired===true};
 })]));
 const missingPlacements=Object.entries(tracks).flatMap(([lane,clips])=>clips.filter(c=>!assets.some(x=>x.sha256===c.sha256&&(lane==='video'?x.kind==='picture'&&x.id===c.engineShot:x.kind==='audio'&&x.id===c.audioAssetId))).map(c=>({lane,id:c.id,sha256:c.sha256})));
 const files=[{name:'source.ppf.json',sha256:a.ppfSha256,bytes:sourceBytes,mime:'application/json'},...[...originals.values()].sort((a,b)=>a.sha256.localeCompare(b.sha256))];
 check(new Set(files.map(x=>x.sha256)).size===files.length,'Unexpected source and original hash collision');
 const totalBytes=files.reduce((n,x)=>n+x.bytes,0);check(positive(totalBytes),'Unsafe size estimate');
 return {schema:'plotpickle.storage-checkpoint.v1',pin:validateScope(a,s),destination:a.destination,title:s.project.title,assets,files,timeline:{fps:24,totalFrames:s.timeline.totalFrames,revision:s.timeline.revision,tracks},missingPlacements,expectedBytes:totalBytes,scope:'exact source PPF and selected picture/audio records; motion, detached references and history not archived by this step',capacity:{availableBytes:null,status:'unknown'},status:'metadata-only-not-archived',externalTransferVerified:false};
}
async function preview(a,callOriginal){
 const s=await callOriginal('studio_get_state',{});validateScope(a,s);
 check(typeof s.sourceDocument==='string','Exact source PPF unavailable');
 const bytes=enc.encode(s.sourceDocument);
 check(bytes.length<=4*1024*1024&&await hash(bytes)===a.ppfSha256,'Original PPF changed');
 const source=JSON.parse(s.sourceDocument.replace(/^\uFEFF/,''));check(source.id===a.projectId&&source.revision===a.sourceRevision,'Original identity changed');
 const manifest=selectedManifest(a,s,bytes.length);
 return {manifest,source:s.sourceDocument,id:await fingerprint(manifest)};
}
async function root(uid,id){check(typeof uid==='string'&&uid.length&&SHA.test(id),'Private sign-in and checkpoint ID required');return 'studio-storage/v1/'+await hash(enc.encode(uid))+'/checkpoints/'+id+'.json'}
async function readRecord(bucket,uid,id){
 const key=await root(uid,id),o=await bucket.get(key);
 check(o,'Private checkpoint unavailable');const raw=await o.text(),record=JSON.parse(raw);
 check(record?.schema==='plotpickle.saved-storage-checkpoint.v1'&&record.id===id&&await fingerprint(record.manifest)===id&&await hash(enc.encode(record.source))===record.manifest.pin.ppfSha256,'Stored checkpoint integrity failed');
 return {key,raw,record};
}
function summary(record){return {checkpointId:record.id,manifest:record.manifest,checkpointStored:true,readbackVerified:true,externalArchiveVerified:false,noStoryWrites:true}}
async function readRange(record,a,callOriginal){
 check(SHA.test(a.fileSha256)&&revision(a.offset)&&positive(a.length)&&a.length<=262144,'Bounded read required');
 const f=record.manifest.files.find(x=>x.sha256===a.fileSha256);check(f&&a.offset+a.length<=f.bytes,'Range outside checkpoint file');
 let bytes;
 if(f.name==='source.ppf.json')bytes=enc.encode(record.source);
 else{
  // Original assets remain authoritative in Studio; no new duplicate media store.
  const p=record.manifest.pin,s=await callOriginal('studio_get_state',{});validateScope(p,s);
  const x=record.manifest.assets.find(x=>x.sha256===f.sha256);
  const r=x.kind==='picture'?await callOriginal('studio_get_image',{shot:x.id}):await callOriginal('studio_get_audio',{audioAssetId:x.id});
  const prefix='data:'+f.mime+';base64,';
  check(typeof r.dataUrl==='string'&&r.dataUrl.startsWith(prefix)&&r.dataUrl.length<=Math.ceil(f.bytes/3)*4+prefix.length,'Original data unavailable');
  if(x.kind==='picture')check(r.sha256===f.sha256,'Picture hash changed');
  else check(r.readbackVerified===true&&r.asset?.sha256===f.sha256&&r.asset?.projectId===p.projectId&&r.asset?.ppfSha256===p.ppfSha256&&r.asset?.sourceRevision===p.sourceRevision,'Audio identity changed');
  bytes=Uint8Array.from(atob(r.dataUrl.slice(prefix.length)),c=>c.charCodeAt(0));
  const fresh=await callOriginal('studio_get_state',{});validateScope(p,fresh);
 }
 check(bytes.length===f.bytes&&await hash(bytes)===f.sha256,'Original bytes changed');
 const chunk=bytes.subarray(a.offset,a.offset+a.length);
 return {checkpointId:record.id,fileSha256:f.sha256,offset:a.offset,length:chunk.length,totalBytes:f.bytes,mime:f.mime,base64:b64(chunk),chunkSha256:await hash(chunk),sourceBytesVerified:true,destinationVerified:false};
}
export async function handleStorageCheckpoint({name,args,uid,bucket,callOriginal}){
 const t=storageCheckpointTools.find(x=>x.name===name);check(uid&&bucket&&t&&exact(args,t.inputSchema.properties),'Private exact checkpoint request required');
 if(name==='studio_preview_storage_checkpoint'){const x=await preview(args,callOriginal);return {previewFingerprint:x.id,manifest:x.manifest,readOnly:true,checkpointStored:false};}
 if(name==='studio_create_storage_checkpoint'){
  check(args.confirmed===true&&SHA.test(args.previewFingerprint),'Explicit checkpoint approval required');
  const x=await preview(args,callOriginal);check(x.id===args.previewFingerprint,'Reopen checkpoint preview; source/selection changed');
  const record={schema:'plotpickle.saved-storage-checkpoint.v1',id:x.id,manifest:x.manifest,source:x.source};
  const key=await root(uid,x.id),raw=JSON.stringify(record);
  // Immutable content-addressed conditional create; retry exact existing record.
  const prior=await bucket.get(key);
  if(prior)check(await prior.text()===raw,'Conflicting checkpoint record');
  else await bucket.put(key,raw,{onlyIf:{etagDoesNotMatch:'*'}});
  const fresh=await readRecord(bucket,uid,x.id);check(fresh.raw===raw,'Checkpoint readback changed');
  return summary(fresh.record);
 }
 const {record}=await readRecord(bucket,uid,args.checkpointId);
 if(name==='studio_read_storage_checkpoint')return summary(record);
 return readRange(record,args,callOriginal);
}
