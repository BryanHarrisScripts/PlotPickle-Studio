// #330 private audition originals. Byte and creator-receipt linkage, not provider authentication.
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...k].sort().join(',');
const str=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n&&!/[\x00-\x1f\x7f]/.test(x);
const max=4194304;
const pin={projectId:{type:'string'},sourceRevision:{type:'integer'},ppfSha256:{type:'string'},expectedWorkspaceRevision:{type:'integer'},characterId:{type:'string'}};
const make=(name,title,extra={},write=false)=>({name,title,description:write?'Creator-confirmed existing WAV and private Sound receipt attachment only; no voice generation, assignment authentication or original PPF write.':'Private exact character audition read; no provider call or voice assignment claim.',inputSchema:{type:'object',properties:{...pin,...extra},required:[...Object.keys(pin),...Object.keys(extra)],additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}});
const readTool=make('studio_read_separate_voice_audition','Reopen character audition');readTool.inputSchema.properties.purpose={type:'string',enum:['casting','approved']};
const attachTool=make('studio_attach_separate_voice_audition','Attach original audition for review',{name:{type:'string'},sha256:{type:'string'},base64:{type:'string',maxLength:5592412},receiptText:{type:'string',maxLength:65536},confirmed:{type:'boolean',const:true}},true);attachTool.inputSchema.properties.recast={type:'boolean',const:true};
const approveTool=make('studio_approve_separate_voice_audition','Approve exact reviewed audition',{sha256:{type:'string'},confirmed:{type:'boolean',const:true}},true);
approveTool.description='Explicit creator approval of the exact attached audition identity for playback; does not authenticate provider, confirm dialogue fidelity or change the original PPF.';
export const separateVoiceTools=[readTool,attachTool,approveTool];
export const separateVoiceNames=new Set(separateVoiceTools.map(x=>x.name));
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const hashText=t=>hash(new TextEncoder().encode(t));
function decode(s){if(typeof s!=='string'||s.length>5592412||s.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Exact WAV bytes required');const raw=atob(s),b=Uint8Array.from(raw,c=>c.charCodeAt(0));if(btoa(raw)!==s||b.length<44||b.length>max)throw Error('WAV size or encoding invalid');return b;}
function wav(b){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),tag=(o,n)=>String.fromCharCode(...b.slice(o,o+n));
 if(tag(0,4)!=='RIFF'||tag(8,4)!=='WAVE'||v.getUint32(4,true)+8!==b.length)throw Error('Original RIFF WAV required');
 let fmt=null,data=0,offset=12;
 while(offset+8<=b.length){const t=tag(offset,4),n=v.getUint32(offset+4,true),p=offset+8;if(n>b.length-p)throw Error('Truncated WAV');
  if(t==='fmt '){if(fmt||n<16)throw Error('Invalid WAV format');let format=v.getUint16(p,true);if(format===65534&&n>=40)format=v.getUint16(p+24,true);fmt={format,channels:v.getUint16(p+2,true),rate:v.getUint32(p+4,true),byteRate:v.getUint32(p+8,true),align:v.getUint16(p+12,true),bits:v.getUint16(p+14,true)};}
  if(t==='data'){if(data)throw Error('Ambiguous WAV data');data=n;}offset=p+n+(n%2);
 }
 if(offset!==b.length||!fmt||![1,3].includes(fmt.format)||fmt.channels<1||fmt.channels>2||fmt.rate<8000||fmt.rate>96000||![8,16,24,32].includes(fmt.bits)||fmt.align!==fmt.channels*fmt.bits/8||fmt.byteRate!==fmt.rate*fmt.align||!data||data%fmt.align||data/fmt.byteRate>180)throw Error('Unsupported or invalid audition WAV');
 return {seconds:data/fmt.byteRate};
}
function receipt(text,record,role,name,sha){
 if(typeof text!=='string'||!text.trim()||new TextEncoder().encode(text).length>65536)throw Error('Matching private Sound receipt required');
 let r;try{r=JSON.parse(text);}catch{throw Error('Receipt must be JSON');}
 const match=(x,id,label)=>typeof x==='string'?(x===id||x===label):x?.id!==undefined?x.id===id:x?.name===label||x?.title===label;
 const sources=Array.isArray(r?.sources)?r.sources:r?.sources&&typeof r.sources==='object'?[r.sources]:null;
 if(!match(r?.project,record.projectId,record.title))throw Error('Receipt project does not match selected story');
 if(!match(r.character,role.id,role.name))throw Error('Receipt character does not match selected role');
 if(typeof r.provider!=='string'||!/(?:openai|chatgpt)/i.test(r.provider)||!/sound/i.test(r.provider)||!str(r.voice_id,512))throw Error('Receipt lacks native Sound provider or voice claim');
 if(!sources?.length||!sources.every(v=>v&&typeof v==='object'&&!Array.isArray(v)&&str(v.task_id,512)))throw Error('Receipt source task_id missing or invalid');
 if(!r.sha256||r.sha256[name]!==sha)throw Error('Receipt WAV SHA-256 does not match original');

 return r;
}
const keys=['characterId','characterName','characterRevision','name','sha256','receiptSha256','bytes','seconds'];
// 3.1.29 attachment explicitly required the creator to review and select the take.
// Preserve that historical selection without claiming provider or fidelity validation.
const approved=r=>r.status===undefined||r.status==='approved';
const validSelection=r=>exact(r,keys)||(exact(r,[...keys,'status','approvedAt'])&&((r.status==='review'&&r.approvedAt===null)||(r.status==='approved'&&typeof r.approvedAt==='string'&&Number.isFinite(Date.parse(r.approvedAt)))));
export function validateVoiceAuditionIndex(rows){if(!Array.isArray(rows)||rows.length>150||new Set(rows.map(r=>r.characterId+':'+r.sha256)).size!==rows.length||rows.some(r=>!validSelection(r)||!str(r.characterId,80)||!str(r.characterName,200)||!Number.isSafeInteger(r.characterRevision)||!str(r.name,240)||!hex(r.sha256)||!hex(r.receiptSha256)||!Number.isInteger(r.bytes)||r.bytes<44||r.bytes>max||!Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>180))throw Error('Invalid private audition index');}
const path=(uid,r,row)=>'studio-isolated-voice/v1/'+encodeURIComponent(uid)+'/'+encodeURIComponent(r.projectId)+'/'+r.ppfSha256+'/'+encodeURIComponent(row.characterId)+'/'+row.sha256+'.json';
async function read(bucket,uid,r,row,role){
 const o=await bucket.get(path(uid,r,row)),x=o&&await o.json();
 if(!exact(x,['projectId','sourceRevision','ppfSha256','characterId','base64','receiptText'])||x.projectId!==r.projectId||x.sourceRevision!==r.sourceRevision||x.ppfSha256!==r.ppfSha256||x.characterId!==role.id)throw Error('Private audition original unavailable');
 const b=decode(x.base64),w=wav(b);if(b.length!==row.bytes||w.seconds!==row.seconds||await hash(b)!==row.sha256||await hashText(x.receiptText)!==row.receiptSha256)throw Error('Audition fingerprint changed');receipt(x.receiptText,r,{...role,name:row.characterName},row.name,row.sha256);return x;
}
export async function handleSeparateVoice({name,args,uid,bucket,opened,reopen,saveRecord}){
 const tool=separateVoiceTools.find(t=>t.name===name),r=opened.r,p={projectId:r.projectId,sourceRevision:r.sourceRevision,ppfSha256:r.ppfSha256};
 const optional=name===readTool.name&&args?.purpose!==undefined?['purpose']:name===attachTool.name&&args?.recast!==undefined?['recast']:[];
 if(!tool||!exact(args,[...tool.inputSchema.required,...optional])||args.expectedWorkspaceRevision!==r.creative.revision||args.purpose!==undefined&&!['casting','approved'].includes(args.purpose)||args.recast!==undefined&&args.recast!==true)throw Error('Exact current voice workspace required');
 const cs=r.creative.sections.Characters,roles=cs.content?.profiles??[],role=roles.find(x=>x.id===args.characterId);if(!role)throw Error('Exact saved character required');
 const rows=r.voiceAuditions??[];validateVoiceAuditionIndex(rows);const history=rows.filter(x=>x.characterId===role.id),prior=history.at(-1),active=history.filter(approved).at(-1),candidate=prior&&!approved(prior)?prior:null;
 const cast=roles.map(c=>{const takes=rows.filter(x=>x.characterId===c.id),last=takes.at(-1),hasApproved=takes.some(approved);return {characterId:c.id,status:last&&!approved(last)?'review':hasApproved?'approved':'uncast',hasApproved};});
 const check=async()=>{const x=await reopen();if(!x||x.discarded||x.etag!==opened.etag)throw Error('Workspace changed; reopen audition');};
 const boundary={source:{...p,expectedWorkspaceRevision:r.creative.revision},characterId:role.id,providerIdentityVerified:false,assignmentVerified:false,legacyProjectModified:false,legacyFenceModified:false,nativePpfModified:false,providerJobSubmitted:false};
 if(name===readTool.name){const take=args.purpose==='approved'?active:prior;if(!take){await check();return {...boundary,cast,audition:null,hasApproved:!!active,hasReview:!!candidate};}const original=await read(bucket,uid,r,take,role);await check();return {...boundary,cast,audition:{...take,base64:original.base64,receiptText:original.receiptText},creatorSelected:approved(take),hasApproved:!!active,hasReview:!!candidate,characterRevised:take.characterRevision!==cs.revision,previousTakes:history.length-1,originalBytesVerified:true};}
 if(name===approveTool.name){if(args.confirmed!==true||!hex(args.sha256))throw Error('Explicit exact audition approval required');
  if(!candidate){if(active?.sha256===args.sha256){await read(bucket,uid,r,active,role);await check();return {...boundary,creatorSelected:true,originalBytesVerified:true,readbackVerified:true,replayed:true};}throw Error('No exact review candidate available');}
  if(candidate.sha256!==args.sha256)throw Error('Review candidate changed; reopen');
  await read(bucket,uid,r,candidate,role);await check();const chosen={...candidate,status:'approved',approvedAt:new Date().toISOString()},next={...r,creative:{...r.creative,revision:r.creative.revision+1},voiceAuditions:rows.map(x=>x===candidate?chosen:x)};
  const fresh=await saveRecord(next,opened.etag);if(!fresh||JSON.stringify(fresh.r)!==JSON.stringify(next))throw Error('Approval readback changed; reopen');await read(bucket,uid,r,chosen,role);
  return {...boundary,source:{...p,expectedWorkspaceRevision:next.creative.revision},audition:chosen,creatorSelected:true,originalBytesVerified:true,readbackVerified:true};
 }
 if(args.confirmed!==true||!str(args.name,240)||!/[.]wav$/i.test(args.name)||/[\\/:]/.test(args.name)||!hex(args.sha256))throw Error('Confirm original WAV attachment explicitly');
 const b=decode(args.base64),w=wav(b);if(await hash(b)!==args.sha256)throw Error('WAV SHA-256 differs');receipt(args.receiptText,r,role,args.name,args.sha256);
 const row={characterId:role.id,characterName:role.name,characterRevision:cs.revision,name:args.name,sha256:args.sha256,receiptSha256:await hashText(args.receiptText),bytes:b.length,seconds:w.seconds,status:'review',approvedAt:null};
 if(prior){const original=await read(bucket,uid,r,prior,role);
  if(prior.sha256===row.sha256){if(prior.receiptSha256!==row.receiptSha256)throw Error('Existing character audition preserved; receipt changed');await check();return {...boundary,audition:prior,originalBytesVerified:true,readbackVerified:true,replayed:true};}
  if(history.some(x=>x.sha256===row.sha256)||JSON.parse(original.receiptText).voice_id!==JSON.parse(args.receiptText).voice_id&&args.recast!==true)throw Error('Existing character audition preserved; confirm recast explicitly or select a new same-voice take');}
 if(rows.length>=150||history.length>=12)throw Error('Private audition capacity reached; originals preserved');
 await check();const k=path(uid,r,row),value=JSON.stringify({...p,characterId:role.id,base64:args.base64,receiptText:args.receiptText});if(!await bucket.get(k))await bucket.put(k,value,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
 await read(bucket,uid,r,row,role);const next={...r,creative:{...r.creative,revision:r.creative.revision+1},voiceAuditions:[...rows,row]};
 const fresh=await saveRecord(next,opened.etag);if(!fresh||JSON.stringify(fresh.r)!==JSON.stringify(next))throw Error('Audition association readback changed; reopen');await read(bucket,uid,r,row,role);
 return {...boundary,source:{...p,expectedWorkspaceRevision:next.creative.revision},audition:row,originalBytesVerified:true,readbackVerified:true};
}
