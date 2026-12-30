// New-story source intake and independent creative workspace. One conditional
// account/project-scoped record; historical Studio storage is never mutated.
import {readDraftPpf} from './screenplay-source.mjs';
import {canSaveSourceOnly} from './source-only-import.mjs';
import {projectNativeWorkspace} from './native-engine-projection.mjs';
import {creativeSections,emptyCreativeWorkspace,validateCreativeWorkspace,applyCreativeOperation} from './isolated-workspace-record.mjs';
import {separateDesignTools,separateDesignNames,validateDesignReferenceIndex,handleSeparateDesign} from './separate-design-references.mjs';
import {separateVoiceTools,separateVoiceNames,validateVoiceAuditionIndex,handleSeparateVoice} from './separate-voice-auditions.mjs';

const schema='plotpickle.isolated-story-workspace.v2',tomb='plotpickle.isolated-story-discard.v1';
const encoder=new TextEncoder();
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const identity=x=>typeof x==='string'&&x===x.trim()&&x.length>0&&x.length<=200&&!/[\u0000-\u001f\u007f]/.test(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(x,fields)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...fields].sort().join(',');
const accountPrefix=uid=>'studio-isolated-intake/v1/'+encodeURIComponent(uid)+'/';
const key=async(uid,id)=>accountPrefix(uid)+await hash(id)+'.json';
const pinFields=['projectId','sourceRevision','ppfSha256'];
const pinProps={projectId:{type:'string',minLength:1,maxLength:200},sourceRevision:{type:'integer',minimum:0},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'}};
const validPin=a=>identity(a?.projectId)&&int(a?.sourceRevision)&&hex(a?.ppfSha256);
const confirmation={type:'boolean',const:true};
const version={type:'integer',minimum:0};
const tool=(name,title,description,props,write,destructive=false)=>({name,title,description,inputSchema:{type:'object',properties:props,required:Object.keys(props),additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:destructive,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}});
const opFields=['section','operation','operationId','expectedWorkspaceRevision','expectedSectionRevision','contentJson','contentSha256','reason','confirmed'];
export const isolatedIntakeTools=[
 tool('studio_save_separate_story_intake','Save separate new story','Save an exact creator-confirmed source-only PPF as an independently editable new-story workspace. Old Studio project, registry and protection stay unchanged.',{...pinProps,sourceText:{type:'string',maxLength:2000000},confirmed:confirmation},true),
 tool('studio_list_separate_story_intakes','List separate stories','Read only this account’s independently scoped new stories, without switching the legacy active project.',{},false),
 tool('studio_read_separate_story_intake','Open separate story','Reopen exact independently saved new story source, source map and creative workspace. No write or legacy switch.',pinProps,false),
 tool('studio_edit_separate_story_section','Save or review separate story section','Stage a creative proposal, explicitly approve exact current content, or mark needs-work, for a separate new story only. Scope by source, workspace revision, section revision and operation ID. Never changes the original PPF, legacy story, asset lock or timeline. contentJson is required for stage; approval/needs-work require contentSha256 and null contentJson. Requires creator permission; opening never approves.',{...pinProps,section:{type:'string',enum:creativeSections},operation:{type:'string',enum:['stage','approve','needs-work']},operationId:{type:'string',pattern:'^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'},expectedWorkspaceRevision:version,expectedSectionRevision:version,contentJson:{type:['string','null'],maxLength:350000},contentSha256:{type:['string','null']},reason:{type:['string','null'],maxLength:1000},confirmed:confirmation},true),
 tool('studio_discard_separate_story_intake','Discard separate Studio copy','Explicitly remove the exact separate new-story Studio copy and its creative records, never the original Library PPF, legacy projects or global data. Cannot undo this through Studio; use only after direct creator confirmation.',{...pinProps,expectedWorkspaceRevision:version,confirmed:confirmation},true,true),
 ...separateDesignTools,...separateVoiceTools
];
function samePin(a,b){return a.projectId===b.projectId&&a.sourceRevision===b.sourceRevision&&a.ppfSha256===b.ppfSha256}
async function source(a){
 if(!validPin(a)||typeof a.sourceText!=='string'||!a.sourceText||a.sourceText.startsWith('\uFEFF')||encoder.encode(a.sourceText).length>2000000||await hash(a.sourceText)!==a.ppfSha256)throw Error('Exact original source bytes and fingerprint required');
 const p=JSON.parse(a.sourceText),d=readDraftPpf(p);
 if(d.projectId!==a.projectId||d.revision!==a.sourceRevision||!identity(d.title)||!canSaveSourceOnly(p))throw Error('Only an exact new source-only PPF without registered media may be saved separately');
 const state={project:{id:p.id,title:p.title,sourceRevision:p.revision,ppfSha256:a.ppfSha256,sourceOnly:true},sourceDocument:a.sourceText,revision:a.creative?.revision??0,shots:[],referenceAssets:[],assets:[],audioAssets:[],timeline:{fps:24,totalFrames:1,revision:0,renderStatus:'not-rendered',tracks:{video:[],dialogue:[],action:[],foley:[],ambience:[],music:[]}}};
 const workspace=await projectNativeWorkspace(state,a),ids=new Set(p.sourceEvidence.screenplay.passages.map(x=>x.id));
 return {p,workspace,title:d.title,passageCount:p.sourceEvidence.screenplay.passages.length,ids};
}
const summary=r=>({projectId:r.projectId,title:r.title,sourceRevision:r.sourceRevision,ppfSha256:r.ppfSha256,passageCount:r.passageCount,createdAt:r.createdAt,workspaceRevision:r.creative.revision,editableCreative:true,readOnly:false,entryType:'separate-story-intake'});
async function reopen(bucket,uid,id){
 const k=await key(uid,id),o=await bucket.get(k);if(!o)return null;
 if(!o.etag)throw Error('Separate story storage unavailable');
 const r=await o.json();
 if(r.schema===tomb){if(!exact(r,['schema','projectId','sourceRevision','ppfSha256','discardedAt'])||r.projectId!==id||!validPin(r))throw Error('Invalid discard record');return {discarded:true,r,etag:o.etag};}
 if(!exact(r,['schema','projectId','title','sourceRevision','ppfSha256','sourceText','passageCount','createdAt','creative',...(r.designReferences!==undefined?['designReferences']:[]),...(r.voiceAuditions!==undefined?['voiceAuditions']:[])])||r.schema!==schema||id!==r.projectId||!r.createdAt)throw Error('Separate story record cannot be safely reopened');
 const d=await source(r);
 if(r.title!==d.title||r.passageCount!==d.passageCount)throw Error('Separate story record does not match original source');
 await validateCreativeWorkspace(r.creative,d.ids);
 if(r.designReferences!==undefined)validateDesignReferenceIndex(r.designReferences);
 if(r.voiceAuditions!==undefined)validateVoiceAuditionIndex(r.voiceAuditions);
 return {r,d,etag:o.etag};
}
const boundary={readbackVerified:true,legacyProjectModified:false,legacyFenceModified:false,originalRegistryModified:false,nativePpfModified:false,activeProjectSwitched:false,providerJobSubmitted:false};
const result=(r,extra={})=>({story:summary(r),...boundary,...extra});
const currentResult=(x,extra={})=>result(x.r,{sourceText:x.r.sourceText,workspace:x.d.workspace,creative:x.r.creative,readOnly:false,...extra});
const limit=r=>{const serialized=JSON.stringify(r);if(encoder.encode(serialized).length>3800000)throw Error('Separate story record exceeds safe capacity. Export before adding more content.');return serialized;};
export async function handleIsolatedIntake({name,args,uid,bucket,callOriginal}){
 if(!identity(uid)||!bucket?.get||!bucket?.put||!bucket?.list)throw Error('Signed-in private intake storage required');
 if(separateDesignNames.has(name)||separateVoiceNames.has(name)){
  if(!validPin(args))throw Error('Exact separate story pin required');
  const get=()=>reopen(bucket,uid,args.projectId),opened=await get();
  if(!opened||opened.discarded||!samePin(opened.r,args))throw Error('Separate story not found at exact revision');
  const saveRecord=async(next,etag)=>{
   const stored=await bucket.put(await key(uid,next.projectId),limit(next),{onlyIf:{etagMatches:etag},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
   if(!stored)throw Error('Concurrent design attachment; reopen and review before retrying');
   return get();
  };
  return (separateVoiceNames.has(name)?handleSeparateVoice:handleSeparateDesign)({name,args,uid,bucket,opened,reopen:get,saveRecord});
 }
 if(name===isolatedIntakeTools[1].name){
  if(!exact(args,[]))throw Error('No caller-supplied account scope allowed');
  const stories=[];let cursor;
  do{
   const page=await bucket.list({prefix:accountPrefix(uid),limit:1000,...(cursor?{cursor}:{})});
   for(const o of page.objects){
    if(!o.key.startsWith(accountPrefix(uid))||!/^([a-f0-9]{64})\.json$/.test(o.key.slice(accountPrefix(uid).length)))throw Error('Invalid separate story scope');
    const raw=await bucket.get(o.key);if(!raw)throw Error('Separate story inventory changed; refresh');
    const r=await raw.json();
    if(!identity(r.projectId)||await key(uid,r.projectId)!==o.key)throw Error('Separate story key mismatch');
    const checked=await reopen(bucket,uid,r.projectId);if(!checked)throw Error('Separate story inventory changed; refresh');
    if(!checked.discarded)stories.push(summary(checked.r));
   }
   if(page.truncated&&!page.cursor)throw Error('Incomplete separate story inventory');
   cursor=page.truncated?page.cursor:null;
   if(stories.length>1000)throw Error('Separate story inventory limit exceeded');
  }while(cursor);
  return {stories:stories.sort((a,b)=>a.title.localeCompare(b.title)),readOnly:true,legacyProjectModified:false};
 }
 if(name===isolatedIntakeTools[2].name){
  if(!exact(args,pinFields)||!validPin(args))throw Error('Exact separate story pin required');
  const opened=await reopen(bucket,uid,args.projectId);
  if(!opened||opened.discarded||!samePin(opened.r,args))throw Error('Separate story not found at exact revision');
  return currentResult(opened);
 }
 if(name===isolatedIntakeTools[3].name){
  if(!exact(args,[...pinFields,...opFields])||!validPin(args))throw Error('Exact separate story edit scope required');
  const opened=await reopen(bucket,uid,args.projectId);
  if(!opened||opened.discarded||!samePin(opened.r,args))throw Error('Separate story not found at exact revision');
  const next=await applyCreativeOperation(opened.r.creative,args,opened.d.ids);
  if(next.replayed)return currentResult(opened,{replayed:true});
  const r={...opened.r,creative:next.workspace},serialized=limit(r);
  const saved=await bucket.put(await key(uid,r.projectId),serialized,{onlyIf:{etagMatches:opened.etag},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
  if(!saved)throw Error('Concurrent creative edit; reopen and review before retrying');
  const checked=await reopen(bucket,uid,r.projectId);
  if(!checked||checked.discarded||JSON.stringify(checked.r)!==serialized)throw Error('Creative save readback changed; reopen before retrying');
  return currentResult(checked,{replayed:false,receipt:{operationId:args.operationId,section:args.section,workspaceRevision:r.creative.revision,sectionRevision:r.creative.sections[args.section].revision,status:r.creative.sections[args.section].status,contentSha256:r.creative.sections[args.section].contentSha256,readbackVerified:true}});
 }
 if(name===isolatedIntakeTools[4].name){
  if(!exact(args,[...pinFields,'confirmed','expectedWorkspaceRevision'])||!validPin(args)||args.confirmed!==true||!int(args.expectedWorkspaceRevision))throw Error('Exact separately confirmed discard required');
  const opened=await reopen(bucket,uid,args.projectId);
  if(!opened||!samePin(opened.r,args))throw Error('Separate story not found at exact revision');
  if(opened.discarded)return {...boundary,alreadyDiscarded:true,separateCopyDiscarded:true};
  if(opened.r.creative.revision!==args.expectedWorkspaceRevision)throw Error('Separate story changed; review again before discarding');
  const record={schema:tomb,projectId:args.projectId,sourceRevision:args.sourceRevision,ppfSha256:args.ppfSha256,discardedAt:new Date().toISOString()};
  const stored=await bucket.put(await key(uid,record.projectId),JSON.stringify(record),{onlyIf:{etagMatches:opened.etag},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
  if(!stored)throw Error('Concurrent change; nothing discarded');
  const checked=await reopen(bucket,uid,args.projectId);
  if(!checked?.discarded||JSON.stringify(checked.r)!==JSON.stringify(record))throw Error('Separate discard not verified');
  return {...boundary,separateCopyDiscarded:true};
 }
 if(name!==isolatedIntakeTools[0].name||!exact(args,[...pinFields,'sourceText','confirmed'])||args.confirmed!==true)throw Error('Creator confirmation and exact new source are required');
 const d=await source(args);
 const old=await reopen(bucket,uid,args.projectId);
 if(old){
  if(old.discarded)throw Error('This exact Studio copy was discarded. The original Library PPF is untouched; use a new story identity.');
  if(!samePin(old.r,args)||old.r.sourceText!==args.sourceText)throw Error('A different separate source already exists; no overwrite or migration');
  return currentResult(old,{alreadySaved:true});
 }
 const catalogue=await callOriginal('studio_list_projects');
 if(!Array.isArray(catalogue?.projects)||!Array.isArray(catalogue?.availableStories))throw Error('Legacy identities could not be checked; no new story saved');
 if([...catalogue.projects,...catalogue.availableStories].some(p=>p?.projectId===args.projectId))throw Error('An existing project identity cannot be treated as a new story; no changes');
 const r={schema,projectId:args.projectId,title:d.title,sourceRevision:args.sourceRevision,ppfSha256:args.ppfSha256,sourceText:args.sourceText,passageCount:d.passageCount,createdAt:new Date().toISOString(),creative:emptyCreativeWorkspace()};
 const saved=await bucket.put(await key(uid,r.projectId),limit(r),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
 const checked=await reopen(bucket,uid,r.projectId);
 if(!checked||checked.discarded||!samePin(checked.r,r)||checked.r.sourceText!==r.sourceText)throw Error('Separate story save not verified; refresh rather than overwrite');
 return currentResult(checked,{alreadySaved:!saved});
}
