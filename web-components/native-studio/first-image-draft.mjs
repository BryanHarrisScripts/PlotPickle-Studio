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
 const def=FIRST_IMAGES_TOOLS.find(t=>t.name===name),repair=name==='studio_register_first_image_draft'&&env.PLOTPICKLE_SEPARATE_REPAIR===true&&args.previous; if(!def||!exact(args,repair?{...def.inputSchema.properties,previous:{}}:def.inputSchema.properties))throw Error('Exact source pin and request fields required');
 if(batchTools.some(t=>t.name===name))return imageBatchCall(name,request,env,args,io);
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
 const old=records.find(sameAddress),oldShot=state.shots.find(x=>sameAddress(x.address??{}));
 if(repair){
  const n=(args.block-1)*100+(args.miniBlock-1)*25+args.shot,prior=args.previous;
  if(!exact(prior,{id:0,sha256:0})||!old||!oldShot||old.id!==prior.id||old.sha256!==prior.sha256||old.sha256===args.sha256||old.locked!==false||old.humanApproved!==false||oldShot.humanApprovalVerified!==false||state.reviews?.['image:'+n]||Object.values(state.timeline?.tracks??{}).flat().some(x=>x.sourceShot?.block===args.block&&x.sourceShot?.miniBlock===args.miniBlock&&(x.sourceShot?.localShot??x.sourceShot?.shot)===args.shot)||!same(verifyWorkingCopyRecord(state,oldShot,p),old))throw Error('Exact unlocked unplaced previous original required');
  await read(old);
 }else if(oldShot||old)throw Error('Address already registered; no overwrite or replacement');
 if(!repair&&records.length>=240)throw Error('Working-copy original limit reached (240); review before expanding');
 const info=await decode(request,env,args,io);
 const record={id:crypto.randomUUID(),projectId:args.projectId,sourceRevision:args.sourceRevision,ppfSha256:args.ppfSha256,block:args.block,miniBlock:args.miniBlock,shot:args.shot,passageIds:[...args.passageIds],sha256:args.sha256,label:args.label,mime:args.mime,bytes:info.bytes.length,width:info.width,height:info.height,decode:info.decoder,fullDecodeVerified:true,kind:'studio-working-copy-image',nativePpfRegistered:false,humanApproved:false,locked:false,at:new Date().toISOString()};
 const key=io.mediaKey(request,record.sha256),dataUrl='data:'+args.mime+';base64,'+args.base64,img=JSON.stringify({sha256:record.sha256,dataUrl});
 const stored=await env.BUCKET.get(key);
 if(stored){if(!same(await stored.json(),JSON.parse(img)))throw Error('Existing storage for image SHA differs; no overwrite');}
 else if(!await env.BUCKET.put(key,img,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}}))throw Error('Image storage changed; retry after readback');
 await read(record);
 const shot={origin:'studio-working-copy',workingCopyId:record.id,shot:(record.block-1)*100+(record.miniBlock-1)*25+record.shot,address:{block:record.block,miniBlock:record.miniBlock,shot:record.shot},label:record.label,sha256:record.sha256,mime:record.mime,width:record.width,height:record.height,bytes:record.bytes,passageIds:record.passageIds,script:record.passageIds.map(id=>passages.find(x=>x.id===id).text).join('\n'),mediaVerified:true,ppfSaved:false,ppfLocked:false,nativePpfSaveVerified:false,nativePpfLockVerified:false,humanApproved:'Not approved',humanApprovalVerified:false,verification:'Studio-working-copy full decode and SHA; not a native PPF mapping'};
 const next={...state,shots:repair?state.shots.map(x=>x===oldShot?shot:x):[...state.shots,shot],revision:state.revision+1,firstImageDrafts:repair?records.map(x=>x===old?record:x):[...records,record],audit:[...(state.audit??[]),{operation:repair?'replace-unlocked-first-image':'register-detached-first-image',at:record.at,id:record.id,sha256:record.sha256,...(repair?{superseded:old}: {})}]};
 if(!await env.BUCKET.put(io.keyFor(request),JSON.stringify(next),{onlyIf:{etagMatches:etag},httpMetadata:{contentType:'application/json'}}))throw Error('Studio revision conflict; existing records retained');
 const reopened=(await io.readState(request,env)).state;
 if(reopened.revision!==next.revision||!same(reopened.audit,next.audit)||!same(reopened.firstImageDrafts,next.firstImageDrafts)||reopened.sourceDocument!==state.sourceDocument||!same(reopened.shots.map(x=>({origin:x.origin,workingCopyId:x.workingCopyId,sha256:x.sha256})),next.shots.map(x=>({origin:x.origin,workingCopyId:x.workingCopyId,sha256:x.sha256})))||!same(reopened.reviews,state.reviews)||!same(reopened.timeline,state.timeline))throw Error('Draft state readback differs');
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
// A creator authorizes the exact address/bytes manifest once. The app can upload
// bounded groups and resume interruptions; original media & receipts are
// content-addressed and an atomic final commit registers only verified pictures.
// Import does NOT approve/lock images or modify any PPF/timeline.
const batchRowProps={block:imgProps.block,miniBlock:imgProps.miniBlock,shot:imgProps.shot,passageIds:imgProps.passageIds,sha256:imgProps.sha256,mime:imgProps.mime,label:imgProps.label,libraryFileId:{type:'string',maxLength:200},bytes:{type:'integer',minimum:1,maximum:6291456}};
const batchRows={type:'array',minItems:1,maxItems:113,items:{type:'object',properties:batchRowProps,required:Object.keys(batchRowProps),additionalProperties:false}};
const batchRef={...pinProps,batchId:{type:'string',pattern:hashPattern.source}};
const stageRowProps={index:{type:'integer',minimum:0,maximum:112},base64:{type:'string',maxLength:8388608}};
const batchTools=[
 tool('studio_preview_image_batch','Read-only preview exact ordered original-image manifest for up to 113 working-copy addresses. Existing identical registered records are preserved. No images loaded or approved.',{...pinProps,rows:batchRows},true),
 tool('studio_begin_image_batch','Begin one explicitly creator-confirmed exact previously previewed image manifest. No Studio state changes. Technical upload and commit may resume for this exact manifest without another creative approval.',{...pinProps,rows:batchRows,batchId:{type:'string',pattern:hashPattern.source},confirmed:{const:true,type:'boolean'}},false),
 tool('studio_stage_image_batch','Stage bounded original media bytes for an already confirmed manifest. Empty base64 asks to re-read an exact previously stored original; otherwise send original bytes. A thumbnail, URL or file name is not enough. Hash, decode and independently reopen each original, then record exact storage receipt. No registration or lock.',{...batchRef,items:{type:'array',minItems:1,maxItems:4,items:{type:'object',properties:stageRowProps,required:Object.keys(stageRowProps),additionalProperties:false}}},false),
 tool('studio_image_batch_status','Read exact prior manifest and verify staged storage receipt versions; identify remaining addresses. No writes or approvals.',batchRef,true),
 tool('studio_commit_image_batch','Atomically register an already creator-confirmed exact manifest after every selected original has a verified storage receipt. Existing originals, approvals, source and edit preserved. No new lock or timeline changes.',batchRef,false)
];
FIRST_IMAGES_TOOLS.push(...batchTools);
const rowAddress=r=>[r.block,r.miniBlock,r.shot].join('/');
const batchSource=(r)=>({projectId:r.projectId,sourceRevision:r.sourceRevision,ppfSha256:r.ppfSha256,expectedRevision:r.expectedRevision});
function batchPrefix(request,io,id){if(!hashPattern.test(id))throw Error('Invalid batch fingerprint');return io.keyFor(request)+'/image-batches/'+id;}
const manifestKey=(req,io,id)=>batchPrefix(req,io,id)+'/manifest.json';
const receiptKey=(req,io,id,i)=>batchPrefix(req,io,id)+'/receipts/'+i+'.json';
function requireBatchSource(state,args){pin(state,args);if(typeof state.sourceDocument!=='string')throw Error('Exact source document required');}
async function batchManifest(request,env,args,io,state){
 requireBatchSource(state,args);
 if(await io.hashBytes(new TextEncoder().encode(state.sourceDocument))!==args.ppfSha256)throw Error('Exact PPF bytes changed');
 const doc=JSON.parse(state.sourceDocument);if(doc.id!==args.projectId||doc.revision!==args.sourceRevision)throw Error('Exact PPF identity differs');
 if(!Array.isArray(args.rows)||!args.rows.length||args.rows.length>113)throw Error('Select 1–113 original images');
 const passages=doc.sourceEvidence?.screenplay?.passages??[],addresses=new Set(),rows=[];
 let last=0;
 for(const r of args.rows){
  if(!exact(r,batchRowProps)||!integer(r.block,1,24)||!integer(r.miniBlock,1,4)||!integer(r.shot,1,25)||!hashPattern.test(r.sha256)||!['image/png','image/webp'].includes(r.mime)||!integer(r.bytes,1,6291456)||typeof r.label!=='string'||!r.label.trim()||r.label.length>160||typeof r.libraryFileId!=='string'||(!r.libraryFileId.trim()&&!(env.PLOTPICKLE_SEPARATE_BATCH===true&&r.libraryFileId===''))||r.libraryFileId.length>200||!Array.isArray(r.passageIds)||!r.passageIds.length||r.passageIds.length>20||new Set(r.passageIds).size!==r.passageIds.length)throw Error('Invalid exact image manifest row');
  const address=rowAddress(r),global=(r.block-1)*100+(r.miniBlock-1)*25+r.shot;
  if(addresses.has(address)||global<=last)throw Error('Manifest must be in increasing unique picture order');addresses.add(address);last=global;
  for(const id of r.passageIds)if(passages.filter(x=>x.id===id&&typeof x.text==='string'&&x.blockNumber===r.block&&x.miniBlockNumber===r.miniBlock).length!==1)throw Error('Passage is not uniquely in selected Mini-Block: '+address);
  const registered=state.shots.filter(x=>rowAddress(x.address??{})===address);
  if(registered.length>1)throw Error('Ambiguous existing address '+address);
  if(registered.length){const old=registered[0];verifyWorkingCopyRecord(state,old,doc);if(old.sha256!==r.sha256||old.mime!==r.mime||old.bytes!==r.bytes||!same(old.passageIds,r.passageIds))throw Error('Existing address has a different original: '+address);}
  rows.push({block:r.block,miniBlock:r.miniBlock,shot:r.shot,sha256:r.sha256,mime:r.mime,bytes:r.bytes,passageIds:[...r.passageIds],label:r.label,libraryFileId:r.libraryFileId,existingId:registered[0]?.workingCopyId??null});
 }
 if((state.firstImageDrafts??[]).length+rows.filter(r=>!r.existingId).length>240)throw Error('Working-copy original limit reached (240)');
 const manifest={scope:batchSource(args),rows};
 return {doc,manifest,batchId:await io.hashBytes(new TextEncoder().encode(JSON.stringify(manifest)))};
}
async function readBatchObject(env,key){const obj=await env.BUCKET.get(key);return obj?{obj,value:await obj.json()}:null;}
async function loadConfirmedBatch(request,env,args,io){
 const got=await readBatchObject(env,manifestKey(request,io,args.batchId));
 if(!got?.value?.confirmed||!same(got.value.manifest.scope,batchSource(args))||await io.hashBytes(new TextEncoder().encode(JSON.stringify(got.value.manifest)))!==args.batchId)throw Error('Exact confirmed batch not found');
 return got.value.manifest;
}
async function batchStorageReceipt(request,env,args,io,manifest,i){
 const row=manifest.rows[i],got=await readBatchObject(env,receiptKey(request,io,args.batchId,i));
 if(!got)return null;
 const rec=got.value;
 if(rec.sha256!==row.sha256||rec.bytes!==row.bytes||rec.mime!==row.mime||rec.fullDecodeVerified!==true||rec.readbackVerified!==true||typeof rec.etag!=='string'||rec.index!==i)throw Error('Staged receipt differs for '+rowAddress(row));
 const key=io.mediaKey(request,row.sha256),o=typeof env.BUCKET.head==='function'?await env.BUCKET.head(key):await env.BUCKET.get(key);
 if(!o||o.etag!==rec.etag)throw Error('Original storage changed; restage exact bytes: '+rowAddress(row));
 return rec;
}
async function stageBatchRow(request,env,args,io,manifest,i,base64){
 const row=manifest.rows[i];if(!row)throw Error('Unrecognized batch row');
 const oldReceipt=await readBatchObject(env,receiptKey(request,io,args.batchId,i));
 let existing=null;try{existing=await batchStorageReceipt(request,env,args,io,manifest,i);}catch(e){if(!oldReceipt||oldReceipt.value.sha256!==row.sha256||oldReceipt.value.index!==i)throw e;}
 if(existing){if(base64!==''&&await io.hashBytes(io.inspectCandidate(base64,row.mime).bytes)!==row.sha256)throw Error('Retry original hash differs');return {...existing,alreadyStaged:true};}
 const prefix='data:'+row.mime+';base64,',key=io.mediaKey(request,row.sha256);
 if(base64===''){const saved=await readBatchObject(env,key);if(saved?.value?.sha256!==row.sha256||!saved.value.dataUrl?.startsWith(prefix))throw Error('Original not already stored; send exact authorized bytes');base64=saved.value.dataUrl.slice(prefix.length);}
 if(typeof base64!=='string'||base64.length>8388608)throw Error('Original image payload too large');
 const info=await decode(request,env,{...row,base64},io);if(info.bytes.length!==row.bytes)throw Error('Original byte count differs');
 const img={sha256:row.sha256,dataUrl:prefix+base64},old=await readBatchObject(env,key);
 if(old){if(!same(old.value,img))throw Error('Existing storage differs; no overwrite');}
 else if(!await env.BUCKET.put(key,JSON.stringify(img),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}}))throw Error('Original storage changed; retry after readback');
 const saved=await readBatchObject(env,key);if(!saved||!same(saved.value,img))throw Error('Independent original readback differs');
 // Re-hash and fully decode storage bytes, not just the incoming payload.
 const verified=await decode(request,env,{...row,base64:saved.value.dataUrl.slice(prefix.length)},io);if(verified.bytes.length!==row.bytes||verified.width!==info.width||verified.height!==info.height||!saved.obj.etag)throw Error('Original readback identity differs');
 const rec={index:i,sha256:row.sha256,bytes:row.bytes,mime:row.mime,width:info.width,height:info.height,decoder:info.decoder,fullDecodeVerified:true,readbackVerified:true,etag:saved.obj.etag};
 if(!await env.BUCKET.put(receiptKey(request,io,args.batchId,i),JSON.stringify(rec),{onlyIf:oldReceipt?{etagMatches:oldReceipt.obj.etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}}))throw Error('Stage receipt conflict; retry status');
 const check=await batchStorageReceipt(request,env,args,io,manifest,i);if(!same(check,rec))throw Error('Stage receipt readback differs');
 return {...rec,alreadyStaged:false};
}
async function imageBatchCall(name,request,env,args,io){
 const {state,etag}=await io.readState(request,env);
 if(name==='studio_preview_image_batch'||name==='studio_begin_image_batch'){
  const {manifest,batchId}=await batchManifest(request,env,args,io,state);
  if(name==='studio_preview_image_batch'){
   // Read only. A previously authorized, intact manifest remains resumable after a restart.
   const existing=await readBatchObject(env,manifestKey(request,io,batchId));
   if(existing&&!same(existing.value,{confirmed:true,manifest}))throw Error('Batch manifest differs');
   const confirmed=!!existing;
   return {batchId,source:manifest.scope,rows:manifest.rows.map((r,index)=>({index,...r})),
    newPictures:manifest.rows.filter(x=>!x.existingId).length,existingPictures:manifest.rows.filter(x=>x.existingId).length,
    requiresConfirmation:!confirmed,confirmed,nativePpfModified:false};
  }
  if(args.confirmed!==true||args.batchId!==batchId)throw Error('Explicit exact manifest confirmation required');
  const key=manifestKey(request,io,batchId),stored={confirmed:true,manifest};
  const old=await readBatchObject(env,key);
  if(old){if(!same(old.value,stored))throw Error('Batch manifest differs');}
  else if(!await env.BUCKET.put(key,JSON.stringify(stored),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}}))throw Error('Manifest write conflict; retry');
  await loadConfirmedBatch(request,env,args,io);
  return {batchId,source:manifest.scope,total:manifest.rows.length,confirmed:true,registered:0,alreadyBegun:!!old};
 }
 const batchId=args.batchId,manifest=await loadConfirmedBatch(request,env,args,io);
 if(state.project?.id!==args.projectId||state.project?.ppfSha256!==args.ppfSha256||state.project?.sourceRevision!==args.sourceRevision)throw Error('Active project or source changed');
 // Exact post-commit retry: confirm all mappings still match and no source changed.
 if(state.lastImageBatch?.batchId===args.batchId&&state.lastImageBatch.revision===state.revision){
  for(const row of manifest.rows){const x=state.shots.filter(s=>rowAddress(s.address??{})===rowAddress(row));if(x.length!==1||x[0].sha256!==row.sha256||x[0].bytes!==row.bytes||!same(x[0].passageIds,row.passageIds))throw Error('Committed mapping changed');}
  if(name==='studio_stage_image_batch')throw Error('Batch already registered');
  if(name==='studio_commit_image_batch')await io.catalogSnapshot(request,env,state);
  return {batchId,receipt:state.lastImageBatch,alreadyCommitted:true,registered:manifest.rows.length};
 }
 requireBatchSource(state,args);
 if(name==='studio_stage_image_batch'){
  if(!Array.isArray(args.items)||!args.items.length||args.items.length>4||new Set(args.items.map(x=>x.index)).size!==args.items.length||args.items.reduce((n,x)=>n+(typeof x.base64==='string'?x.base64.length:0),0)>16*1024*1024)throw Error('Stage up to four distinct bounded images (16 MiB encoded)');
  const results=[];for(const item of args.items){if(!exact(item,stageRowProps)||!integer(item.index,0,manifest.rows.length-1))throw Error('Invalid batch stage item');results.push(await stageBatchRow(request,env,args,io,manifest,item.index,item.base64));}
  return {batchId,results,registered:0,nativePpfModified:false};
 }
 const staged=[],remaining=[];for(const [i,r] of manifest.rows.entries()){let rec=null,reason='Not staged';try{rec=await batchStorageReceipt(request,env,args,io,manifest,i);}catch(e){reason=e.message;}if(rec)staged.push(rec);else remaining.push({index:i,address:rowAddress(r),sha256:r.sha256,existingId:r.existingId,reason});}
 if(name==='studio_image_batch_status')return {batchId,total:manifest.rows.length,staged:staged.length,remaining,registered:0,complete:remaining.length===0,nativePpfModified:false};
 if(name!=='studio_commit_image_batch')throw Error('Unknown image batch action');
 if(remaining.length)throw Error('Batch not fully staged; resume missing originals: '+remaining.map(x=>x.address).join(', '));
 if(await io.hashBytes(new TextEncoder().encode(state.sourceDocument))!==args.ppfSha256)throw Error('Exact source bytes changed');
 for(const [i,row] of manifest.rows.entries()){
  const rec=staged[i];if(rec.index!==i)throw Error('Ordered receipt mismatch');
  // The private scoped native-picker batch requires a fresh full original proof,
  // not only the receipt's immutable object version. One row at a time.
  if(env.PLOTPICKLE_SEPARATE_BATCH===true){const stored=await readBatchObject(env,io.mediaKey(request,row.sha256)),prefix='data:'+row.mime+';base64,';
   if(!stored||stored.obj.etag!==rec.etag||stored.value.sha256!==row.sha256||!stored.value.dataUrl?.startsWith(prefix))throw Error('Exact original changed before batch commit');
   const proof=await decode(request,env,{...row,base64:stored.value.dataUrl.slice(prefix.length)},io);
   if(proof.bytes.length!==row.bytes||proof.width!==rec.width||proof.height!==rec.height)throw Error('Exact original decode changed before batch commit');}

 }
 const doc=JSON.parse(state.sourceDocument),next=composeExactBatchRegistration(state,args,manifest,staged,new Date().toISOString(),manifest.rows.map(()=>crypto.randomUUID()));
 if(!await env.BUCKET.put(io.keyFor(request),JSON.stringify(next),{onlyIf:{etagMatches:etag},httpMetadata:{contentType:'application/json'}}))throw Error('Studio revision conflict; manifest and staged bytes retained, no registration confirmed');
 const reopened=(await io.readState(request,env)).state;
 if(reopened.revision!==next.revision||!same(reopened.lastImageBatch,next.lastImageBatch)||!same(reopened.firstImageDrafts,next.firstImageDrafts)||reopened.sourceDocument!==state.sourceDocument||!same(reopened.reviews,state.reviews)||!same(reopened.timeline,state.timeline)||!same(reopened.shots.map(x=>({origin:x.origin,workingCopyId:x.workingCopyId,sha256:x.sha256})),next.shots.map(x=>({origin:x.origin,workingCopyId:x.workingCopyId,sha256:x.sha256}))))throw Error('Batch state readback differs');
 for(const row of manifest.rows){const shot=reopened.shots.find(s=>rowAddress(s.address??{})===rowAddress(row));verifyWorkingCopyRecord(reopened,shot,doc);}
 await io.catalogSnapshot(request,env,reopened);
 return {batchId,receipt:{...reopened.lastImageBatch,readbackVerified:true},alreadyCommitted:false,registered:manifest.rows.length};
}

export function composeExactBatchRegistration(state,args,manifest,staged,at,ids){
 if(!Array.isArray(ids)||ids.length!==manifest.rows.length||ids.some(x=>typeof x!=='string')||typeof at!=='string'||staged.length!==manifest.rows.length)throw Error('Exact deterministic batch composition required');
 const batchId=args.batchId;
 const doc=JSON.parse(state.sourceDocument),passages=doc.sourceEvidence?.screenplay?.passages??[],next=structuredClone(state),now=at,added=[];
 for(const [i,row] of manifest.rows.entries()){
  const rec=staged[i];if(rec.index!==i)throw Error('Ordered receipt mismatch');
  const matches=next.shots.filter(x=>rowAddress(x.address??{})===rowAddress(row));
  if(row.existingId){if(matches.length!==1||matches[0].workingCopyId!==row.existingId||matches[0].sha256!==row.sha256||matches[0].bytes!==row.bytes||!same(matches[0].passageIds,row.passageIds))throw Error('Existing registration changed');verifyWorkingCopyRecord(state,matches[0],doc);continue;}
  if(matches.length)throw Error('Address already registered');
  const record={id:ids[i],projectId:args.projectId,sourceRevision:args.sourceRevision,ppfSha256:args.ppfSha256,block:row.block,miniBlock:row.miniBlock,shot:row.shot,passageIds:row.passageIds,sha256:row.sha256,label:row.label,mime:row.mime,bytes:row.bytes,width:rec.width,height:rec.height,decode:rec.decoder,fullDecodeVerified:true,kind:'studio-working-copy-image',nativePpfRegistered:false,humanApproved:false,locked:false,at:now,...(row.libraryFileId?{libraryFileId:row.libraryFileId}:{originalPicker:'native-file'})};
  const shot={origin:'studio-working-copy',workingCopyId:record.id,shot:(row.block-1)*100+(row.miniBlock-1)*25+row.shot,address:{block:row.block,miniBlock:row.miniBlock,shot:row.shot},label:row.label,sha256:row.sha256,mime:row.mime,width:rec.width,height:rec.height,bytes:row.bytes,passageIds:row.passageIds,script:row.passageIds.map(id=>passages.find(x=>x.id===id).text).join('\n'),mediaVerified:true,ppfSaved:false,ppfLocked:false,nativePpfSaveVerified:false,nativePpfLockVerified:false,humanApproved:'Not approved',humanApprovalVerified:false,verification:'Batch-staged full decode and independently reopened SHA; exact storage version checked at commit'};
  (next.firstImageDrafts??=[]).push(record);next.shots.push(shot);added.push(record.id);
 }
 next.revision=state.revision+1;
 next.lastImageBatch={batchId,revision:next.revision,registered:manifest.rows.length,newPictures:added.length,existingPictures:manifest.rows.length-added.length,stagedOriginalsReadbackVerified:staged.length,storageVersionsChecked:true,nativePpfModified:false,newlyLockedShots:0,timelineModified:false};
 next.audit=[...(state.audit??[]),{operation:'register-image-batch',at:now,...next.lastImageBatch}];
 return next;
}

// Server-only deterministic precomposition; no registry or approval write.
export async function prepareExactBatchRegistration(request,env,args,io,at,ids){
 if(env.PLOTPICKLE_SEPARATE_BATCH!==true)throw Error('Private exact batch composition required');
 const {state,etag}=await io.readState(request,env);requireBatchSource(state,args);
 const manifest=await loadConfirmedBatch(request,env,args,io);
 if(manifest.rows.length<1||manifest.rows.length>20||manifest.rows.some(r=>r.existingId||r.mime!=='image/png'))throw Error('Exact new PNG batch required');
 if(await io.hashBytes(new TextEncoder().encode(state.sourceDocument))!==args.ppfSha256)throw Error('Exact source bytes changed');
 const staged=[];
 // Read bounded receipt groups. The separate job re-verifies every SHA/byte before commit.
 for(let i=0;i<manifest.rows.length;i+=4)staged.push(...await Promise.all(manifest.rows.slice(i,i+4).map((_,j)=>batchStorageReceipt(request,env,args,io,manifest,i+j))));
 if(staged.some(x=>!x))throw Error('Exact approved batch incomplete');
 const next=composeExactBatchRegistration(state,args,manifest,staged,at,ids);
 return {base:state,stateEtag:etag,next,manifest,staged};
}
