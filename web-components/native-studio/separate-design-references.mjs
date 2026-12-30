/** Original, account/source-scoped separate-workspace artwork. Never a PPF asset or lock. */
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...k].sort().join(',');
const bounded=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n&&!/[\x00-\x1f\x7f]/.test(x);
const maxBytes=4194304;
export const lookbookReferenceTargets=['Palette','Fabric & pattern','Lighting','Film texture','Atmosphere','Architecture','Camera & framing','Other visual notes'];
const outfit=['Complete look','Top','Bottom','Jacket','Shoes','Belt','Jewelry','Accessories'];
const imageMimes=['image/png','image/jpeg','image/webp'];
const pinFields=['projectId','sourceRevision','ppfSha256','expectedWorkspaceRevision'];
const pinProps={projectId:{type:'string'},sourceRevision:{type:'integer',minimum:0},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},expectedWorkspaceRevision:{type:'integer',minimum:0}};
const referenceProps={section:{type:'string',enum:['Characters','Wardrobe','Lookbook','World']},target:{type:'string',minLength:1,maxLength:240}};
const tool=(name,title,extra,write=false)=>({name,title,description:write?'Explicitly attach exact existing image bytes to a saved stable separate-workspace design target for visual review. Does not approve, replace, generate, or modify original PPF or legacy project.':'Read account/private source-pinned exact design reference metadata or original bytes; never approves or edits.',inputSchema:{type:'object',properties:{...pinProps,...extra},required:[...pinFields,...Object.keys(extra)],additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}});
export const separateDesignTools=[
 tool('studio_list_separate_design_references','List separate story design references',{}),
 tool('studio_read_separate_design_reference','Reopen exact private design image',{...referenceProps,sha256:{type:'string',pattern:'^[a-f0-9]{64}$'}}),
 tool('studio_attach_separate_design_reference','Attach existing separate story design image',{...referenceProps,name:{type:'string',maxLength:240},mime:{type:'string',enum:imageMimes},sha256:{type:'string',pattern:'^[a-f0-9]{64}$'},base64:{type:'string',maxLength:5592412},confirmed:{type:'boolean',const:true}},true)
];
export const separateDesignNames=new Set(separateDesignTools.map(x=>x.name));
export const digestBytes=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function encode(b){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
function decode(s){if(typeof s!=='string'||s.length>5592412||!/^[A-Za-z0-9+/]*={0,2}$/.test(s)||s.length%4)throw Error('Exact original image bytes required; URL or malformed base64 refused');const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(encode(b)!==s||b.length<12||b.length>maxBytes)throw Error('Image outside permitted size or noncanonical encoding');return b;}
function image(b,mime){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),tag=(o,n)=>String.fromCharCode(...b.slice(o,o+n));let w,h;
 if(mime==='image/png'){
  if(b.length<45||v.getUint32(0)!==0x89504e47||v.getUint32(4)!==0x0d0a1a0a||v.getUint32(8)!==13||tag(12,4)!=='IHDR')throw Error('Invalid PNG image');
  w=v.getUint32(16);h=v.getUint32(20);let o=8,hasData=false,ended=false;
  while(o+12<=b.length){const n=v.getUint32(o),t=tag(o+4,4);if(n>b.length-o-12)throw Error('Truncated PNG');o+=n+12;if(t==='IDAT')hasData=true;if(t==='IEND'){if(n!==0)throw Error('Invalid PNG end');ended=true;break;}}
  if(!hasData||!ended||o!==b.length)throw Error('Incomplete PNG');
 }else if(mime==='image/jpeg'){
  if(b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)throw Error('Invalid JPEG image');
  let o=2,scan=false;while(o+3<b.length){if(b[o++]!==255)throw Error('Invalid JPEG marker');while(b[o]===255)o++;const m=b[o++];if(m===218){scan=true;break;}const n=v.getUint16(o);if(n<2||o+n>b.length)throw Error('Truncated JPEG');if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)){if(n<8)throw Error('Invalid JPEG frame');h=v.getUint16(o+3);w=v.getUint16(o+5);}o+=n;}
  if(!scan)throw Error('Missing JPEG scan');
 }else if(mime==='image/webp'){
  if(b.length<30||tag(0,4)!=='RIFF'||tag(8,4)!=='WEBP'||v.getUint32(4,true)+8!==b.length)throw Error('Invalid WebP image');
  let o=12,frame=false;while(o+8<=b.length){const t=tag(o,4),n=v.getUint32(o+4,true),p=o+8;if(p+n>b.length)throw Error('Truncated WebP');if(t==='ANIM'||t==='ANMF')throw Error('Animated WebP not supported');
   if(t==='VP8X'&&n===10){if(b[p]&2)throw Error('Animated WebP not supported');w=1+b[p+4]+(b[p+5]<<8)+(b[p+6]<<16);h=1+b[p+7]+(b[p+8]<<8)+(b[p+9]<<16);}
   if(t==='VP8 '&&n>=10&&b[p+3]===157&&b[p+4]===1&&b[p+5]===42){w??=v.getUint16(p+6,true)&16383;h??=v.getUint16(p+8,true)&16383;frame=true;}
   if(t==='VP8L'&&n>=5&&b[p]===47){const bits=v.getUint32(p+1,true);w??=1+(bits&16383);h??=1+((bits>>14)&16383);frame=true;}
   o=p+n+(n%2);
  }if(!frame||o!==b.length)throw Error('Incomplete WebP');
 }else throw Error('Unsupported original image format');
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192||w*h>40000000)throw Error('Invalid or oversized image dimensions');
 return {width:w,height:h};
}
function validateName(name,mime){return bounded(name,240)&&!/[\\/:]/.test(name)&&!/^\./.test(name)&&({ 'image/png':/\.png$/i,'image/jpeg':/\.jpe?g$/i,'image/webp':/\.webp$/i}[mime]?.test(name));}
export function allowedReferenceTarget(section,target,record,source){
 const chars=record.creative.sections.Characters.content?.profiles??[];
 if(!bounded(target,240))return false;
 if(section==='Characters')return chars.some(c=>c.id===target);
 if(section==='Wardrobe')return chars.some(c=>outfit.some(k=>c.id+':'+k===target));
 if(section==='Lookbook')return lookbookReferenceTargets.includes(target);
 if(section==='World'){const headings=source.sourceEvidence.screenplay.passages.filter(p=>p.type==='scene-heading');return headings.some(p=>p.id===target&&headings.find(q=>q.text.trim()===p.text.trim())===p);}
 return false;
}
const rowKeys=['section','target','name','mime','sha256','bytes','width','height'];
function validateMeta(row){return exact(row,rowKeys)&&['Characters','Wardrobe','Lookbook','World'].includes(row.section)&&bounded(row.target,240)&&validateName(row.name,row.mime)&&hex(row.sha256)&&Number.isInteger(row.bytes)&&row.bytes>=12&&row.bytes<=maxBytes&&Number.isInteger(row.width)&&Number.isInteger(row.height)&&row.width>0&&row.height>0&&row.width<=8192&&row.height<=8192&&row.width*row.height<=40000000;}
export function validateDesignReferenceIndex(rows){if(!Array.isArray(rows)||rows.length>150||rows.some(r=>!validateMeta(r))||new Set(rows.map(r=>JSON.stringify([r.section,r.target,r.sha256]))).size!==rows.length)throw Error('Invalid separate design reference index');}
const mediaPath=(uid,p,sha)=>'studio-isolated-design/v1/'+encodeURIComponent(uid)+'/'+encodeURIComponent(p.projectId)+'/'+p.ppfSha256+'/'+sha+'.json';
async function reopenImage(bucket,uid,p,row){
 const stored=await bucket.get(mediaPath(uid,p,row.sha256)),r=stored&&await stored.json();
 if(!exact(r,['projectId','sourceRevision','ppfSha256','mime','sha256','base64'])||r.projectId!==p.projectId||r.sourceRevision!==p.sourceRevision||r.ppfSha256!==p.ppfSha256||r.mime!==row.mime||r.sha256!==row.sha256)throw Error('Exact private image original unavailable');
 const bytes=decode(r.base64),d=image(bytes,row.mime);
 if(bytes.length!==row.bytes||d.width!==row.width||d.height!==row.height||await digestBytes(bytes)!==row.sha256)throw Error('Exact image hash or dimensions changed');
 return r.base64;
}
export async function handleSeparateDesign({name,args,uid,bucket,opened,reopen,saveRecord}){
 const tool=separateDesignTools.find(t=>t.name===name),p={projectId:opened.r.projectId,sourceRevision:opened.r.sourceRevision,ppfSha256:opened.r.ppfSha256};
 if(!tool||!exact(args,tool.inputSchema.required)||!Number.isSafeInteger(args.expectedWorkspaceRevision)||args.expectedWorkspaceRevision!==opened.r.creative.revision)throw Error('Exact current separate design source and workspace revision required');
 const rows=opened.r.designReferences??[];validateDesignReferenceIndex(rows);
 const active=r=>allowedReferenceTarget(r.section,r.target,opened.r,opened.d.p);
 const assertCurrent=async()=>{const check=await reopen();if(!check||check.discarded||check.etag!==opened.etag)throw Error('Separate workspace changed; reopen before reading');};
 const boundary={source:{...p,expectedWorkspaceRevision:opened.r.creative.revision},legacyProjectModified:false,legacyFenceModified:false,nativePpfModified:false,creatorApprovalAdded:false,storyboardApprovalsAdded:0,providerJobSubmitted:false};
 if(name===separateDesignTools[0].name){await assertCurrent();return {...boundary,references:rows.filter(active),hiddenStaleBindings:rows.filter(r=>!active(r)).length,originalBytesVerified:false};}
 if(!allowedReferenceTarget(args.section,args.target,opened.r,opened.d.p)||!hex(args.sha256))throw Error('Exact saved design target and image fingerprint required');
 const prior=rows.find(r=>r.section===args.section&&r.target===args.target&&r.sha256===args.sha256);
 if(name===separateDesignTools[1].name){
  if(!prior)throw Error('Exact bound image not found');const base64=await reopenImage(bucket,uid,p,prior);await assertCurrent();
  return {...boundary,reference:{...prior,base64},originalBytesVerified:true};
 }
 if(args.confirmed!==true||!validateName(args.name,args.mime))throw Error('Explicit existing image attachment and valid original filename required');
 const bytes=decode(args.base64),dim=image(bytes,args.mime);if(await digestBytes(bytes)!==args.sha256)throw Error('Exact original image hash mismatch');
 const row={section:args.section,target:args.target,name:args.name,mime:args.mime,sha256:args.sha256,bytes:bytes.length,...dim};
 if(prior){if(JSON.stringify(prior)!==JSON.stringify(row))throw Error('Different existing binding preserved');await reopenImage(bucket,uid,p,prior);await assertCurrent();return {...boundary,reference:prior,originalBytesVerified:true,readbackVerified:true,replayed:true};}
 if(rows.length>=150||rows.filter(r=>r.section===row.section&&r.target===row.target).length>=12)throw Error('Design reference capacity reached');
 await assertCurrent();
 const path=mediaPath(uid,p,row.sha256),value=JSON.stringify({...p,mime:row.mime,sha256:row.sha256,base64:args.base64});
 const existing=await bucket.get(path);if(!existing)await bucket.put(path,value,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
 await reopenImage(bucket,uid,p,row);
 const next={...opened.r,creative:{...opened.r.creative,revision:opened.r.creative.revision+1},designReferences:[...rows,row]};
 const verified=await saveRecord(next,opened.etag);
 if(!verified||JSON.stringify(verified.r)!==JSON.stringify(next))throw Error('Design attachment readback changed; refresh instead of retrying');
 await reopenImage(bucket,uid,p,row);
 return {...boundary,source:{...p,expectedWorkspaceRevision:next.creative.revision},reference:row,originalBytesVerified:true,readbackVerified:true,replayed:false};
}
