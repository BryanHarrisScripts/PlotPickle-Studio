const hashPattern=/^[a-f0-9]{64}$/;
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const pinProps={projectId:{type:'string'},sourceRevision:{type:'integer',minimum:0},ppfSha256:{type:'string',pattern:hashPattern.source},expectedRevision:{type:'integer',minimum:0}};
const imgProps={block:{type:'integer',minimum:1,maximum:24},miniBlock:{type:'integer',minimum:1,maximum:4},shot:{type:'integer',minimum:1,maximum:25},passageIds:{type:'array',minItems:1,maxItems:20,items:{type:'string'}},sha256:{type:'string',pattern:hashPattern.source},mime:{enum:['image/png','image/webp']},base64:{type:'string',maxLength:8388608},label:{type:'string',maxLength:160}};
const tool=(name,description,properties,readOnlyHint)=>({name,description,inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}});
export const FIRST_IMAGES_TOOLS=[
 tool('studio_register_first_image_draft','Explicit creator-confirmed working-copy image at an exact address of a saved source-only PPF. Stores an explicitly addressed Studio-working-copy original, NOT a PPF asset, approved shot, or timeline clip. Exact original bytes, SHA and scoped passage IDs required. Maximum 240 working-copy originals per story, one exact original per call.',{...pinProps,...imgProps,confirmed:{const:true,type:'boolean'}},false),
 tool('studio_read_first_image_draft','Read exact original bytes and independently verify the stored Studio-working-copy image; no shot, approval, timeline or source changes.',{...pinProps,id:{type:'string'}},true)
];
const exact=(a,props)=>a&&Object.keys(a).sort().join(',')===Object.keys(props).sort().join(',');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const crcTable=Uint32Array.from({length:256},(_,i)=>{let x=i;for(let j=0;j<8;j++)x=(x&1)?(x>>>1)^0xedb88320:x>>>1;return x>>>0});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0;}
const text=(b,s,e)=>String.fromCharCode(...b.subarray(s,e));
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
// Strict bounded PNG decoding with every IDAT CRC checked, complete zlib
// stream decompressed, every scanline reconstructed. Unsupported formats
// fail closed; no provider or browser claim substitutes for server decode.
export async function decodeFirstPng(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<45||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))throw Error('Invalid PNG signature');
 let pos=8,w,h,bpp,idat=[],ended=false,seen=false,closed=false,total=0;
 while(pos+12<=bytes.length){
  const n=v.getUint32(pos),end=pos+12+n;
  if(n>bytes.length-pos-12||crc32(bytes.subarray(pos+4,pos+8+n))!==v.getUint32(pos+8+n))throw Error('Invalid PNG chunk length or CRC');
  const tag=text(bytes,pos+4,pos+8),d=pos+8;
  if(!seen){
   if(tag!=='IHDR'||n!==13)throw Error('Invalid PNG header');
   w=v.getUint32(d);h=v.getUint32(d+4);bpp=bytes[d+9]===2?3:bytes[d+9]===6?4:0;
   if(!integer(w,1,8192)||!integer(h,1,8192)||w*h>8388608||bytes[d+8]!==8||!bpp||bytes[d+10]||bytes[d+11]||bytes[d+12])throw Error('Only bounded non-interlaced 8-bit RGB/RGBA PNG supported by this decoder');
   seen=true;
  }else if(tag==='IDAT'){if(closed||n===0)throw Error('Invalid PNG image stream');idat.push(bytes.subarray(d,d+n));total+=n;}
  else if(tag==='IEND'){if(n||end!==bytes.length||!idat.length)throw Error('Invalid PNG end');ended=true;}
  else {if(idat.length)closed=true;if(tag==='IHDR'||['acTL','fcTL','fdAT'].includes(tag)||(/[A-Z]/.test(tag[0])&&tag!=='PLTE'))throw Error('Unsupported PNG chunk');}
  pos=end;
 }
 if(!ended||pos!==bytes.length)throw Error('Truncated PNG');
 const compressed=new Uint8Array(total);let offset=0;for(const d of idat){compressed.set(d,offset);offset+=d.length;}
 const rowSize=w*bpp, expected=(rowSize+1)*h, raw=new Uint8Array(expected);offset=0;
 const reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>expected){await reader.cancel();throw Error('PNG decoded size exceeds the header');}raw.set(value,offset);offset+=value.length;}}finally{reader.releaseLock();}
 if(offset!==expected)throw Error('PNG decoded size differs');
 let prev=new Uint8Array(rowSize),at=0;
 for(let y=0;y<h;y++){const f=raw[at++];if(f>4)throw Error('Invalid PNG filter');const row=new Uint8Array(rowSize);for(let x=0;x<rowSize;x++){const a=x>=bpp?row[x-bpp]:0,b=prev[x],c=x>=bpp?prev[x-bpp]:0;row[x]=(raw[at++]+(f===0?0:f===1?a:f===2?b:f===3?(a+b)>>>1:paeth(a,b,c)))&255;}prev=row;}
 return {width:w,height:h,fullDecodeVerified:true,decoder:'png-zlib-scanlines'};
}
async function decode(request,env,args,io){
 const {bytes,width,height}=io.inspectCandidate(args.base64,args.mime);
 if(await io.hashBytes(bytes)!==args.sha256)throw Error('Original image SHA differs');
 const pixels=args.mime==='image/png'?await decodeFirstPng(bytes):await (typeof env?.PLOTPICKLE_MEDIA?.decodeImage==='function'?env.PLOTPICKLE_MEDIA.decodeImage({actorId:request.headers.get('oai-authenticated-user-id'),bytes,mimeType:args.mime}):Promise.reject(Error('Trusted full WebP decoder unavailable; select an original supported PNG instead')));
 if(pixels?.fullDecodeVerified!==true||pixels.width!==width||pixels.height!==height)throw Error('Full original image decode not verified');
 return {bytes,width,height,decoder:args.mime==='image/png'?'png-zlib-scanlines':'trusted-host-decoder'};
}
function pin(state,args){
 if(!state.project?.sourceOnly||state.project.id!==args.projectId||state.project.sourceRevision!==args.sourceRevision||state.project.ppfSha256!==args.ppfSha256||state.revision!==args.expectedRevision)throw Error('Saved source-only project or Studio revision changed');
}
export async function firstImageDraftCall(name,request,env,args,io){
 const def=FIRST_IMAGES_TOOLS.find(t=>t.name===name);if(!def||!exact(args,def.inputSchema.properties))throw Error('Exact source pin and request fields required');
 const {state,etag}=await io.readState(request,env);pin(state,args);
 if(typeof state.sourceDocument!=='string'||await io.hashBytes(new TextEncoder().encode(state.sourceDocument))!==args.ppfSha256)throw Error('Exact original PPF bytes changed');
 const p=JSON.parse(state.sourceDocument);
 if(p.id!==args.projectId||p.revision!==args.sourceRevision)throw Error('Exact PPF identity differs');
 const records=state.firstImageDrafts??[];
 async function read(record){
  const obj=await env.BUCKET.get(io.mediaKey(request,record.sha256)),stored=obj&&await obj.json(),prefix='data:'+record.mime+';base64,';
  if(stored?.sha256!==record.sha256||!stored.dataUrl?.startsWith(prefix))throw Error('Stored draft image missing');
  const decoded=await decode(request,env,{...record,base64:stored.dataUrl.slice(prefix.length)},io);
  if(decoded.bytes.length!==record.bytes||decoded.width!==record.width||decoded.height!==record.height)throw Error('Stored image differs');
  return stored.dataUrl;
 }
 if(name==='studio_read_first_image_draft'){
  const record=records.find(r=>r.id===args.id&&r.projectId===args.projectId&&r.ppfSha256===args.ppfSha256&&r.sourceRevision===args.sourceRevision);
  if(!record)throw Error('No matching private first-image draft');
  const dataUrl=await read(record);
  if((await io.readState(request,env)).etag!==etag)throw Error('Studio changed during image read');
  return {record,dataUrl,readbackVerified:true};
 }
 if(args.confirmed!==true||!integer(args.block,1,24)||!integer(args.miniBlock,1,4)||!integer(args.shot,1,25)||!hashPattern.test(args.sha256)||!Array.isArray(args.passageIds)||args.passageIds.length<1||args.passageIds.length>20||new Set(args.passageIds).size!==args.passageIds.length||typeof args.label!=='string'||!args.label.trim()||args.label.length>160)throw Error('Explicit confirmation, image address and unique exact source passages required');
 const passages=p.sourceEvidence?.screenplay?.passages??[];
 for(const id of args.passageIds){const matches=passages.filter(x=>x.id===id&&typeof x.text==='string'&&x.blockNumber===args.block&&x.miniBlockNumber===args.miniBlock);if(matches.length!==1)throw Error('Passage is not uniquely in the selected Mini-Block');}
 const sameAddress=x=>x.block===args.block&&x.miniBlock===args.miniBlock&&x.shot===args.shot;
 if(state.shots.some(x=>sameAddress(x.address??{}))||records.some(sameAddress))throw Error('Address already registered; no overwrite or replacement');
 if(records.length>=240)throw Error('Working-copy original limit reached (240); review before expanding');
 const info=await decode(request,env,args,io);
 const record={id:crypto.randomUUID(),projectId:args.projectId,sourceRevision:args.sourceRevision,ppfSha256:args.ppfSha256,block:args.block,miniBlock:args.miniBlock,shot:args.shot,passageIds:[...args.passageIds],sha256:args.sha256,label:args.label,mime:args.mime,bytes:info.bytes.length,width:info.width,height:info.height,decode:info.decoder,fullDecodeVerified:true,kind:'studio-working-copy-image',nativePpfRegistered:false,humanApproved:false,locked:false,at:new Date().toISOString()};
 const key=io.mediaKey(request,record.sha256),dataUrl='data:'+args.mime+';base64,'+args.base64,img=JSON.stringify({sha256:record.sha256,dataUrl});
 const stored=await env.BUCKET.get(key);
 if(stored){if(!same(await stored.json(),JSON.parse(img)))throw Error('Existing storage for image SHA differs; no overwrite');}
 else if(!await env.BUCKET.put(key,img,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}}))throw Error('Image storage changed; retry after readback');
 await read(record);
 const shot={origin:'studio-working-copy',workingCopyId:record.id,shot:(record.block-1)*100+(record.miniBlock-1)*25+record.shot,address:{block:record.block,miniBlock:record.miniBlock,shot:record.shot},label:record.label,sha256:record.sha256,mime:record.mime,width:record.width,height:record.height,bytes:record.bytes,passageIds:record.passageIds,script:record.passageIds.map(id=>passages.find(x=>x.id===id).text).join('\n'),mediaVerified:true,ppfSaved:false,ppfLocked:false,nativePpfSaveVerified:false,nativePpfLockVerified:false,humanApproved:'Not approved',humanApprovalVerified:false,verification:'Studio-working-copy full decode and SHA; not a native PPF mapping'};
 const next={...state,shots:[...state.shots,shot],revision:state.revision+1,firstImageDrafts:[...records,record],audit:[...(state.audit??[]),{operation:'register-detached-first-image',at:record.at,id:record.id,sha256:record.sha256}]};
 if(!await env.BUCKET.put(io.keyFor(request),JSON.stringify(next),{onlyIf:{etagMatches:etag},httpMetadata:{contentType:'application/json'}}))throw Error('Studio revision conflict; existing records retained');
 const reopened=(await io.readState(request,env)).state;
 if(reopened.revision!==next.revision||!same(reopened.firstImageDrafts,next.firstImageDrafts)||reopened.sourceDocument!==state.sourceDocument||!same(reopened.shots.map(x=>({origin:x.origin,workingCopyId:x.workingCopyId,sha256:x.sha256})),next.shots.map(x=>({origin:x.origin,workingCopyId:x.workingCopyId,sha256:x.sha256})))||!same(reopened.reviews,state.reviews)||!same(reopened.timeline,state.timeline))throw Error('Draft state readback differs');
 await read(record);
 await io.catalogSnapshot(request,env,reopened);
 return {record,receipt:{readbackVerified:true,revision:reopened.revision,nativePpfModified:false,newlyRegisteredWorkingCopyShots:1,newlyRegisteredNativeShots:0,newlyLockedShots:0,timelineModified:false}};
}

export function verifyWorkingCopyRecord(state,shot,doc){
 const a=shot.address,record=(state.firstImageDrafts??[]).filter(r=>r.id===shot.workingCopyId);
 const r=record[0],p=state.project;
 if(record.length!==1||!p?.sourceOnly||r.kind!=='studio-working-copy-image'||r.projectId!==p.id||r.sourceRevision!==p.sourceRevision||r.ppfSha256!==p.ppfSha256||doc.id!==p.id||doc.revision!==p.sourceRevision||doc.assetRegistry?.assets?.length||
 shot.origin!=='studio-working-copy'||shot.assetId||shot.variationId||shot.artifactId||shot.ppfSaved!==false||shot.ppfLocked!==false||shot.nativePpfSaveVerified!==false||shot.nativePpfLockVerified!==false||
 shot.shot!==(a.block-1)*100+(a.miniBlock-1)*25+a.shot||r.block!==a.block||r.miniBlock!==a.miniBlock||r.shot!==a.shot||r.sha256!==shot.sha256||
 r.fullDecodeVerified!==true||shot.mediaVerified!==true||r.bytes!==shot.bytes||r.mime!==shot.mime||r.width!==shot.width||r.height!==shot.height||!same(r.passageIds,shot.passageIds)||!r.passageIds.length||new Set(r.passageIds).size!==r.passageIds.length)throw Error('Working-copy original identity differs');
 const passages=r.passageIds.map(id=>{const rows=doc.sourceEvidence?.screenplay?.passages?.filter(x=>x.id===id&&x.blockNumber===a.block&&x.miniBlockNumber===a.miniBlock&&typeof x.text==='string')??[];if(rows.length!==1)throw Error('Working-copy exact passage changed');return rows[0].text;});
 if(shot.script!==passages.join('\n'))throw Error('Working-copy exact text changed');
 return r;
}