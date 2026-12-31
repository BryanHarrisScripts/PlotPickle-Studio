import engine from './engine335/studio.mjs';
import panel from './engine335/native/native-panel.mjs';
import {augmentNativePanel} from './engine335/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './engine335/native/integrated-learn-overlay.mjs';
import {createProductionNativeWorker} from './engine335/native/production-native-worker.mjs';
import {createPrivateSeparateProductionQaWorker} from './separate-production-qa-host.mjs';
import fixture from './qa251-fixture.mjs';

const ORIGIN='https://plotpickle-native-qa.avairis.chatgpt.site', UID='fictional-owner', PROJECT='fictional-film';
// The owner-only Sites access policy is the real identity boundary. We require a
// host-authenticated header but never use its contents as storage UID.
const PREFIX='qa251-native-host/v1/fixed-fixture/', encoder=new TextEncoder();
const sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof x==='string'?encoder.encode(x):x)),b=>b.toString(16).padStart(2,'0')).join('');
const guard=(v,msg)=>{if(!v)throw Error(msg);};
const json=JSON.stringify;
const marker='run.json', probe='r2-probe.json';
const worker=createProductionNativeWorker(engine,augmentIntegratedLearnPanel(augmentNativePanel(panel)));
const qa=createPrivateSeparateProductionQaWorker(worker,{qaOwnerId:UID,qaProjectId:PROJECT,qaOrigin:ORIGIN});
const names=['qa251_run_separate_production_proof','qa251_reopen_separate_production_proof'];
export const qa251Tools=names.map((name,i)=>({name,description:i?'Owner-only fictional separate production: independently reopen exact saved proof; no writes.':'Owner-only fixed fictional separate production proof: actual R2 conditional storage, source binding, one synthetic PNG and 72-frame 24 fps lane. No provider, real story or actual render.',inputSchema:{type:'object',properties:{confirmation:{type:'string',const:'RUN FICTIONAL SEPARATE PRODUCTION QA'}},required:['confirmation'],additionalProperties:false},annotations:{readOnlyHint:!!i,destructiveHint:false,openWorldHint:false}}));

function bounded(bucket){
 const key=k=>{guard(typeof k==='string'&&k.length<1000&&!/\.\.|\\|[\x00-\x1f]/.test(k),'Unsafe fixture key');guard(k===marker||k===probe||['studio/v1/','studio-controls/v1/','studio-isolated-intake/v1/','studio-separate-production-qa/v1/'].some(x=>k.startsWith(x+UID+'/')),'Unexpected fixture scope');return PREFIX+k;};
 return {get:k=>bucket.get(key(k)),put:(k,v,o)=>bucket.put(key(k),v,o),delete:k=>bucket.delete(key(k)),async list(o){const r=await bucket.list({...o,prefix:key(o.prefix)});guard(r.objects.every(v=>v.key.startsWith(PREFIX)), 'List scope differs');return {...r,objects:r.objects.map(o=>({...o,key:o.key.slice(PREFIX.length)}))};}};
}
async function read(bucket,k){const o=await bucket.get(k);return o?{etag:o.etag,text:await o.text()}:null;}
async function snapshot(bucket){let cursor, output={};do{const r=await bucket.list({prefix:PREFIX,...(cursor?{cursor}:{})});for(const o of r.objects){guard(o.key.startsWith(PREFIX),'Snapshot scope differs');const actual=await bucket.get(o.key);guard(actual?.etag,'Missing object');output[o.key]=actual.etag;}cursor=r.truncated?r.cursor:null;}while(cursor);return output;}
async function rpc(target,bucket,name,args={}){const response=await target.fetch(new Request(ORIGIN+'/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':UID},body:json({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),{BUCKET:bucket,PLOTPICKLE_SEPARATE_PRODUCTION_QA:'1'});const body=await response.json(),r=body.result;guard(response.ok&&r?.structuredContent&&!r.isError,r?.content?.[0]?.text??'Fixture RPC failed');return r.structuredContent;}
async function rejected(fn,part){try{await fn();}catch(e){guard(!part||String(e.message).includes(part),'Unexpected denial: '+e.message);return;}throw Error('Expected refusal missing');}
const pin=async text=>({projectId:JSON.parse(text).id,sourceRevision:JSON.parse(text).revision,ppfSha256:await sha(text)});
const originalPin=await pin(fixture.original), acceptedPin=await pin(fixture.accepted), otherPin=await pin(fixture.other);
const bytes=Uint8Array.from(atob(fixture.png),c=>c.charCodeAt(0)),imageHash=await sha(bytes);
const compareSnapshots=(a,b)=>json(Object.entries(a).sort())===json(Object.entries(b).sort());
async function verify(bucket,rawBucket,receipt){
 const raw=(n,a)=>rpc(worker,bucket,n,a);
 const original=await raw('studio_read_separate_story_intake',originalPin),script=original.creative.sections.Screenplay;
 const call=(engineTool,engineArguments={})=>rpc(qa,bucket,'qa_call_separate_production',{acceptedPin,expectedScreenplayRevision:script.revision,expectedScreenplaySha256:script.contentSha256,engineTool,engineArguments});
 const state=await call('studio_get_state'), image=await call('studio_read_first_image_draft',{...acceptedPin,expectedRevision:state.revision,id:receipt.imageId});
 const plan=await call('studio_prepare_render');
 guard(state.sourceDocument===fixture.accepted&&state.timeline?.fps===24&&state.timeline.totalFrames===72&&state.timeline.tracks.video.length===1&&state.timeline.tracks.video[0].sha256===imageHash&&state.timeline.tracks.video[0].durationFrames===72&&!state.timeline.render,'Saved 24 fps proof differs');
 guard(image.readbackVerified&&image.dataUrl==='data:image/png;base64,'+fixture.png,'Original byte readback differs');
 guard(plan.plan.fps===24&&plan.plan.totalFrames===72&&plan.plan.ppfSha256===acceptedPin.ppfSha256&&plan.plan.tracks.video[0].sha256===imageHash,'Render plan differs');
 guard(original.sourceText===fixture.original&&(await raw('studio_read_separate_story_intake',otherPin)).sourceText===fixture.other&&(await raw('studio_get_state')).sourceDocument===fixture.legacy,'Original/other/legacy changed');
 guard(script.status==='approved'&&script.contentSha256===receipt.screenplaySha256&&script.revision===receipt.screenplayRevision,'Screenplay approval changed');
 const snap=await snapshot(rawBucket);
 for(const [k,v] of Object.entries(receipt.preserved))guard(snap[k]===v,'Original storage object changed');
 return {sourcePin:acceptedPin,screenplayRevision:script.revision,approvedScreenplaySha256:script.contentSha256,originalAssetSha256:imageHash,fps:24,frames:72,proofReopened:true,actualRender:false,productionTouched:false,legacyTouched:false,originalSourceTouched:false,providerCalled:false,storageScope:PREFIX,ownerHeaderEqualityVerified:false};
}
export async function qa251Call(req,env,name,args){
 const u=new URL(req.url);guard(u.origin===ORIGIN&&u.pathname==='/mcp'&&req.method==='POST'&&req.headers.get('oai-authenticated-user-id'),'Owner-private signed-in QA required');
 guard(names.includes(name)&&args&&Object.keys(args).length===1&&args.confirmation==='RUN FICTIONAL SEPARATE PRODUCTION QA','Exact fictional confirmation required');
 const rawBucket=env?.BUCKET;guard(rawBucket?.get&&rawBucket?.put&&rawBucket?.list&&rawBucket?.delete,'Real QA R2 binding required');
 const bucket=bounded(rawBucket),existing=await read(bucket,marker);
 if(name===names[1]||existing){
  guard(existing,'No saved fictional QA proof');const record=JSON.parse(existing.text);guard(record.status==='ready','Pending QA proof: stop, no retry');
  const before=await snapshot(rawBucket), result=await verify(bucket,rawBucket,record);
  guard(compareSnapshots(before,await snapshot(rawBucket)),'Independent reopen wrote to R2');
  return {...result,conditionalR2Verified:record.conditionalR2Verified,reopenZeroWrites:true};
 }
 guard(Object.keys(await snapshot(rawBucket)).length===0,'Nonempty QA fixture namespace; stop');
 const pending=await bucket.put(marker,json({status:'pending'}),{onlyIf:{etagDoesNotMatch:'*'}});guard(pending,'Concurrent QA run; stop');
 const first=await bucket.put(probe,'first',{onlyIf:{etagDoesNotMatch:'*'}});guard(first?.etag,'Conditional initial put failed');
 guard(!await bucket.put(probe,'bad',{onlyIf:{etagDoesNotMatch:'*'}}),'R2 did not reject duplicate creation');
 guard(!await bucket.put(probe,'bad',{onlyIf:{etagMatches:'invalid-qa-etag'}}),'R2 did not reject stale ETag');
 guard((await read(bucket,probe)).text==='first','Failed writes changed bytes');
 const second=await bucket.put(probe,'second',{onlyIf:{etagMatches:first.etag}});guard(second?.etag&&(await read(bucket,probe)).text==='second','Matching ETag update not verified');
 const raw=(n,a)=>rpc(worker,bucket,n,a);
 await raw('studio_save_source_only_project',{...await pin(fixture.legacy),sourceText:fixture.legacy,expectedRevision:0,confirmed:true});
 await bucket.put('studio-controls/v1/'+UID+'/write-lock.json',json({id:'stale-legacy',at:'2020-01-01T00:00:00Z',operation:'studio_save_source_only_project'}),{onlyIf:{etagDoesNotMatch:'*'}});
 await raw('studio_save_separate_story_intake',{...originalPin,sourceText:fixture.original,confirmed:true});
 await raw('studio_save_separate_story_intake',{...otherPin,sourceText:fixture.other,confirmed:true});
 let record=await raw('studio_read_separate_story_intake',originalPin);
 for(const operation of ['stage','approve']){
  const section=record.creative.sections.Screenplay;
  record=await raw('studio_edit_separate_story_section',{...originalPin,section:'Screenplay',operation,operationId:crypto.randomUUID(),expectedWorkspaceRevision:record.creative.revision,expectedSectionRevision:section.revision,contentJson:operation==='stage'?json({text:fixture.fountain,evidenceIds:['p1','p2']}):null,contentSha256:operation==='stage'?null:section.contentSha256,reason:null,confirmed:true});
 }
 const preserved=await snapshot(rawBucket); delete preserved[PREFIX+marker];
 const script=record.creative.sections.Screenplay;
 const accept={originalPin,acceptedPin,acceptedSourceText:fixture.accepted,acceptedFdxText:fixture.fdx,expectedWorkspaceRevision:record.creative.revision,confirmed:true};
 const accepted=await rpc(qa,bucket,'qa_accept_separate_production',accept);guard(!accepted.alreadyAccepted&&!accepted.productionApproved&&!accepted.renderAttached,'Unexpected source adoption');
 const beforeReplay=await snapshot(rawBucket);
 guard((await rpc(qa,bucket,'qa_accept_separate_production',accept)).alreadyAccepted,'Exact replay not recognized');
 guard(compareSnapshots(beforeReplay,await snapshot(rawBucket)),'Replay wrote to R2');
 const call=(engineTool,engineArguments={})=>rpc(qa,bucket,'qa_call_separate_production',{acceptedPin,expectedScreenplayRevision:script.revision,expectedScreenplaySha256:script.contentSha256,engineTool,engineArguments});
 let state=await call('studio_get_state');guard(state.shots.length===0,'QA source already has shots');
 const scene=JSON.parse(fixture.accepted).sourceEvidence.screenplay.passages.find(x=>x.type==='scene-heading'),block=scene.blockNumber,miniBlock=scene.miniBlockNumber,engineShot=(block-1)*100+(miniBlock-1)*25+1;
 const media={...acceptedPin,expectedRevision:state.revision,block,miniBlock,shot:1,passageIds:[scene.id],sha256:imageHash,mime:'image/png',base64:fixture.png,label:'Fictional original',confirmed:true};
 const competing=await Promise.allSettled([call('studio_register_first_image_draft',media),call('studio_register_first_image_draft',media)]);
 const winners=competing.filter(x=>x.status==='fulfilled');guard(winners.length===1,'R2 concurrency did not yield exactly one original');
 const image=winners[0].value; state=await call('studio_get_state');guard(state.shots.length===1&&!state.shots[0].humanApprovalVerified&&state.shots[0].locked!==true&&!state.timeline.tracks.video.length,'Automatic image approval or placement');
 const assembly={...acceptedPin,expectedRevision:state.revision,block,clips:[{engineShot,sha256:imageHash,durationFrames:72}],confirmed:true};
 await rejected(()=>call('studio_assemble_block_picture',assembly));guard(!(await call('studio_get_state')).timeline.tracks.video.length,'Unlocked assembly gained footage');
 await call('studio_native_set_image_lock',{...acceptedPin,block,miniBlock,shot:1,expectedRevision:state.revision,mediaSha256:imageHash,operation:'approve-lock',reason:'',confirmed:true});
 state=await call('studio_get_state');await call('studio_assemble_block_picture',{...assembly,expectedRevision:state.revision});
 const receipt={status:'ready',conditionalR2Verified:true,imageId:image.record.id,screenplayRevision:script.revision,screenplaySha256:script.contentSha256,preserved};
 const result=await verify(bucket,rawBucket,receipt);
 const pendingRead=await read(bucket,marker);guard(pendingRead?.etag===pending.etag,'Pending proof marker changed');
 guard(await bucket.put(marker,json(receipt),{onlyIf:{etagMatches:pending.etag}}),'Proof marker finalization conflict');
 return {...result,conditionalR2Verified:true,reopenZeroWrites:false,independentReopenRequired:true};
}
