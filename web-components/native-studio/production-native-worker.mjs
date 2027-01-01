import {knowledgeTool,learnAction} from './learn-action.mjs';
import {isolatedIntakeTools,handleIsolatedIntake} from './isolated-story-intake.mjs';
import {separateProductionTools,separateProductionNames,handleSeparateProduction} from './separate-production-source.mjs';
import {libraryDisplayTools,handleLibraryDisplay} from './library-display-preferences.mjs';
import {exportTool,handleExportTool} from './private-export-package.mjs';
import {referenceTools,handleReferenceTool} from './wardrobe-reference-tools.mjs';
import {playbackImportRoute,playbackInventory,readPlaybackChunk} from './library-playback.mjs';
import {readLibraryReferences,libraryReferenceImport} from './library-references.mjs';
// Same-installation MCP adapter for 3.1.28. Original Studio owns all storage.
// Existing non-native HTTP and MCP operations retain their original handlers.
import {nativeLaunch} from './native-launch.mjs';
import {learnClipTool,readLearnClip} from './native-learn-media.mjs';
import {readLatestReport} from '../latest-screenplay-report.mjs';
import {projectNativeWorkspace} from './native-engine-projection.mjs';
import {summarizeNativeWorkspace} from './storage-lifecycle.mjs';
import {storageCheckpointTools,handleStorageCheckpoint} from './storage-checkpoint.mjs';
import {readStoryboardV7Source} from '../storyboard-v7-source.mjs';
import {nativeEntries as initial,nativeResource,registerNativeResources,registerNativeServer,registerNativeTool} from './native-registration.mjs';
const readTool={name:'studio_native_workspace',title:'Read current native Studio workspace',description:'Read the current authenticated Studio project and original PPF projection. No source changes, catalogue switches or generation.',inputSchema:{type:'object',properties:{projectId:{type:'string'},ppfSha256:{type:'string'},sourceRevision:{type:'integer'},expectedRevision:{type:'integer'}},required:['projectId','ppfSha256','sourceRevision','expectedRevision'],additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app','model']}}};
const treatmentPin={projectId:{type:'string'},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},sourceRevision:{type:'integer'},expectedRevision:{type:'integer'},block:{type:'integer',minimum:1,maximum:24},miniBlock:{type:'integer',minimum:1,maximum:4}};
const treatmentTools=[false,true].map(write=>{const properties={...treatmentPin,...(write?{expectedTreatmentRevision:{type:'integer',minimum:0},prose:{type:'string',minLength:1,maxLength:10000},confirmed:{type:'boolean',const:true}}:{})};return {name:write?'studio_native_save_treatment':'studio_native_read_treatment',title:write?'Save selected treatment':'Read selected treatment',description:write?'Explicit creator-confirmed treatment prose save only, with exact source and treatment revision; never changes screenplay or PPF.':'Read treatment prose for exact selected source and Mini-block.',inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};});
const beatFields=['narrativePurpose','visualAction','cameraDirection','sound','continuity'];
const beatTools=[false,true].map(write=>{const properties={...treatmentPin,shot:{type:'integer',minimum:1,maximum:25},...(write?{confirmed:{type:'boolean',const:true},...Object.fromEntries(beatFields.map(x=>[x,{type:'string',minLength:20,maxLength:6000}]))}:{})};return {name:write?'studio_native_save_beat':'studio_native_read_beat',title:write?'Save selected shot beat':'Read selected shot beat',description:write?'Explicit writer-reviewed beat save based on original selected shot evidence; preserves screenplay, timeline and approvals.':'Read the exact selected authored Studio beat and source links.',inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};});
const reviewTools=[false,true].map(write=>{const properties={...treatmentPin,shot:{type:'integer',minimum:1,maximum:25},mediaSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},...(write?{operation:{type:'string',enum:['approve-lock','unlock']},confirmed:{type:'boolean',const:true},reason:{type:'string',maxLength:1000}}:{})};return {name:write?'studio_native_set_image_lock':'studio_native_read_image_review',title:write?'Save and lock or unlock selected working-copy image':'Read exact selected image review',description:write?'Creator-confirmed working-copy image lock or unlock, exact source/address/original bytes and readback. Not a native PPF lock.':'Read exact original image review, independently verify working-copy lock if present.',inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};});
const mediaTools=['motion','picture'].map(kind=>{const properties={...treatmentPin,...(kind==='motion'?{shot:{type:'integer',minimum:1,maximum:25}}:{})};return {name:'studio_native_read_'+kind,title:kind==='motion'?'Review exact original motion':'Open exact PPF attached picture',description:'Read only original private media for exact source and selection; no generation, approval or timeline mutation.',inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};});
const latestReportTool={name:'studio_native_latest_report',title:'Read latest saved private screenplay report',description:'Read the caller’s original saved account report and exact private Page link. This legacy account-level report has no PPF source pin; never claim it belongs to the selected project. No report generation or save.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};
const playbackTool={name:'studio_native_read_library_chunk',title:'Read verified private Library playback range',description:'Read only bounded original detached media bytes for the signed-in account and exact current screenplay pin. No PPF, timeline, source, generation, or approval changes.',inputSchema:{type:'object',properties:{projectId:{type:'string'},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},sourceRevision:{type:'integer'},expectedRevision:{type:'integer'},name:{type:'string',minLength:1,maxLength:240},sha256:{type:'string',pattern:'^[a-f0-9]{64}$'},offset:{type:'integer',minimum:0},length:{type:'integer',minimum:1,maximum:262144}},required:['projectId','ppfSha256','sourceRevision','expectedRevision','name','sha256','offset','length'],additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};
const toolNames=new Set([knowledgeTool.name,...isolatedIntakeTools.map(t=>t.name),...separateProductionNames,...libraryDisplayTools.map(t=>t.name),...storageCheckpointTools.map(t=>t.name),exportTool.name,...referenceTools.map(x=>x.name),playbackTool.name,readTool.name,...treatmentTools.map(t=>t.name),...beatTools.map(t=>t.name),...reviewTools.map(t=>t.name),...mediaTools.map(t=>t.name),latestReportTool.name,learnClipTool.name]);
const json=x=>Response.json(x,{headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const complete=x=>({...x,resultType:'complete',cacheScope:'private',ttlMs:0});
function rpc(id,result){return json({jsonrpc:'2.0',id,result:complete(result)})}
function error(id,message){return rpc(id,{isError:true,content:[{type:'text',text:message}]})}
export function createProductionNativeWorker(engine,panel){
 if(typeof engine?.fetch!=='function'||typeof panel!=='string'||!panel.includes('data-native-mode="production"'))throw Error('Explicit production candidate panel and original engine required');
 const panelBytes=new TextEncoder().encode(panel).length;
 return {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/MCP'&&request.method==='POST'){url.pathname='/mcp';request=new Request(url,request);}
  if(url.pathname==='/studio/library-playback-import')return playbackImportRoute(request,env);if(url.pathname==='/studio/library-reference-import')return libraryReferenceImport(request,env);
  if(url.pathname!=='/mcp'||request.method!=='POST')return engine.fetch(request,env);
  // The original server enforces this origin policy before dispatch. Preserve
  // it for every intercepted request, including cached resource descriptors.
  const origin=request.headers.get('origin');
  if(origin&&origin!==url.origin&&origin!=='https://chatgpt.com')return engine.fetch(request,env);
  // Clone only to inspect JSON-RPC. Original request and identity headers are
  // passed unchanged to the existing engine for every unhandled operation.
  let q;try{q=await request.clone().json()}catch{return engine.fetch(request,env)}
  const id=q?.id??null,p=q?.params??{};
  if(q?.jsonrpc!=='2.0'||typeof q.method!=='string')return engine.fetch(request,env);
  const uid=request.headers.get('oai-authenticated-user-id');
  async function callOriginal(name,args={}){
   const req=new Request(request.url,{method:'POST',headers:request.headers,body:JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})});
   const r=await engine.fetch(req,env),j=await r.json();
   if(!r.ok||j.result?.isError||!j.result?.structuredContent)throw Error(j.result?.content?.[0]?.text||'Original Studio operation unavailable');
   return j.result.structuredContent;
  }
  const resource=q.method==='resources/read'&&nativeResource(p.uri,env);
  if(resource){
   if(!uid)return engine.fetch(request,env);
   console.info('plotpickle.native.resource served',resource.uri,panelBytes);
   return rpc(id,{contents:[{...resource,text:panel}]});
  }
  if(q.method==='tools/call'&&(initial.has(p.name)||toolNames.has(p.name))){
   if(!uid)return error(id,'Sign-in required');
   try{
    const args=p.arguments??{};
    if(p.name===knowledgeTool.name){
     const data=await learnAction(args,callOriginal);
     return rpc(id,{content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data});
    }
    if(separateProductionNames.has(p.name)){
     const data=await handleSeparateProduction({name:p.name,args,uid,bucket:env?.BUCKET,requestBytes:new TextEncoder().encode(await request.clone().text()).length,
      prepareStructural:state=>engine.prepareSeparateStructuralRender(state),
      segmentStructure:(bucket,args)=>engine.planSeparateSegmentStructure(request,{BUCKET:bucket,PLOTPICKLE_SEPARATE_CAPACITY:true},args),
      segmentRange:(bucket,args)=>engine.readSeparateSegmentRange(request,{BUCKET:bucket,PLOTPICKLE_SEPARATE_CAPACITY:true},args),
      verifyCritical:(bucket,state)=>engine.verifySeparateCriticalSources(request,{BUCKET:bucket,PLOTPICKLE_SEPARATE_CAPACITY:true},state),
      durableEngine:engine.separateDurableBatch? (isolated,outer,prefix,source)=>({stamp:()=>engine.separateDurableBatch.stamp(request,isolated),prepare:(...a)=>engine.separateDurableBatch.prepare(request,isolated,...a),versions:items=>engine.separateDurableBatch.versions(request,isolated,items),verify:(item,v)=>engine.separateDurableBatch.verify(request,isolated,item,v,outer,prefix,source),commit:(plan,ticket)=>engine.separateDurableBatch.commit(request,isolated,plan,ticket),registrationCatalogMatches:target=>engine.separateDurableBatch.registrationCatalogMatches(request,isolated,target)}):null,
      readOriginal:originalPin=>handleIsolatedIntake({name:'studio_read_separate_story_intake',args:originalPin,uid,bucket:env?.BUCKET,callOriginal}),
      callScoped:async(bucket,name,args)=>{const headers=new Headers(request.headers);headers.delete('content-length');const r=await engine.fetch(new Request(request.url,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})}),{BUCKET:bucket,PLOTPICKLE_SEPARATE_REPAIR:true,PLOTPICKLE_SEPARATE_CAPACITY:true,PLOTPICKLE_SEPARATE_BATCH:/^studio_(?:preview|begin|stage|commit)_image_batch$|^studio_image_batch_status$/.test(name)}),j=await r.json();if(!r.ok||j.result?.isError||!j.result?.structuredContent)throw Error(j.result?.content?.[0]?.text||'Scoped production engine unavailable');return j.result.structuredContent;}});
     return rpc(id,{content:[{type:'text',text:'Separate source-scoped operation. Original intake and legacy unchanged. No provider job or completed master claimed.'}],structuredContent:data});
    }
    if(isolatedIntakeTools.some(t=>t.name===p.name))return rpc(id,{content:[{type:"text",text:"Separate new-story intake only; original workspace, registry, and save protection unchanged."}],structuredContent:await handleIsolatedIntake({name:p.name,args,uid,bucket:env?.BUCKET,callOriginal})});
    if(libraryDisplayTools.some(t=>t.name===p.name))return rpc(id,{content:[{type:'text',text:'Private Library display preference operation only. Original stories, registry and media unchanged.'}],structuredContent:await handleLibraryDisplay({name:p.name,args,uid,bucket:env?.BUCKET,callOriginal})});
    if(storageCheckpointTools.some(t=>t.name===p.name))return rpc(id,{content:[{type:'text',text:'Private source-pinned storage operation. No external archive receipt inferred.'}],structuredContent:await handleStorageCheckpoint({name:p.name,args,uid,bucket:env?.BUCKET,callOriginal})});
    if(p.name===exportTool.name)return rpc(id,{content:[{type:'text',text:'Private source-pinned package prepared; no public sharing.'}],structuredContent:await handleExportTool({args,uid,callOriginal})});
    if(referenceTools.some(x=>x.name===p.name))return rpc(id,{content:[{type:'text',text:'Private source-scoped character reference operation verified.'}],structuredContent:await handleReferenceTool({name:p.name,args,uid,bucket:env?.BUCKET,callOriginal})});
    if(p.name===playbackTool.name)return rpc(id,{content:[{type:"text",text:"Verified bounded private playback bytes; no source changes."}],structuredContent:await readPlaybackChunk(env?.BUCKET,uid,args)});
    if(initial.has(p.name)){
     if(p.name==='open_storyboard_workspace'&&env?.PLOTPICKLE_STORYBOARD_VERTICALS!=='1')return engine.fetch(request,env);
     const launch=nativeLaunch(p.name,args);
     return rpc(id,{content:[{type:'text',text:'Open PlotPickle native Studio. No project changed.'}],structuredContent:launch});
    }
    if(p.name===learnClipTool.name)return rpc(id,{content:[{type:'text',text:'Verified published silent lesson clip.'}],structuredContent:readLearnClip(args)});
    if(p.name===latestReportTool.name){
     if(!args||Array.isArray(args)||typeof args!=='object'||Object.keys(args).length)throw Error('Latest report accepts no arguments');
     const {record,etag}=await readLatestReport(request,env),fresh=await readLatestReport(request,env);
     if(etag!==fresh.etag||JSON.stringify(record)!==JSON.stringify(fresh.record))throw Error('Report changed; reopen Reports');
     return rpc(id,{content:[{type:'text',text:record?'Original saved account report read; source not bound.':'No account report saved.'}],structuredContent:record?{status:'FOUND',title:record.title,draft:record.draft,pageUrl:record.pageUrl,savedAt:record.savedAt,body:record.report,sourceBound:false}:{status:'EMPTY'}});
    }
    const media=mediaTools.find(t=>t.name===p.name);
    if(media){
     if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).sort().join(',')!==[...media.inputSchema.required].sort().join(','))throw Error('Exact media source scope required');
     const current=await callOriginal('studio_get_state');
     if(current.revision!==args.expectedRevision||current.project?.id!==args.projectId||current.project?.ppfSha256!==args.ppfSha256||current.project?.sourceRevision!==args.sourceRevision)throw Error('Original media source changed');
     const headers=new Headers(request.headers);headers.delete('content-length');headers.set('origin',url.origin);headers.set('content-type','application/json');headers.set('x-plotpickle-action','studio-v1');
     const kind=p.name==='studio_native_read_motion'?'motion-review':'attached';
     const response=await engine.fetch(new Request(url.origin+'/studio/api/studio_read_storyboard_media',{method:'POST',headers,body:JSON.stringify({...args,kind})}),env),out=await response.json();
     if(!response.ok||out.error)throw Error(out.error||'Original media unavailable');
     const fresh=await callOriginal('studio_get_state');
     if(fresh.revision!==current.revision||fresh.project?.ppfSha256!==args.ppfSha256||fresh.project?.id!==args.projectId)throw Error('Source changed while reading original');
     return rpc(id,{content:[{type:'text',text:out.status==='ready'?'Verified original MP4. No source or timeline changes.':'No matching verified original MP4.'}],structuredContent:{source:{...args,studioRevision:current.revision},media:out}});
    }
    const review=reviewTools.find(t=>t.name===p.name);
    if(review){
     if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).sort().join(',')!==[...review.inputSchema.required].sort().join(','))throw Error('Exact review scope and confirmation required');
     const current=await callOriginal('studio_get_state');
     if(current.revision!==args.expectedRevision||current.project?.id!==args.projectId||current.project?.ppfSha256!==args.ppfSha256||current.project?.sourceRevision!==args.sourceRevision)throw Error('Source or Studio revision changed; reopen image review');
     const selected=current.shots.filter(x=>x.address?.block===args.block&&x.address?.miniBlock===args.miniBlock&&x.address?.shot===args.shot&&x.sha256===args.mediaSha256);
     if(selected.length!==1||!selected[0].mediaVerified||!selected[0].passageIds?.length)throw Error('Exact source-backed verified image required');
     const shot=selected[0],write=p.name==='studio_native_set_image_lock',base={shot:shot.shot,ppfSha256:args.ppfSha256,mediaSha256:shot.sha256};
     const original=await callOriginal('studio_get_image',{shot:shot.shot});
     if(original.sha256!==shot.sha256||!/^data:image\/(?:png|webp|jpeg);base64,/.test(original.dataUrl??''))throw Error('Original image bytes unavailable');
     const bytes=Uint8Array.from(atob(original.dataUrl.split(',')[1]),c=>c.charCodeAt(0));
     const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
     if(hash!==shot.sha256)throw Error('Original bytes changed');
     let receipt=null;
     if(write){
      if(args.confirmed!==true||!['approve-lock','unlock'].includes(args.operation))throw Error('Explicit creator confirmation required');
      if(args.operation==='approve-lock'&&current.reviews?.['image:'+shot.shot]?.locked)throw Error('Already locked; reopen review before changing');
      if(args.operation==='unlock'&&!args.reason?.trim())throw Error('Unlock reason required');
      const result=await callOriginal('studio_apply_action',{...base,expectedRevision:current.revision,operation:args.operation,kind:'image',...(args.operation==='unlock'?{reason:args.reason}:{})});
      if(result.receipt?.readbackVerified!==true||result.receipt.nativePpfModified!==false)throw Error('Working-copy action not verified');
      receipt=result.receipt;
     }
     const fresh=await callOriginal('studio_get_state');
     if(fresh.project?.ppfSha256!==args.ppfSha256||fresh.project?.id!==args.projectId||fresh.revision!==current.revision+(write?1:0))throw Error('Review source changed during readback');
     const stored=fresh.reviews?.['image:'+shot.shot]??null;
     let lock=null;if(stored?.locked){lock=await callOriginal('studio_verify_working_copy_lock',base);if(lock.readbackVerified!==true||lock.locked!==true||lock.nativePpfModified!==false)throw Error('Stored lock not independently verified');}
     if(write&&((args.operation==='approve-lock'&&!lock)||(args.operation==='unlock'&&stored?.locked!==false)))throw Error('Lock action did not match readback');
     return rpc(id,{content:[{type:'text',text:write?'Working-copy review independently reopened. Native PPF unchanged.':'Exact image review read.'}],structuredContent:{source:{projectId:args.projectId,ppfSha256:args.ppfSha256,sourceRevision:args.sourceRevision,studioRevision:fresh.revision,block:args.block,miniBlock:args.miniBlock,shot:args.shot,engineShot:shot.shot,mediaSha256:shot.sha256,bytes:bytes.length},stored,lock,receipt,nativePpfModified:false}});
    }
    const beat=beatTools.find(t=>t.name===p.name);
    if(beat){
     if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).sort().join(',')!==[...beat.inputSchema.required].sort().join(','))throw Error('Exact beat scope required');
     const current=await callOriginal('studio_get_state');
     if(current.revision!==args.expectedRevision||current.project?.id!==args.projectId||current.project?.ppfSha256!==args.ppfSha256||current.project?.sourceRevision!==args.sourceRevision)throw Error('Source or Studio revision changed; reopen Beat');
     const selected=current.shots.filter(x=>x.address?.block===args.block&&x.address?.miniBlock===args.miniBlock&&x.address?.shot===args.shot);
     if(selected.length!==1)throw Error('No exact registered shot for this address');
     const shot=selected[0],write=p.name==='studio_native_save_beat';
     if(write&&args.confirmed!==true)throw Error('Explicit creator confirmation required');
     let receipt=null;
     if(write){
      if(!shot.mediaVerified||!shot.passageIds?.length)throw Error('Verified original image and screenplay passage required');
      const image=await callOriginal('studio_get_image',{shot:shot.shot});
      if(image.sha256!==shot.sha256)throw Error('Image changed; reopen selected shot');
      const saved=await callOriginal('studio_save_beats',{expectedRevision:current.revision,ppfSha256:args.ppfSha256,beats:[{shot:shot.shot,authorshipMode:'writer-reviewed',passageIds:shot.passageIds,sourceText:shot.script,imageSha256:shot.sha256,...Object.fromEntries(beatFields.map(k=>[k,args[k]]))}]});
      receipt=saved.receipt;
      if(receipt?.readbackVerified!==true||receipt.nativePpfModified!==false||receipt.timelinePreserved!==true||receipt.approvalsPreserved!==true)throw Error('Beat save not confirmed');
     }
     const reopened=await callOriginal('studio_get_beat',{shot:shot.shot});
     const fresh=await callOriginal('studio_get_state');
     if(fresh.project?.ppfSha256!==args.ppfSha256||fresh.project?.id!==args.projectId||fresh.revision!==current.revision+(write?1:0)||reopened.links?.image?.sha256!==shot.sha256)throw Error('Beat source changed during readback');
     if(write&&(!reopened.readbackVerified||reopened.status!=='saved'||beatFields.some(k=>reopened.record[k]!==args[k].trim())))throw Error('Saved beat readback differs');
     const source={projectId:args.projectId,ppfSha256:args.ppfSha256,sourceRevision:args.sourceRevision,studioRevision:fresh.revision,block:args.block,miniBlock:args.miniBlock,shot:args.shot,engineShot:shot.shot,imageSha256:shot.sha256};
     return rpc(id,{content:[{type:'text',text:write?'Beat saved and independently reopened.':'Selected Studio beat read.'}],structuredContent:{source,beat:reopened,receipt}});
    }
    const treatment=treatmentTools.find(t=>t.name===p.name);
    if(treatment){
     if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).sort().join(',')!==[...treatment.inputSchema.required].sort().join(','))throw Error('Exact source, scope and explicit save arguments required');
     const current=await callOriginal('studio_get_state');
     if(current.revision!==args.expectedRevision||current.project?.id!==args.projectId||current.project?.ppfSha256!==args.ppfSha256||current.project?.sourceRevision!==args.sourceRevision)throw Error('Source or Studio revision changed; reopen Treatment');
     const write=p.name==='studio_native_save_treatment';
     if(write&&args.confirmed!==true)throw Error('Explicit creator confirmation required');
     const {expectedRevision,confirmed,...payload}=args;
     const headers=new Headers(request.headers);headers.delete('content-length');headers.set('origin',url.origin);headers.set('content-type','application/json');headers.set('x-plotpickle-action','studio-v1');
     async function callTreatment(action,data){
      const r=await engine.fetch(new Request(url.origin+'/studio/api/studio_'+action+'_treatment_prose',{method:'POST',headers,body:JSON.stringify(data)}),env),out=await r.json();
      if(!r.ok||out.error)throw Error(out.error||'Original treatment unavailable');
      return out;
     }
     const out=await callTreatment(write?'save':'read',payload);
     if(write){
      const {expectedTreatmentRevision,prose,...source}=payload;
      const reread=await callTreatment('read',source);
      if(out.receipt?.readbackVerified!==true||out.receipt?.nativePpfModified!==false||out.receipt?.screenplayModified!==false||JSON.stringify(out.record)!==JSON.stringify(reread.record))throw Error('Independent treatment readback not confirmed');
     }
     return rpc(id,{content:[{type:'text',text:write?'Treatment saved and independently reopened. Screenplay and PPF unchanged.':'Selected treatment read.'}],structuredContent:out});
    }
    if(Object.keys(args).sort().join(',')!=='expectedRevision,ppfSha256,projectId,sourceRevision')throw Error('Exact source and current revision required');
    const current=await callOriginal('studio_get_state');
    if(current.revision!==args.expectedRevision)throw Error('Studio revision changed; refresh the catalogue');
    const verifiedWorkingCopies=new Set();
    if(current.lastCloudScenePass?.resume||current.lastImageBatch?.batchId){
     const proof=await callOriginal('studio_verified_scene_media',{...args,expectedTimelineRevision:current.timeline.revision});
     for(const id of proof.verifiedWorkingCopies)verifiedWorkingCopies.add(id);
    }
    for(const shot of current.shots?.filter(x=>x.origin==='studio-working-copy')??[]){
     if(verifiedWorkingCopies.has(shot.workingCopyId))continue;
     const image=await callOriginal('studio_get_image',{shot:shot.shot});
     if(image.sha256!==shot.sha256||!/^data:image\/(png|webp);base64,/.test(image.dataUrl??''))throw Error('Working-copy original unavailable');
     const bytes=Uint8Array.from(atob(image.dataUrl.split(',')[1]),c=>c.charCodeAt(0)),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
     if(hash!==shot.sha256||bytes.length!==shot.bytes)throw Error('Working-copy original bytes changed');
     verifiedWorkingCopies.add(shot.workingCopyId);
    }
    const fresh=await callOriginal('studio_get_state');if(fresh.revision!==current.revision||fresh.project?.ppfSha256!==current.project?.ppfSha256)throw Error('Source changed during projection');
    const workspace=await projectNativeWorkspace(current,args,verifiedWorkingCopies);workspace.media=await playbackInventory(env?.BUCKET,uid,args,await readLibraryReferences(env?.BUCKET,uid,args));
    try{workspace.storageSummary=summarizeNativeWorkspace(workspace)}catch{workspace.storageSummary=null}
    const hashBytes=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
    const profile=await readStoryboardV7Source({state:current,args,hashBytes});if(!profile.verified)throw Error('Original story profile verification failed');workspace.profile=profile;
    return rpc(id,{content:[{type:'text',text:'Original Studio source and current timeline projection verified.'}],structuredContent:{integrationMode:'production',workspace,nativePpfModified:false}});
   }catch(e){return error(id,e.message)}
  }
  const response=await engine.fetch(request,env);
  if(response.status===202||!response.headers.get('content-type')?.includes('json'))return response;
  let j;try{j=await response.clone().json()}catch{return response}
  if(q.method==='resources/templates/list'&&uid&&response.ok&&j.error?.code===-32601){
   return rpc(id,{resourceTemplates:[]});
  }
  if(!j.result||j.error)return response;
  if(q.method==='tools/list'){
   j.result.tools=j.result.tools.map(registerNativeTool);
   j.result.tools.push(knowledgeTool,...isolatedIntakeTools,...separateProductionTools,...libraryDisplayTools,...storageCheckpointTools,exportTool,...referenceTools,playbackTool,readTool,...treatmentTools,...beatTools,...reviewTools,...mediaTools,latestReportTool,learnClipTool);
  }else if(q.method==='resources/list'){
   j.result.resources=registerNativeResources(j.result.resources,env);
  }else if(q.method==='server/discover'||q.method==='initialize'){
   j.result=registerNativeServer(j.result,q.method);
  }
  // Required current MCP completion/cache fields; every original account
  // operation retains its own data, permission and revision checks.
  return json({...j,result:complete(j.result)});
 }};
}
