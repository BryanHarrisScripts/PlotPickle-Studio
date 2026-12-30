// New-story source intake: a single immutable, per-account/per-project object.
// Legacy Studio storage, account save fence, active selection, media, and original
// Library PPF are never touched by this module. Preview only until a qualified
// production writer can take over; do not route existing active-story tools here.
import {readDraftPpf} from './screenplay-source.mjs';
import {canSaveSourceOnly} from './source-only-import.mjs';
import {projectNativeWorkspace} from './native-engine-projection.mjs';

const schema='plotpickle.isolated-story-intake.v1';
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
const tool=(name,title,description,props,write)=>({name,title,description,inputSchema:{type:'object',properties:props,required:Object.keys(props),additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}});
export const isolatedIntakeTools=[
 tool('studio_save_separate_story_intake','Save separate new story','Save an exact creator-confirmed source-only PPF as an isolated new story draft. No old project or global Studio save state changes. Read-only after intake; does not enable production writes.',{...pinProps,sourceText:{type:'string',maxLength:2000000},confirmed:{type:'boolean',const:true}},true),
 tool('studio_list_separate_story_intakes','List separate story drafts','Read only this account’s isolated new-story drafts, separate from the active Studio project.',{},false),
 tool('studio_read_separate_story_intake','Open separate story draft','Reopen the exact independently saved new story and its screenplay projection; review only, no active-project switch.',pinProps,false)
];
function samePin(a,b){return a.projectId===b.projectId&&a.sourceRevision===b.sourceRevision&&a.ppfSha256===b.ppfSha256}
async function source(a){
 if(!validPin(a)||typeof a.sourceText!=='string'||!a.sourceText||a.sourceText.startsWith('\uFEFF')||encoder.encode(a.sourceText).length>2000000||await hash(a.sourceText)!==a.ppfSha256)throw Error('Exact original source bytes and fingerprint required');
 const p=JSON.parse(a.sourceText),d=readDraftPpf(p);
 if(d.projectId!==a.projectId||d.revision!==a.sourceRevision||!identity(d.title)||!canSaveSourceOnly(p))throw Error('Only an exact new source-only PPF without registered media may be saved separately');
 const state={project:{id:p.id,title:p.title,sourceRevision:p.revision,ppfSha256:a.ppfSha256,sourceOnly:true},sourceDocument:a.sourceText,revision:0,shots:[],referenceAssets:[],assets:[],audioAssets:[],timeline:{fps:24,totalFrames:1,revision:0,renderStatus:'not-rendered',tracks:{video:[],dialogue:[],action:[],foley:[],ambience:[],music:[]}}};
 const workspace=await projectNativeWorkspace(state,a);
 return {p,workspace,title:d.title,passageCount:p.sourceEvidence.screenplay.passages.length};
}
const summary=r=>({projectId:r.projectId,title:r.title,sourceRevision:r.sourceRevision,ppfSha256:r.ppfSha256,passageCount:r.passageCount,createdAt:r.createdAt,readOnly:true,entryType:'separate-story-intake'});
async function reopen(bucket,uid,id){
 const k=await key(uid,id),o=await bucket.get(k);if(!o)return null;
 if(!o.etag)throw Error('Separate story storage unavailable');
 const r=await o.json();
 if(!exact(r,['schema','projectId','title','sourceRevision','ppfSha256','sourceText','passageCount','createdAt'])||r.schema!==schema||id!==r.projectId||!r.createdAt)throw Error('Separate story record cannot be safely reopened');
 const d=await source(r);
 if(r.title!==d.title||r.passageCount!==d.passageCount)throw Error('Separate story record does not match original source');
 return {r,d};
}
const result=(r,extra={})=>({story:summary(r),readbackVerified:true,legacyProjectModified:false,legacyFenceModified:false,originalRegistryModified:false,nativePpfModified:false,activeProjectSwitched:false,providerJobSubmitted:false,...extra});
export async function handleIsolatedIntake({name,args,uid,bucket,callOriginal}){
 if(!identity(uid)||!bucket?.get||!bucket?.put||!bucket?.list)throw Error('Signed-in private intake storage required');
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
    stories.push(summary(checked.r));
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
  if(!opened||!samePin(opened.r,args))throw Error('Separate story not found at exact revision');
  return result(opened.r,{sourceText:opened.r.sourceText,workspace:opened.d.workspace,readOnly:true});
 }
 if(name!==isolatedIntakeTools[0].name||!exact(args,[...pinFields,'sourceText','confirmed'])||args.confirmed!==true)throw Error('Creator confirmation and exact new source are required');
 const d=await source(args);
 const old=await reopen(bucket,uid,args.projectId);
 if(old){
  if(!samePin(old.r,args)||old.r.sourceText!==args.sourceText)throw Error('A different separate source already exists; no overwrite or migration');
  return result(old.r,{alreadySaved:true,readOnly:true});
 }
 const catalogue=await callOriginal('studio_list_projects');
 if(!Array.isArray(catalogue?.projects)||!Array.isArray(catalogue?.availableStories))throw Error('Legacy identities could not be checked; no new story saved');
 if([...catalogue.projects,...catalogue.availableStories].some(p=>p?.projectId===args.projectId))throw Error('An existing project identity cannot be treated as a new story; no changes');
 const r={schema,projectId:args.projectId,title:d.title,sourceRevision:args.sourceRevision,ppfSha256:args.ppfSha256,sourceText:args.sourceText,passageCount:d.passageCount,createdAt:new Date().toISOString()};
 const saved=await bucket.put(await key(uid,r.projectId),JSON.stringify(r),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
 const checked=await reopen(bucket,uid,r.projectId);
 if(!checked||!samePin(checked.r,r)||checked.r.sourceText!==r.sourceText)throw Error('Separate story save not verified; refresh rather than overwrite');
 return result(checked.r,{alreadySaved:!saved,readOnly:true});
}
