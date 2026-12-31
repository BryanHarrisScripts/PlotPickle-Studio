// Private QA-only hosted Worker adapter for one explicitly configured fictional
// account/project. Deliberately not imported/registered by production-native-worker;
// no provider, renderer, active legacy project switch or real story access.
import {verifyApprovedFountainProjection} from '../../../web-components/native-studio/separate-production-fountain.mjs';
const encode=new TextEncoder();
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encode.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fictional=x=>typeof x==='string'&&/^fictional-[a-z0-9-]{1,100}$/.test(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
const canonical=x=>JSON.stringify(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
const pinKeys=['projectId','sourceRevision','ppfSha256'];
const validPin=p=>exact(p,pinKeys)&&fictional(p.projectId)&&int(p.sourceRevision)&&hex(p.ppfSha256);
const same=(a,b)=>a?.projectId===b.projectId&&a.sourceRevision===b.sourceRevision&&a.ppfSha256===b.ppfSha256;
const writes=new Set(['studio_register_first_image_draft','studio_native_set_image_lock','studio_assemble_block_picture']);
const allowed=new Set(['studio_get_state','studio_native_workspace','studio_read_first_image_draft','studio_check_block_picture','studio_prepare_render',...writes]);
const bindingSchema='plotpickle.separate-production-qa.v2';
const qaPrefix=async(uid,projectId)=>'studio-separate-production-qa/v1/'+encodeURIComponent(uid)+'/'+await sha(projectId)+'/';
export async function privateProductionBucket(bucket,uid,projectId){
 if(!fictional(uid)||!fictional(projectId))throw Error('Configured fictional QA scope required');
 const prefix=await qaPrefix(uid,projectId)+'engine/';
 const families=['studio/v1/','studio-controls/v1/'].map(x=>x+encodeURIComponent(uid)+'/');
 const key=k=>{
  if(typeof k!=='string'||!families.some(x=>k.startsWith(x))||/\.\.|\\|[\x00-\x1f]/.test(k))throw Error('Unexpected engine storage namespace');
  return prefix+k;
 };
 return Object.freeze({
  get:k=>bucket.get(key(k)),
  put:(k,value,options)=>bucket.put(key(k),value,options),
  delete:k=>bucket.delete(key(k)),
  async list(options){
   if(!options?.prefix)throw Error('Unscoped engine list forbidden');
   const r=await bucket.list({...options,prefix:key(options.prefix)});
   if(!Array.isArray(r?.objects)||r.objects.some(x=>!x.key.startsWith(prefix)))throw Error('Unexpected engine list result');
   return {...r,objects:r.objects.map(x=>({...x,key:x.key.slice(prefix.length)}))};
  }
 });
}
const result=(id,data)=>Response.json({jsonrpc:'2.0',id,result:{structuredContent:data,content:[{type:'text',text:'Private fictional production QA only. No provider, render job or legacy project changes.'}]}});
const fail=(id,message)=>Response.json({jsonrpc:'2.0',id,result:{isError:true,content:[{type:'text',text:message}]}});
export function createPrivateSeparateProductionQaWorker(worker,{qaOwnerId,qaProjectId,qaOrigin}={}){
 if(!fictional(qaOwnerId)||!fictional(qaProjectId)||typeof qaOrigin!=='string'||new URL(qaOrigin).origin!==qaOrigin||!qaOrigin.startsWith('https://')||typeof worker?.fetch!=='function')throw Error('Exact configured private fictional QA boundary required');
 return Object.freeze({async fetch(request,env){
  let id=null;
  try{
   const url=new URL(request.url),uid=request.headers.get('oai-authenticated-user-id'),bucket=env?.BUCKET;
   if(url.origin!==qaOrigin||url.pathname!=='/mcp'||request.method!=='POST'||env?.PLOTPICKLE_SEPARATE_PRODUCTION_QA!=='1'||uid!==qaOwnerId||!bucket?.get||!bucket?.put||!bucket?.list||!bucket?.delete)throw Error('Private fictional QA authentication/binding required');
   const text=await request.text();if(encode.encode(text).length>12*1024*1024)throw Error('QA request exceeds bounded capacity');
   const q=JSON.parse(text);id=q.id??null;
   if(q.jsonrpc!=='2.0'||q.method!=='tools/call'||!exact(q.params,['name','arguments'])||!['qa_accept_separate_production','qa_call_separate_production'].includes(q.params.name))throw Error('Unexpected private QA operation');
   const args=q.params.arguments;
   const prefix=await qaPrefix(uid,qaProjectId),key=prefix+'binding.json';
   const isolated=Object.freeze({BUCKET:await privateProductionBucket(bucket,uid,qaProjectId)});
   // Trust only the host-authenticated header already checked above. No caller-supplied
   // account, worker URLs, environment bindings, key prefixes or provider secrets.
   const raw=async(e,name,data={})=>{
    const r=await worker.fetch(new Request(qaOrigin+'/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:canonical({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:data}})}),e);
    const body=await r.json(),v=body?.result;
    if(!r.ok||!v?.structuredContent||v.isError)throw Error(v?.content?.[0]?.text??'Original scoped engine operation not verified');
    return v.structuredContent;
   };
   const validateOriginal=async b=>{
    const original=await raw({BUCKET:bucket},'studio_read_separate_story_intake',b.originalPin),script=original.creative?.sections?.Screenplay;
    if(!original.readbackVerified||!same(original.story,b.originalPin)||script?.status!=='approved'||script.approved?.revision!==script.revision||script.revision!==b.creativeScreenplayRevision||script.approved?.contentSha256!==script.contentSha256||script.contentSha256!==b.creativeScreenplaySha256)throw Error('Accepted separate screenplay revision changed; QA production is stale');
    const representation=await verifyApprovedFountainProjection(script.content.text,JSON.parse(b.acceptedSourceText),b.acceptedFdxText);
    if(canonical(representation)!==canonical(b.representation))throw Error('Approved production projection changed');
    return original;
   };
   const readBinding=async()=>{
    const object=await bucket.get(key);
    if(!object?.etag)return null;
    const b=await object.json();
    if(!exact(b,['schema','state','uid','originalPin','workspaceRevision','creativeScreenplayRevision','creativeScreenplaySha256','acceptedPin','acceptedSourceText','acceptedFdxText','representation'])||b.schema!==bindingSchema||!['pending','ready'].includes(b.state)||b.uid!==uid||!validPin(b.originalPin)||!validPin(b.acceptedPin)||b.originalPin.projectId!==qaProjectId||b.acceptedPin.projectId!==qaProjectId||!int(b.workspaceRevision)||!int(b.creativeScreenplayRevision)||!hex(b.creativeScreenplaySha256)||typeof b.acceptedSourceText!=='string'||typeof b.acceptedFdxText!=='string'||await sha(b.acceptedSourceText)!==b.acceptedPin.ppfSha256||await sha(b.acceptedFdxText)!==b.representation?.fdxSha256)throw Error('QA production binding invalid; no retry or fallback');
    return {b,etag:object.etag};
   };
   const verifyState=async b=>{
    await validateOriginal(b);
    const state=await raw(isolated,'studio_get_state');
    if(!state.project||state.project.id!==b.acceptedPin.projectId||state.project.sourceRevision!==b.acceptedPin.sourceRevision||state.project.ppfSha256!==b.acceptedPin.ppfSha256||state.sourceDocument!==b.acceptedSourceText||state.timeline?.fps!==24)throw Error('Exact isolated QA engine state not reopened');
    return state;
   };
   if(q.params.name==='qa_accept_separate_production'){
    if(!exact(args,['originalPin','expectedWorkspaceRevision','acceptedPin','acceptedSourceText','acceptedFdxText','confirmed'])||args.confirmed!==true||!validPin(args.originalPin)||!validPin(args.acceptedPin)||args.originalPin.projectId!==qaProjectId||args.acceptedPin.projectId!==qaProjectId||!int(args.expectedWorkspaceRevision)||typeof args.acceptedSourceText!=='string'||encode.encode(args.acceptedSourceText).length>2000000||typeof args.acceptedFdxText!=='string'||encode.encode(args.acceptedFdxText).length>2000000)throw Error('Explicit exact fictional production-source acceptance required');
    const {originalPin,acceptedPin,acceptedSourceText,acceptedFdxText,expectedWorkspaceRevision}=args,doc=JSON.parse(acceptedSourceText);
    if(doc.id!==qaProjectId||doc.revision!==acceptedPin.sourceRevision||acceptedPin.sourceRevision<=originalPin.sourceRevision||await sha(acceptedSourceText)!==acceptedPin.ppfSha256)throw Error('Accepted production source pin differs');
    const original=await raw({BUCKET:bucket},'studio_read_separate_story_intake',originalPin);
    const script=original.creative?.sections?.Screenplay;
    if(!original.readbackVerified||!same(original.story,originalPin)||script?.status!=='approved'||script.approved?.revision!==script.revision||script.approved?.contentSha256!==script.contentSha256||typeof script.content?.text!=='string')throw Error('Exact reviewed fictional screenplay and separate workspace revision required');
    const representation=await verifyApprovedFountainProjection(script.content.text,doc,acceptedFdxText);
    const binding={schema:bindingSchema,state:'pending',uid,originalPin,workspaceRevision:expectedWorkspaceRevision,creativeScreenplayRevision:script.revision,creativeScreenplaySha256:script.contentSha256,acceptedPin,acceptedSourceText,acceptedFdxText,representation};
    const old=await readBinding();
    if(old){
     if(old.b.state!=='ready')throw Error('QA initialization unresolved; no automatic retry');
     if(canonical({...old.b,state:'pending'})!==canonical({...binding,workspaceRevision:old.b.workspaceRevision}))throw Error('Production binding already differs; no overwrite');
     const state=await verifyState(old.b);
     return result(id,{pin:acceptedPin,acceptedWorkspaceRevision:old.b.workspaceRevision,screenplayRevision:script.revision,screenplaySha256:script.contentSha256,engineRevision:state.revision,alreadyAccepted:true,representation,productionApproved:false,renderAttached:false});
    }
    if(original.creative.revision!==expectedWorkspaceRevision)throw Error('Initial acceptance workspace revision changed');
    const stored=await bucket.put(key,canonical(binding),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
    if(!stored)throw Error('Concurrent production acceptance; reopen');
    const pending=await readBinding();
    if(!pending||canonical(pending.b)!==canonical(binding))throw Error('QA acceptance pending readback differs');
    // The original engine alone creates its source-only state. If any operation
    // fails after pending, leave pending intact and deny automatic recovery.
    const initial=await raw(isolated,'studio_get_state');
    if(initial.project||initial.revision!==0)throw Error('QA production engine namespace not empty');
    await validateOriginal(binding);
    await raw(isolated,'studio_save_source_only_project',{...acceptedPin,expectedRevision:0,sourceText:acceptedSourceText,confirmed:true});
    const state=await verifyState(binding),ready={...binding,state:'ready'};
    if(!await bucket.put(key,canonical(ready),{onlyIf:{etagMatches:pending.etag},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}}))throw Error('QA acceptance finalization changed; no automatic retry');
    const final=await readBinding();
    if(!final||canonical(final.b)!==canonical(ready))throw Error('QA production binding readback differs');
    return result(id,{pin:acceptedPin,acceptedWorkspaceRevision:expectedWorkspaceRevision,screenplayRevision:script.revision,screenplaySha256:script.contentSha256,engineRevision:state.revision,alreadyAccepted:false,representation,productionApproved:false,renderAttached:false});
   }
   if(!exact(args,['acceptedPin','expectedScreenplayRevision','expectedScreenplaySha256','engineTool','engineArguments'])||!validPin(args.acceptedPin)||args.acceptedPin.projectId!==qaProjectId||!int(args.expectedScreenplayRevision)||!hex(args.expectedScreenplaySha256)||!allowed.has(args.engineTool)||!args.engineArguments||typeof args.engineArguments!=='object'||Array.isArray(args.engineArguments))throw Error('Stale pin or unauthorized fictional operation');
   const opened=await readBinding();
   if(!opened||opened.b.state!=='ready'||!same(opened.b.acceptedPin,args.acceptedPin)||opened.b.creativeScreenplayRevision!==args.expectedScreenplayRevision||opened.b.creativeScreenplaySha256!==args.expectedScreenplaySha256)throw Error('Exact ready QA production binding required');
   const before=await verifyState(opened.b),p=args.engineArguments,n=args.engineTool;
   if(writes.has(n)&&(!same(p,opened.b.acceptedPin)||p.expectedRevision!==before.revision||p.confirmed!==true))throw Error('Exact current revision and explicit synthetic confirmation required');
   if(n==='studio_register_first_image_draft'&&before.shots.some(s=>s.address?.block===p.block&&s.address?.miniBlock===p.miniBlock&&s.address?.shot===p.shot))throw Error('Address already registered; reopen exact original instead of overwrite');
   if(n==='studio_native_set_image_lock'&&p.operation!=='approve-lock')throw Error('Only explicit fictional approve-lock allowed');
   if(Object.hasOwn(p,'projectId')&&!same(p,opened.b.acceptedPin))throw Error('Operation source pin differs');
   const returned=await raw(isolated,n,p);
   const fresh=await readBinding();
   if(!fresh||fresh.etag!==opened.etag||canonical(fresh.b)!==canonical(opened.b))throw Error('QA binding changed during operation');
   await verifyState(opened.b);
   return result(id,returned);
  }catch(error){return fail(id,error?.message||'Private QA operation unavailable');}
 }});
}
