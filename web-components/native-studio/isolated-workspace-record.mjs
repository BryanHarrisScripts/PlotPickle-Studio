// Independent new-story creative development data. No legacy I/O.
export const creativeSections=['Story','Structure','Bible','Treatment','Screenplay','Lookbook','Characters','Wardrobe','World','Storyboard'];
const text=x=>typeof x==='string';
const id=x=>text(x)&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
const num=x=>Number.isSafeInteger(x)&&x>=0;
const hex=x=>text(x)&&/^[a-f0-9]{64}$/.test(x);
const max=(x,n)=>text(x)&&x.length<=n;
const required=(x,n)=>max(x,n)&&x.trim().length>0;
const uniq=a=>new Set(a).size===a.length;
const norm=s=>s.trim();
export const emptyCreativeWorkspace=()=>({revision:0,sections:Object.fromEntries(creativeSections.map(s=>[s,{revision:0,status:'incomplete',content:null,contentSha256:null,approved:null,updatedAt:null,reason:'Required work not started',lastOperation:null}])),archived:false});
export async function creativeDigest(value){
 const bytes=new TextEncoder().encode(JSON.stringify(value));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
}
const profileKeys=['id','name','age','description','backstory','relationships','motivation','voice'];
const lookKeys=['characterId','description','variants','props'];
function checkEvidence(ids,sourceIds){
 if(!Array.isArray(ids)||ids.length>25000||!uniq(ids)||ids.some(x=>!sourceIds.has(x)))throw Error('Source evidence must reference exact original passage IDs');
 return ids;
}
export function validateCreativeContent(section,input,record,sourceIds){
 if(!creativeSections.includes(section))throw Error('Unknown creative section');
 if(section==='Treatment'){
  if(!exact(input,['rows','evidenceIds'])||!Array.isArray(input.rows)||!input.rows.length||input.rows.length>250)throw Error('Treatment needs one or more page or scene-linked entries');
  const rows=input.rows.map(r=>{if(!exact(r,['locator','change'])||!required(r.locator,240)||!required(r.change,6000))throw Error('Each treatment entry needs a locator and proposed change');return {locator:norm(r.locator),change:norm(r.change)}});
  return {rows,evidenceIds:checkEvidence(input.evidenceIds,sourceIds)};
 }
 if(section==='Characters'){
  if(!exact(input,['profiles','evidenceIds'])||!Array.isArray(input.profiles)||!input.profiles.length||input.profiles.length>150)throw Error('Character profiles required');
  const profiles=input.profiles.map(p=>{if(!exact(p,profileKeys)||!id(p.id)||!required(p.name,200)||!max(p.age,50)||!required(p.description,6000)||!['backstory','relationships','motivation','voice'].every(k=>max(p[k],6000)))throw Error('Each character needs a stable ID, name and description; additional fields may be blank');return Object.fromEntries(profileKeys.map(k=>[k,k==='id'?p[k]:norm(p[k])]))});
  if(!uniq(profiles.map(p=>p.id)))throw Error('Duplicate character ID');
  const prior=record.sections.Characters.content?.profiles??[],wardrobe=record.sections.Wardrobe.content?.looks??[];
  if(wardrobe.some(w=>!profiles.some(p=>p.id===w.characterId)))throw Error('Remove or reconcile the exact wardrobe record before removing its character');
  // Existing stable identifiers may not be replaced by automatic name changes.
  if(prior.some(p=>!profiles.some(n=>n.id===p.id)&&profiles.some(n=>n.name===p.name)))throw Error('Keep the existing stable ID when editing a character');
  return {profiles,evidenceIds:checkEvidence(input.evidenceIds,sourceIds)};
 }
 if(section==='Wardrobe'){
  if(!exact(input,['looks','evidenceIds'])||!Array.isArray(input.looks)||!input.looks.length||input.looks.length>150)throw Error('Wardrobe needs character-linked entries');
  const profiles=record.sections.Characters.content?.profiles??[];
  const looks=input.looks.map(w=>{if(!exact(w,lookKeys)||!id(w.characterId)||!profiles.some(p=>p.id===w.characterId)||!required(w.description,6000)||!max(w.variants,6000)||!max(w.props,6000))throw Error('Wardrobe must use an existing character ID and describe a look');return Object.fromEntries(lookKeys.map(k=>[k,k==='characterId'?w[k]:norm(w[k])]))});
  if(!uniq(looks.map(w=>w.characterId)))throw Error('Use a single wardrobe record per character with variants inside it');
  return {looks,evidenceIds:checkEvidence(input.evidenceIds,sourceIds)};
 }
 if(!exact(input,['text','evidenceIds'])||!required(input.text,section==='Screenplay'?300000:80000))throw Error('Enter meaningful text for the selected creative section');
 return {text:norm(input.text),evidenceIds:checkEvidence(input.evidenceIds,sourceIds)};
}
export async function validateCreativeWorkspace(w,sourceIds){
 if(!exact(w,['revision','sections','archived'])||!num(w.revision)||typeof w.archived!=='boolean'||!exact(w.sections,creativeSections))throw Error('Invalid independent workspace record');
 for(const [section,s] of Object.entries(w.sections)){
  if(!exact(s,['revision','status','content','contentSha256','approved','updatedAt','reason','lastOperation'])||!num(s.revision)||!['incomplete','draft','approved','needs-work'].includes(s.status)||!text(s.reason)||s.reason.length>1000)throw Error('Malformed creative section record');
  if(s.content===null){if(s.contentSha256!==null||s.status!=='incomplete'&&s.status!=='needs-work'||s.approved!==null)throw Error('Empty creative section cannot be approved');}
  else if(!hex(s.contentSha256)||await creativeDigest(validateCreativeContent(section,s.content,w,sourceIds))!==s.contentSha256)throw Error('Section content does not match verified fingerprint');
  if(s.approved!==null&&(!exact(s.approved,['revision','content','contentSha256','at'])||!num(s.approved.revision)||!hex(s.approved.contentSha256)||!text(s.approved.at)||await creativeDigest(s.approved.content)!==s.approved.contentSha256))throw Error('Separate approval snapshot is invalid');
  if(s.status==='approved'&&(!s.approved||s.approved.revision!==s.revision||s.approved.contentSha256!==s.contentSha256))throw Error('Approval is not for the current exact section');
  if(s.lastOperation!==null&&(!exact(s.lastOperation,['id','digest'])||!id(s.lastOperation.id)||!hex(s.lastOperation.digest)))throw Error('Invalid replay evidence');
 }
 return w;
}
const downstream={Story:['Structure','Bible','Treatment','Screenplay','Lookbook','Characters','Wardrobe','World','Storyboard'],Structure:['Treatment','Screenplay','Storyboard'],Bible:['Characters','Wardrobe','World','Storyboard'],Treatment:['Screenplay','Storyboard'],Screenplay:['Structure','Treatment','Storyboard'],Lookbook:['Wardrobe','World','Storyboard'],Characters:['Wardrobe','Bible','Storyboard'],Wardrobe:['Storyboard'],World:['Storyboard'],Storyboard:[]};
export async function applyCreativeOperation(w,args,sourceIds){
 if(!creativeSections.includes(args.section)||!id(args.operationId)||!num(args.expectedWorkspaceRevision)||!num(args.expectedSectionRevision)||!['stage','approve','needs-work'].includes(args.operation)||args.confirmed!==true)throw Error('Explicit operation, source and revision confirmation required');
 const old=w.sections[args.section];
 const signature={section:args.section,operation:args.operation,contentJson:args.contentJson,contentSha256:args.contentSha256,reason:args.reason,expectedWorkspaceRevision:args.expectedWorkspaceRevision,expectedSectionRevision:args.expectedSectionRevision};
 const digest=await creativeDigest(signature);
 if(old.lastOperation?.id===args.operationId){if(old.lastOperation.digest!==digest)throw Error('Operation ID reused for a different request');return {workspace:w,replayed:true};}
 if(w.archived||w.revision!==args.expectedWorkspaceRevision||old.revision!==args.expectedSectionRevision)throw Error('Creative revision changed. Reopen the exact section before editing or approving.');
 const next=structuredClone(w),s=next.sections[args.section],at=new Date().toISOString();
 if(args.operation==='stage'){
  if(!text(args.contentJson)||args.contentJson.length>350000||args.contentSha256!==null||args.reason!==null)throw Error('Save a draft proposal with explicit content only');
  let input;try{input=JSON.parse(args.contentJson)}catch{throw Error('Invalid creative form content')}
  const content=validateCreativeContent(args.section,input,w,sourceIds),contentSha256=await creativeDigest(content);
  if(contentSha256===old.contentSha256)throw Error('Content unchanged; review the saved section instead');
  s.content=content;s.contentSha256=contentSha256;s.status='draft';s.reason='New or revised material ready for your review';s.revision++;s.updatedAt=at;
  for(const dep of downstream[args.section]){const t=next.sections[dep];if(t.status==='approved'){t.revision++;t.status='needs-work';t.reason=args.section+' changed; review this dependent section again';t.updatedAt=at;t.lastOperation=null;}}
 }else{
  if(args.contentJson!==null||!hex(args.contentSha256)||args.contentSha256!==old.contentSha256||!old.content)throw Error('Review the exact current saved content before a decision');
  if(args.operation==='approve'){
   if(args.reason!==null||!['draft','needs-work'].includes(old.status))throw Error('Only a current reviewable draft may be approved');
   if(args.section==='Wardrobe'&&next.sections.Characters.status!=='approved')throw Error('Approve current character identities before wardrobe');
   if(args.section==='Characters'){
    const missing=old.content.profiles.some(p=>!p.description.trim());
    if(missing)throw Error('Incomplete character description');
   }
   s.revision++;s.status='approved';s.approved={revision:s.revision,content:structuredClone(s.content),contentSha256:s.contentSha256,at};s.reason='Creator approved the current exact section';s.updatedAt=at;
  }else{
   if(!required(args.reason,1000))throw Error('Give a specific reason for further work');
   s.revision++;s.status='needs-work';s.reason=norm(args.reason);s.updatedAt=at;
  }
 }
 s.lastOperation={id:args.operationId,digest};next.revision++;
 await validateCreativeWorkspace(next,sourceIds);
 return {workspace:next,replayed:false};
}
