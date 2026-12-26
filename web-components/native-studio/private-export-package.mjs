const keys=['projectId','ppfSha256','sourceRevision','expectedRevision'];
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...k].sort().join(',');
const enc=new TextEncoder();
const MAX_BYTES=12*1024*1024;
const b64=b=>{let out='';for(let i=0;i<b.length;i+=8192)out+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(out);};
const read64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const properties={projectId:{type:'string',minLength:1,maxLength:200},ppfSha256:{type:'string',pattern:'^[0-9a-f]{64}$'},sourceRevision:{type:'integer',minimum:0},expectedRevision:{type:'integer',minimum:0},includeDraftReel:{type:'boolean'}};
export const exportTool={name:'studio_native_export_package',title:'Prepare a private source-pinned ZIP',description:'Read exact currently selected story screenplay evidence and verified existing reel bytes, with explicit draft inclusion. No generation, save, native source changes, remote sharing or public link. Reports missing/unapproved deliverables honestly.',inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};
function pin(args){
 if(!exact(args,[...keys,'includeDraftReel'])||typeof args.projectId!=='string'||!args.projectId||args.projectId.length>200||!hex(args.ppfSha256)||!Number.isSafeInteger(args.sourceRevision)||args.sourceRevision<0||!Number.isSafeInteger(args.expectedRevision)||args.expectedRevision<0||typeof args.includeDraftReel!=='boolean')throw Error('Exact current source and explicit draft-reel choice required');
 return Object.fromEntries(keys.map(k=>[k,args[k]]));
}
function assertPin(state,p){
 if(state?.revision!==p.expectedRevision||state.project?.id!==p.projectId||state.project?.sourceRevision!==p.sourceRevision||state.project?.ppfSha256!==p.ppfSha256)throw Error('Export source changed; reopen selected story');
}
const item=(kind,label,status,reason,rest={})=>({kind,label,status,reason,...rest});
function bytesFromDataUrl(dataUrl,mime,length){
 const prefix='data:'+mime+';base64,';
 if(typeof dataUrl!=='string'||!dataUrl.startsWith(prefix)||dataUrl.length>Math.ceil(length/3)*4+prefix.length||!/^[A-Za-z0-9+/]+={0,2}$/.test(dataUrl.slice(prefix.length)))throw Error('Verified original data URL unavailable');
 const bytes=read64(dataUrl.slice(prefix.length));if(bytes.length!==length)throw Error('Original file length changed');return bytes;
}
export async function handleExportTool({args,uid,callOriginal}){
 if(!uid||typeof callOriginal!=='function')throw Error('Private sign-in required');
 const p=pin(args),state=await callOriginal('studio_get_state',{});assertPin(state,p);
 const text=state.sourceDocument;
 if(typeof text!=='string'||enc.encode(text).length>4*1024*1024||await sha(enc.encode(text))!==p.ppfSha256)throw Error('Exact immutable PPF bytes required');
 const raw=JSON.parse(text.replace(/^\uFEFF/,''));
 if(raw.id!==p.projectId||raw.revision!==p.sourceRevision||raw.title!==state.project.title)throw Error('Original source identity changed');
 if(!Number.isSafeInteger(state.timeline?.revision)||state.timeline.revision<0)throw Error('Exact saved timeline revision required');
 const source={...p,title:raw.title,timelineRevision:state.timeline.revision};
 const items=[],files=[];let size=0;
 async function include(kind,label,reason,filename,mime,bytes,hash,approval){
  if(size+bytes.length>MAX_BYTES){items.push(item(kind,label,'excluded','Verified original exceeds the bounded private download package size. Use its existing original download.'));return;}
  if(!hex(hash)||await sha(bytes)!==hash)throw Error('Package source bytes changed: '+label);
  const f={name:filename,mime,bytes:bytes.length,sha256:hash};
  files.push({...f,base64:b64(bytes)});size+=bytes.length;
  items.push(item(kind,label,'included',reason,{filename,mime,bytes:bytes.length,sha256:hash,approval}));
 }
 // A reference gallery lock does not authorize use as public key art. Neither a filename nor an
 // extension in the PPF proves an approved pitch or poster original is present.
 items.push(item('pitch-deck','Pitch deck','missing','No verified pitch deck original is exposed by the current Studio source. A pitch outline is not a deck file.'));
 const explicitArt=(raw.assetRegistry?.assets??[]).some(a=>['poster','key-art'].includes(a?.type)||['poster','key-art'].includes(a?.kind));
 items.push(item('poster-key-art','Poster / key art',explicitArt?'not-approved':'missing',explicitArt?'Source references exist, but no independently verified marketing-approved poster original is available through this Studio path. A visual-reference lock is not marketing approval.':'No independently verified poster/key art original and marketing approval are exposed by the current Studio source.'));
 const saved=state.timeline?.render;
 if(!saved||state.timeline.renderStatus!=='current')items.push(item('pitch-reel','Pitch reel',saved?'excluded':'missing',saved?'The saved reel is stale for this timeline. Reopen or render the current timeline separately.':'No current independently verified reel is attached.'));
 else if(saved.approval!=='editorial-draft-only')items.push(item('pitch-reel','Pitch reel','not-approved','The existing attachment does not expose the supported editorial-draft approval status; no final marketing approval can be inferred.'));
 else if(!args.includeDraftReel)items.push(item('pitch-reel','Pitch reel','not-approved','Current editorial draft is not approved as final. Explicitly opt in to include this draft in a private package.'));
 else{
  if(saved.timelineRevision!==state.timeline.revision||saved.sourcePpfSha256!==p.ppfSha256||!hex(saved.sha256)||!hex(saved.fingerprint)||!Number.isSafeInteger(saved.bytes)||saved.bytes<1)throw Error('Saved draft source or timing evidence changed');
  if(saved.bytes>MAX_BYTES)items.push(item('pitch-reel','Pitch reel','excluded','Verified attachment exceeds the bounded private package size. Use its existing original download.'));
  else {
   const reel=await callOriginal('studio_get_render',{});
   if(reel.sha256!==saved.sha256||reel.bytes!==saved.bytes||reel.fingerprint!==saved.fingerprint||reel.timelineRevision!==state.timeline.revision||reel.sourcePpfSha256!==p.ppfSha256||reel.approval!=='editorial-draft-only'||reel.frames!==state.timeline.totalFrames||reel.fps!==24||reel.decodeEvidence?.fullDecode!==true||reel.decodeEvidence?.mediaSha256!==saved.sha256||reel.decodeEvidence?.fingerprint!==saved.fingerprint)throw Error('Current draft verification changed');
   const bytes=bytesFromDataUrl(reel.dataUrl,'video/mp4',reel.bytes);
   if(String.fromCharCode(...bytes.subarray(4,8))!=='ftyp')throw Error('Original MP4 container changed');
   await include('pitch-reel','Pitch reel','Exact current source-pinned editorial-draft attachment, independently reopened. Not final-approved or publicly shareable by this action.','pitch-reel-editorial-draft.mp4','video/mp4',bytes,reel.sha256,'editorial-draft-only');
  }
 }
 items.push(item('screenplay-original','Original screenplay file','missing','The verified PPF stores screenplay source passages, not a separately accessible original screenplay document (PDF/FDX/Fountain). No original document is fabricated.'));
 const passages=raw.sourceEvidence?.screenplay?.passages;
 if(Array.isArray(passages)&&passages.length){
  const seen=new Set(),original=[];
  for(const s of passages){
   if(!s||typeof s.id!=='string'||!s.id||seen.has(s.id)||typeof s.text!=='string')throw Error('Screenplay source passage evidence is malformed');
   seen.add(s.id);
   const x={id:s.id,text:s.text};for(const k of ['type','page','blockNumber','miniBlockNumber'])if(typeof s[k]==='string'||Number.isSafeInteger(s[k]))x[k]=s[k];
   original.push(x);
  }
  const data={schema:'plotpickle.screenplay-source-passages.v1',source,coverage:'exact stored source passages; original screenplay file and completeness not established',passages:original};
  const bytes=enc.encode(JSON.stringify(data,null,2)+'\n');
  await include('screenplay-source','Screenplay source evidence','Exact stored passages extracted without rewriting from the verified PPF. This is not the original screenplay file or a claim of completeness.','screenplay-source-passages.json','application/json',bytes,await sha(bytes),'source-evidence-only');
 }else items.push(item('screenplay-source','Screenplay source evidence','missing','No stored screenplay passages are available.'));
 const fresh=await callOriginal('studio_get_state',{});assertPin(fresh,p);
 if(fresh.sourceDocument!==text||JSON.stringify(fresh.timeline)!==JSON.stringify(state.timeline))throw Error('Export source or timeline changed during readback');
 const manifest={schema:'plotpickle.private-export.v1',source,items,files:files.map(({base64,...f})=>f),sharing:{mode:'local-private-download-only',publicShareApproved:false,remoteLink:false,passwordSupported:false,expirySupported:false,revocationSupported:false}};
 return {manifest,files,nativePpfModified:false,privateDownloadOnly:true,download:{format:'zip',mime:'application/zip',delivery:'local-bytes-only',hostSupportRequired:true,remoteSharing:false}};
}
