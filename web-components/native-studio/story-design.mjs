/** Exact current-account Studio design fields. Neither a PPF writer nor a media importer. */
const STORY=['title','logline','hook','tone','comps','targetAudience','whyNow'],LOOK=['palette','lighting','camera','notes','references'];
const keys=(x,expected)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...expected].sort().join(',');
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const text=(v,max=3000)=>typeof v==='string'&&v.length<=max;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const pinKeys=['projectId','ppfSha256','sourceRevision','expectedRevision'];
const str=(n=3000)=>({type:'string',maxLength:n});
const storyValues={type:'object',properties:Object.fromEntries(STORY.map(k=>[k,str(k==='title'?240:3000)])),required:STORY,additionalProperties:false};
const refValue={type:'object',properties:{id:{type:'string',minLength:1,maxLength:300},sha256:{type:'string',pattern:'^[a-f0-9]{64}$'}},required:['id','sha256'],additionalProperties:false};
const lookValues={type:'object',properties:{palette:str(),lighting:str(),camera:str(),notes:str(),references:{type:'array',items:refValue,maxItems:24}},required:LOOK,additionalProperties:false};
export const STORY_DESIGN_TOOLS=[false,true].map(write=>{
 const properties={projectId:{type:'string'},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},sourceRevision:{type:'integer',minimum:0},expectedRevision:{type:'integer',minimum:0},...(write?{section:{type:'string',enum:['story','lookbook']},values:{oneOf:[storyValues,lookValues]},confirmed:{type:'boolean',const:true}}:{includeReferences:{type:'boolean'}})};
 return {name:write?'studio_native_save_story_design':'studio_native_read_story_design',title:write?'Save explicitly reviewed Story or Lookbook fields':'Read exact Story and Lookbook fields',description:write?'Explicit creator-confirmed save of Studio presentation fields or Lookbook notes and references. Original PPF title, screenplay, media, approval, timeline are unchanged.':'Read exact current project Story and Lookbook values, and eligible independently verified project images/references. Pitch uses the same Story values.',inputSchema:{type:'object',properties,required:write?Object.keys(properties):pinKeys,additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}};
});
const validStory=x=>keys(x,STORY)&&STORY.every(k=>text(x[k],k==='title'?240:3000))&&!!x.title.trim();
const validLook=x=>keys(x,LOOK)&&LOOK.slice(0,4).every(k=>text(x[k]))&&Array.isArray(x.references)&&x.references.length<=24&&x.references.every(r=>keys(r,['id','sha256'])&&text(r.id,300)&&r.id.length>0&&hex(r.sha256))&&new Set(x.references.map(r=>r.id)).size===x.references.length;
export function createStoryDesignStore({readState,keyFor,hashBytes,catalogSnapshot,readStoredImage,verifyStudioShotBytes,mediaKey,validReferencePng}){
 async function target(request,env,args){
  const {state,etag}=await readState(request,env),p=state.project;
  if(!p||p.id!==args.projectId||p.ppfSha256!==args.ppfSha256||p.sourceRevision!==args.sourceRevision||state.revision!==args.expectedRevision||!hex(p.ppfSha256)||!Number.isSafeInteger(args.expectedRevision)||!Number.isSafeInteger(args.sourceRevision)||typeof state.sourceDocument!=='string'||await hashBytes(new TextEncoder().encode(state.sourceDocument))!==p.ppfSha256)throw Error('Exact active source or Studio revision changed. Reopen Story.');
  const original=JSON.parse(state.sourceDocument);
  if(original.id!==p.id||original.title!==p.title||original.revision!==p.sourceRevision)throw Error('Original source identity changed');
  const source={projectId:p.id,ppfSha256:p.ppfSha256,sourceRevision:p.sourceRevision,studioRevision:state.revision,title:p.title};
  const sourcePin={projectId:p.id,ppfSha256:p.ppfSha256,sourceRevision:p.sourceRevision};
  const record=state.storyDesign;
  // Never silently reuse a record across source revisions.
  const stored=record&&equal(record.source,sourcePin)?record:null;
  if(stored&&(stored.schema!=='plotpickle.story-design.v1'||!validStory(stored.story)||!validLook(stored.lookbook)))throw Error('Saved Story and Lookbook could not be verified');
  const foundation=original.foundations||{};
  // Read only explicitly named strings; do not interpret a prose brief as a logline.
  const initialStory=Object.fromEntries(STORY.map(k=>[k,k==='title'?p.title:(text(foundation[k])?foundation[k]:'')]));
  return {state,etag,source,sourcePin,original,story:stored?.story??initialStory,lookbook:stored?.lookbook??{palette:'',lighting:'',camera:'',notes:'',references:[]},stored};
 }
 async function eligible(request,env,t){
  const {state,original}=t,entries=[],unavailable=[];
  const candidates=[
   ...(state.referenceAssets||[]).map(ref=>({id:'reference:'+ref.id,label:ref.label,sha256:ref.sha256,type:'visual-reference',creatorApproved:true,ref})),
   ...(state.shots||[]).filter(shot=>shot.mediaVerified===true).map(shot=>({id:'shot:'+shot.shot,label:shot.label,sha256:shot.sha256,type:'storyboard-image',creatorApproved:shot.humanApprovalVerified===true,shot}))
  ];
  if(candidates.length>2500)throw Error('Verified reference inventory exceeds bounded project capacity');
  const unique=new Set();
  for(const c of candidates){if(unique.has(c.id))throw Error('Ambiguous visual asset identity');unique.add(c.id);}
  // Keep initial inventory bounded; always include every explicitly selected or stored reference.
  const wanted=new Set([...(t.lookbook.references||[]),...(t.requestedReferences||[])].map(r=>r.id));
  const chosen=candidates.filter((c,i)=>i<48||wanted.has(c.id));
  for(let base=0;base<chosen.length;base+=4)await Promise.all(chosen.slice(base,base+4).map(async c=>{
   const {id,label,sha256,type,creatorApproved,ref,shot}=c;
   try{
    if(!hex(sha256))throw Error('Invalid asset hash');
    if(ref){
     const asset=original.assetRegistry?.assets?.find(a=>a.id===ref.assetId),variation=asset?.variations?.find(v=>v.id===ref.variationId);
     if(!variation||asset.approvedVariationId!==variation.id||variation.approval!=='approved'||variation.contentHash!=='sha256:'+sha256||!ref.creatorApproved||!ref.savedMarkerPresent||!ref.locked||ref.approvalScope!=='visual-reference-only-not-storyboard-shot')throw Error('Exact reference source or approval changed');
     const o=await env.BUCKET.get(mediaKey(request,sha256)),m=o&&await o.json();
     if(!m||m.sha256!==sha256||!m.dataUrl?.startsWith('data:image/png;base64,'))throw Error('Reference original unavailable');
     const bytes=Uint8Array.from(atob(m.dataUrl.split(',')[1]),c=>c.charCodeAt(0));
     validReferencePng(bytes,ref.width,ref.height);
     if(bytes.length!==ref.bytes||await hashBytes(bytes)!==sha256)throw Error('Reference original hash changed');
    }else{
     if(shot.origin!=='studio-working-copy'){
      const va=original.assetRegistry?.assets?.find(a=>a.id===shot.assetId)?.variations?.find(v=>v.id===shot.variationId);
      if(va?.contentHash!=='sha256:'+sha256)throw Error('Exact shot source changed');
     }
     await verifyStudioShotBytes(request,env,state,shot.shot,t.source.ppfSha256,sha256);
    }
    entries.push({id,label:String(label||id).slice(0,300),sha256,type,creatorApproved,bytesVerified:true});
   }catch{unavailable.push({id,label:String(label||id).slice(0,300),sha256,type,bytesVerified:false});}
  }));
  const order=new Map(candidates.map((c,i)=>[c.id,i]));entries.sort((a,b)=>order.get(a.id)-order.get(b.id));unavailable.sort((a,b)=>order.get(a.id)-order.get(b.id));
  return {eligibleReferences:entries,unavailableReferences:unavailable,referenceInventory:{total:candidates.length,examined:chosen.length,complete:chosen.length===candidates.length}};
 }
 async function buildView(request,env,t,includeReferences=false){
  const media=includeReferences?await eligible(request,env,t):{eligibleReferences:[],unavailableReferences:[],referenceInventory:null};
  const latest=await target(request,env,{...t.sourcePin,expectedRevision:t.source.studioRevision});
  if(!equal(t.story,latest.story)||!equal(t.lookbook,latest.lookbook))throw Error('Story changed during verification');
  const staleReferences=includeReferences?t.lookbook.references.filter(r=>!media.eligibleReferences.some(e=>e.id===r.id&&e.sha256===r.sha256)):[];
  return {source:t.source,story:t.story,lookbook:t.lookbook,...media,staleReferences,stored:!!t.stored,nativePpfModified:false,screenplayModified:false,timelineModified:false,approvalsModified:false};
 }
 async function read(request,env,args){
  if(!keys(args,pinKeys)&&!(keys(args,[...pinKeys,'includeReferences'])&&typeof args.includeReferences==='boolean'))throw Error('Exact source pin required');
  return buildView(request,env,await target(request,env,args),args.includeReferences===true);
 }
 async function save(request,env,args){
  if(!keys(args,[...pinKeys,'section','values','confirmed'])||args.confirmed!==true||!['story','lookbook'].includes(args.section))throw Error('Explicit creator-confirmed exact Studio design save required');
  if(args.section==='story'?!validStory(args.values):!validLook(args.values))throw Error('Exact complete bounded Story or Lookbook fields required');
  const t=await target(request,env,args);if(args.section==='lookbook')t.requestedReferences=args.values.references;const before=await buildView(request,env,t,args.section==='lookbook');
  if(args.section==='lookbook'&&args.values.references.some(r=>!before.eligibleReferences.some(e=>e.id===r.id&&e.sha256===r.sha256)))throw Error('Selected visual reference not verified for this active story');
  const record={schema:'plotpickle.story-design.v1',source:t.sourcePin,story:args.section==='story'?structuredClone(args.values):t.story,lookbook:args.section==='lookbook'?structuredClone(args.values):t.lookbook};
  const next={...t.state,storyDesign:record,revision:t.state.revision+1,updatedAt:new Date().toISOString(),audit:[...(t.state.audit||[]),{operation:'save-story-design',section:args.section,at:new Date().toISOString()}]};
  const put=await env.BUCKET.put(keyFor(request),JSON.stringify(next),{onlyIf:t.etag?{etagMatches:t.etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
  if(!put)throw Error('Studio revision changed; reopen before saving');
  const re=await target(request,env,{...t.sourcePin,expectedRevision:next.revision});
  if(!equal(re.state.storyDesign,record)||!equal(re.state.sourceDocument,t.state.sourceDocument)||!equal(re.state.timeline,t.state.timeline)||!equal(re.state.reviews,t.state.reviews)||!equal(re.state.shots,t.state.shots)||!equal(re.state.assets,t.state.assets)||!equal(re.state.referenceAssets,t.state.referenceAssets))throw Error('Independent design save readback failed; reopen');
  await catalogSnapshot(request,env,re.state);
  return {...await buildView(request,env,re,args.section==='lookbook'),receipt:{readbackVerified:true,nativePpfModified:false,screenplayModified:false,timelineModified:false,approvalsModified:false}};
 }
 return {read,save};
}
