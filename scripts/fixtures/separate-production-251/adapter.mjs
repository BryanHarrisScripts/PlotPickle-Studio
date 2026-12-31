// Fictional offline proof only; not registered, packaged or deployable.
// Reuse original engine storage/guards via a capability-limited namespace.
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canonical=x=>JSON.stringify(x);
const own=(x,k)=>Object.hasOwn(x,k);
const same=(a,b)=>a.projectId===b.projectId&&a.sourceRevision===b.sourceRevision&&a.ppfSha256===b.ppfSha256;
const allowed=new Set(['studio_get_state','studio_native_workspace','studio_register_first_image_draft','studio_read_first_image_draft','studio_native_set_image_lock','studio_check_block_picture','studio_assemble_block_picture','studio_prepare_render']);
const writes=new Set(['studio_register_first_image_draft','studio_native_set_image_lock','studio_assemble_block_picture']);
export const proofPrefix=(uid,id)=>'studio-separate-production-proof/v1/'+encodeURIComponent(uid)+'/'+sha(id)+'/';
export function isolatedBucket(bucket,uid,projectId){
 if(!/^fictional-[a-z0-9-]+$/.test(uid)||!/^fictional-[a-z0-9-]+$/.test(projectId))throw Error('Fictional fixture only');
 const base=proofPrefix(uid,projectId)+'engine/';
 const families=['studio/v1/','studio-controls/v1/'].map(x=>x+encodeURIComponent(uid)+'/');
 const map=key=>{
  if(typeof key!=='string'||!families.some(x=>key.startsWith(x))||/\.\.|\\|[\x00-\x1f]/.test(key))throw Error('Unexpected engine storage namespace');
  return base+key;
 };
 return Object.freeze({
  get:k=>bucket.get(map(k)),
  put:(k,value,options)=>bucket.put(map(k),value,options),
  delete:k=>bucket.delete(map(k)),
  async list(options){
   if(!options?.prefix)throw Error('Unscoped engine list forbidden');
   const r=await bucket.list({...options,prefix:map(options.prefix)});
   if(!Array.isArray(r?.objects)||r.objects.some(x=>!x.key.startsWith(base)))throw Error('Unexpected engine list result');
   return {...r,objects:r.objects.map(x=>({...x,key:x.key.slice(base.length)}))};
  }
 });
}
export async function fictionalProductionAdapter({worker,bucket,uid,originalPin,expectedWorkspaceRevision,acceptedSourceText,acceptedPin,confirmed}){
 if(confirmed!==true||!/^fictional-[a-z0-9-]+$/.test(uid)||!/^fictional-[a-z0-9-]+$/.test(originalPin?.projectId??'')||acceptedPin?.projectId!==originalPin.projectId)throw Error('Explicit fictional production-source acceptance required');
 const doc=JSON.parse(acceptedSourceText);
 if(doc.id!==acceptedPin.projectId||doc.revision!==acceptedPin.sourceRevision||sha(acceptedSourceText)!==acceptedPin.ppfSha256||acceptedPin.sourceRevision<=originalPin.sourceRevision)throw Error('Accepted production source pin differs');
 const raw=async(env,name,args={})=>{
  const r=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env);
  const body=await r.json(),result=body?.result;
  if(!result?.structuredContent||result.isError)throw Error(result?.content?.[0]?.text??'Engine operation not verified');
  return result.structuredContent;
 };
 const original=await raw({BUCKET:bucket},'studio_read_separate_story_intake',originalPin);
 const script=original.creative?.sections?.Screenplay;
 if(!original.readbackVerified||!same(original.story,originalPin)||original.creative.revision!==expectedWorkspaceRevision||script?.status!=='approved'||script.approved?.revision!==script.revision||script.approved?.contentSha256!==script.contentSha256||doc.sourceEvidence?.screenplay?.passages?.map(x=>x.text).join('\n')!==script.content?.text)throw Error('Exact reviewed fictional screenplay and separate workspace revision required');
 const binding={schema:'plotpickle.fictional-production-proof.v1',uid,originalPin,workspaceRevision:expectedWorkspaceRevision,creativeScreenplaySha256:script.contentSha256,acceptedPin,acceptedSourceText};
 const key=proofPrefix(uid,originalPin.projectId)+'binding.json';
 const initial=await bucket.get(key);
 if(initial&&canonical(await initial.json())!==canonical(binding))throw Error('Production binding already differs; no overwrite');
 const env=Object.freeze({BUCKET:isolatedBucket(bucket,uid,originalPin.projectId)});
 if(!initial){
  const stored=await bucket.put(key,canonical(binding),{onlyIf:{etagDoesNotMatch:'*'}});
  if(!stored)throw Error('Concurrent production acceptance; reopen');
  const readback=await bucket.get(key);
  if(!readback||canonical(await readback.json())!==canonical(binding))throw Error('Production acceptance readback differs');
  // Original existing engine import on the new, namespaced EMPTY state only.
  await raw(env,'studio_save_source_only_project',{...acceptedPin,expectedRevision:0,sourceText:acceptedSourceText,confirmed:true});
 }
 const verify=async()=>{
  const current=await bucket.get(key);
  if(!current||canonical(await current.json())!==canonical(binding))throw Error('Production binding changed');
  // Guard the accepted creative revision too: a later creative save does not silently change the production source.
  const now=await raw({BUCKET:bucket},'studio_read_separate_story_intake',originalPin);
  if(now.creative.revision!==expectedWorkspaceRevision||now.creative.sections.Screenplay.contentSha256!==binding.creativeScreenplaySha256)throw Error('Accepted creative workspace changed; production proof stale');
  const state=await raw(env,'studio_get_state');
  if(!state.project||state.project.id!==acceptedPin.projectId||state.project.sourceRevision!==acceptedPin.sourceRevision||state.project.ppfSha256!==acceptedPin.ppfSha256||state.sourceDocument!==acceptedSourceText||state.timeline?.fps!==24)throw Error('Exact isolated production state could not reopen');
  return state;
 };
 await verify();
 return Object.freeze({
  async invoke(pin,name,args={}){
   if(!same(pin,acceptedPin)||!allowed.has(name))throw Error('Stale pin or unauthorized fictional operation');
   const before=await verify();
   if(writes.has(name)&&(!same(args,acceptedPin)||args.expectedRevision!==before.revision||args.confirmed!==true))throw Error('Exact current revision and explicit synthetic confirmation required');
   if(name==='studio_register_first_image_draft'&&before.shots.some(s=>s.address?.block===args.block&&s.address?.miniBlock===args.miniBlock&&s.address?.shot===args.shot))throw Error('Address already registered; reopen exact original instead of overwrite');
   if(name==='studio_native_set_image_lock'&&args.operation!=='approve-lock')throw Error('Only explicit fictional approve-lock allowed');
   if(own(args,'projectId')&&!same(args,acceptedPin))throw Error('Operation source pin differs');
   const out=await raw(env,name,args);
   await verify();return out;
  }
 });
}
