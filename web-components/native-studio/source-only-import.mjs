import {readDraftPpf,previewUnboundSource} from './screenplay-source.mjs';
import {projectNativeWorkspace} from './native-engine-projection.mjs';

const hex=x=>/^[a-f0-9]{64}$/.test(x||'');
export const SOURCE_ONLY_TOOL={name:'studio_save_source_only_project',description:'Explicit creator-confirmed save and open of an exact portable source-only PPF, with no registered artwork or approval claims. Supply the original UTF-8 source text from the authorized file, exact project ID, PPF revision, SHA-256, and current Studio revision. Saves prior workspace; exact saved sources resume rather than overwrite. Never reads or writes Library, generates media, maps shots or locks anything.',inputSchema:{type:'object',properties:{confirmed:{type:'boolean',const:true},sourceText:{type:'string',maxLength:2000000},projectId:{type:'string',minLength:1,maxLength:200},sourceRevision:{type:'integer',minimum:0},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},expectedRevision:{type:'integer',minimum:0}},required:['confirmed','sourceText','projectId','sourceRevision','ppfSha256','expectedRevision'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}};
export const canSaveSourceOnly=ppf=>Boolean(ppf?.sourceEvidence?.screenplay?.passages?.length&&
 (ppf.assetRegistry===undefined||Array.isArray(ppf.assetRegistry?.assets)&&!ppf.assetRegistry.assets.length)&&
 !(ppf.assetRegistry?.extensions?.approvedDesignReferences?.records?.length)&&!ppf.assetRegistry?.extensions?.pitchEdit);

export async function saveSourceOnlyProject(request,env,args,io){
 if(!args||Object.keys(args).sort().join(',')!=='confirmed,expectedRevision,ppfSha256,projectId,sourceRevision,sourceText'||args.confirmed!==true||
 !Number.isSafeInteger(args.expectedRevision)||args.expectedRevision<0||!Number.isSafeInteger(args.sourceRevision)||args.sourceRevision<0||
 !hex(args.ppfSha256)||typeof args.sourceText!=='string'||!args.sourceText.length||new TextEncoder().encode(args.sourceText).length>2000000||
 typeof args.projectId!=='string'||!args.projectId.trim())throw Error('Creator confirmation and exact source pin required (original UTF-8 PPF up to 2 MB).');
 const {state:old,etag}=await io.readState(request,env);
 if(old.revision!==args.expectedRevision)throw Error('Active Studio revision changed before source save.');
 // Preserve the exact text; reject BOM for durable import until all engine readers support it.
 if(args.sourceText.startsWith('\uFEFF'))throw Error('This source contains a UTF-8 BOM. Review remains read-only; durable import requires an exact supported source.');
 const ppf=JSON.parse(args.sourceText),draft=readDraftPpf(ppf);
 if(ppf.title.length>200||ppf.title!==ppf.title.trim())throw Error('Source title must be an exact Studio-compatible title.');
 if(!canSaveSourceOnly(ppf))throw Error('This PPF has registered assets or production approvals; use the existing verified original-media import.');
 const sha=await io.hashBytes(new TextEncoder().encode(args.sourceText));
 if(sha!==args.ppfSha256||draft.projectId!==args.projectId||draft.revision!==args.sourceRevision)throw Error('Selected PPF identity, revision or exact bytes differ.');
 await previewUnboundSource({ppf,files:[],sourceHash:sha,current:old,refresh:async()=>(await io.readState(request,env)).state});
 const catalog=await io.listStudioProjects(request,env,{});
 if(catalog.studioRevision!==args.expectedRevision)throw Error('Studio changed during source save preparation.');
 const same=catalog.projects.find(p=>p.projectId===ppf.id&&p.sourceRevision===ppf.revision&&p.ppfSha256===sha);
 const conflict=catalog.projects.find(p=>p.projectId===ppf.id&&p.ppfSha256!==sha);
 if(!same&&conflict)throw Error('A different saved version of this project exists. Review the version options; source-only save cannot overwrite or migrate it.');
 const receipt=(state,extra={})=>({state,receipt:{readbackVerified:true,sourceOnly:true,sourceRevision:ppf.revision,ppfSha256:sha,catalogId:extra.catalogId,revision:state.revision,nativePpfModified:false,providerJobSubmitted:false,newlyRegisteredShots:0,newlyVerifiedImages:0,newlyApprovedReferences:0,newlyLockedShots:0,...extra}});
 if(same){
  const validation=await io.checkStudioProject(request,env,{catalogId:same.catalogId});
  const saved=same.active?(await io.readState(request,env)).state:await io.catalogSaved(request,env,same.catalogId);
  if(saved?.sourceDocument!==args.sourceText||saved.project?.sourceRevision!==ppf.revision)throw Error('Saved source bytes differ; no overwrite permitted.');
  if(same.active)return receipt(saved,{catalogId:same.catalogId,alreadySaved:true,alreadyActive:true});
  const reopened=await io.openStudioProject(request,env,{catalogId:same.catalogId,expectedRevision:args.expectedRevision,validationFingerprint:validation.fingerprint});
  if(reopened.state.sourceDocument!==args.sourceText||reopened.state.project.sourceRevision!==ppf.revision)throw Error('Saved source reopening failed exact readback.');
  return receipt(reopened.state,{catalogId:same.catalogId,alreadySaved:true,previousProjectSaved:!!old.project});
 }
 const first=ppf.sourceEvidence.screenplay.passages.find(x=>Number.isInteger(x.blockNumber)&&x.blockNumber>=1&&x.blockNumber<=24&&Number.isInteger(x.miniBlockNumber)&&x.miniBlockNumber>=1&&x.miniBlockNumber<=4);
 const block=first?.blockNumber??1,miniBlock=first?.miniBlockNumber??1,now=new Date().toISOString(),nav=ppf.assetRegistry?.extensions?.storyNavigator||{};
 const clean=(items,max)=>Array.isArray(items)?items.filter(x=>Number.isInteger(x.number)&&x.number>=1&&x.number<=max).map(x=>({number:x.number,name:String(x.name||'').slice(0,300),status:String(x.status||'source').slice(0,80)})):[];
 const next={...io.emptyState(),project:{id:ppf.id,title:ppf.title,sourceRevision:ppf.revision,ppfSha256:sha,address:{block,miniBlock},importedAt:now,sourceOnly:true},
  sourceDocument:args.sourceText,revision:old.revision+1,sourceClips:[],audioAssets:[],audit:[{operation:'save-source-only-project',at:now}],
  scope:'Saved source-only PPF. No artwork imported; no shot mappings, image approvals, locks or rendered cut.',
  sourceContext:{schema:'plotpickle.source-context.v1',projectId:ppf.id,ppfSha256:sha,sourceRevision:ppf.revision,acts:clean(nav.acts,4),sequences:clean(nav.sequences,12),blocks:clean(nav.blocks,24),passages:ppf.sourceEvidence.screenplay.passages.filter(x=>Number.isInteger(x.blockNumber)&&x.blockNumber>=1&&x.blockNumber<=24&&Number.isInteger(x.miniBlockNumber)&&x.miniBlockNumber>=1&&x.miniBlockNumber<=4).map(x=>({id:x.id,type:String(x.type||'').slice(0,80),text:x.text,block:x.blockNumber,miniBlock:x.miniBlockNumber,sceneNumber:x.sceneNumber||null})),shotRegistration:'Source-only saved; no authored shots registered.'}};
 next.timeline={...next.timeline,schema:'plotpickle.timeline.v1',projectId:ppf.id,ppfSha256:sha,sourceRevision:ppf.revision,renderStatus:'not-rendered'};
 // Fail closed before any write if the source cannot be projected by the actual native workspace.
 await projectNativeWorkspace(next,{projectId:ppf.id,sourceRevision:ppf.revision,ppfSha256:sha});
 const incomingId=await io.catalogId(next);
 if(await io.catalogSaved(request,env,incomingId))throw Error('Exact source is already saved; refresh before reopening.');
 if((await io.readState(request,env)).etag!==etag)throw Error('Studio changed before source save.');
 await io.catalogSnapshot(request,env,old);
 if(old.project)await env.BUCKET.put(io.keyFor(request).replace(/third-bell\.json$/,'archives/'+crypto.randomUUID()+'.json'),JSON.stringify(old),{httpMetadata:{contentType:'application/json'}});
 const stored=await env.BUCKET.put(io.keyFor(request),JSON.stringify(next),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
 if(!stored)throw Error('Studio revision conflict; previous workspace retained.');
 const reopened=(await io.readState(request,env)).state;
 if(reopened.revision!==next.revision||reopened.project?.id!==ppf.id||reopened.project?.sourceRevision!==ppf.revision||reopened.project?.ppfSha256!==sha||
 reopened.sourceDocument!==args.sourceText||await io.hashBytes(new TextEncoder().encode(reopened.sourceDocument))!==sha||reopened.shots.length||reopened.referenceAssets.length||reopened.assets.length)throw Error('Source-only save failed exact readback.');
 await io.catalogSnapshot(request,env,reopened);
 const saved=await io.catalogSaved(request,env,incomingId);
 if(saved?.sourceDocument!==args.sourceText||saved.project.sourceRevision!==ppf.revision||saved.revision!==next.revision)throw Error('Source-only catalogue readback differs.');
 return receipt(reopened,{catalogId:incomingId,alreadySaved:false,previousProjectSaved:!!old.project});
}
