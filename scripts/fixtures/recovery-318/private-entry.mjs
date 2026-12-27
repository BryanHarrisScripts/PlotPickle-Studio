// Additional owner-private signed-in resource. The two existing QA isolates keep their own handlers and keys.
import previous from './qa-film-317-entry.mjs';
import engine from './film318/studio.mjs';
import {createProductionNativeWorker} from './film318/native/production-native-worker.mjs';
import {inspect,placements,prepareStep} from './q318/fixture-steps.mjs';
import {attach,checkedJoin} from './q318/segment-check.mjs';
import {data,segments,encoded,panel,tools,version,homeUri,threadUri} from './qa-recovery-generated.mjs';
const native=createProductionNativeWorker(engine,panel),title='PlotPickle 3.0.18 · Private recovery QA';
const check=(ok,msg='Only the 113-picture fictional QA source is available.')=>{if(!ok)throw Error(msg)};
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const string=JSON.stringify;
const json=v=>Response.json(v,{headers:{'Cache-Control':'private, no-store'}});
const result=(id,r)=>json({jsonrpc:'2.0',id,result:r});
const ok=v=>({resultType:'complete',cacheScope:'private',ttlMs:0,content:[{type:'text',text:'Owner-private fictional QA.'}],structuredContent:v});
const fail=e=>({resultType:'complete',cacheScope:'private',ttlMs:0,isError:true,content:[{type:'text',text:String(e.message||'Private test unavailable').slice(0,360)}]});
const exact=(a,keys)=>check(a&&Object.keys(a).sort().join(',')===keys.slice().sort().join(','));
const assertPin=a=>{for(const [k,v] of Object.entries(data.plan.pin))check(a[k]===v,'Exact private source pin required')};
async function isolate(storage,uid){
 check(storage&&uid,'Sign in to the owner-private QA app.');
 const prefix='qa-fictional-318/distinct-v1/'+await hash(new TextEncoder().encode(uid))+'/';
 const key=k=>{check(typeof k==='string'&&!k.includes('..')&&!k.startsWith('/')&&!k.includes('\\'));return prefix+k};
 return {get:(k,o)=>storage.get(key(k),o),head:(k,o)=>storage.head(key(k),o),put:(k,b,o)=>storage.put(key(k),b,o),
  delete:k=>{check(k==='studio-controls/v1/'+encodeURIComponent(uid)+'/write-lock.json');return storage.delete(key(k))},
  async list(options={}){
   const p=await storage.list({...options,prefix:key(options.prefix||'')});
   // The storage service's properties can be non-enumerable.
   return {truncated:p.truncated,cursor:p.cursor,objects:p.objects.map(o=>{
    check(o.key.startsWith(prefix));return {key:o.key.slice(prefix.length),etag:o.etag,version:o.version,size:o.size,uploaded:o.uploaded};
   })};
  }
 };
}
async function worker(req,env,uid,id){
 const scoped={BUCKET:await isolate(env.BUCKET,uid),PLOTPICKLE_STORYBOARD_VERTICALS:'1'};
 return async(name,args={})=>{
  const request=new Request(new URL('/mcp',req.url),{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},
   body:string({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})});
  const r=await native.fetch(request,scoped),v=await r.json();
  check(r.ok&&v.result&&!v.result.isError&&v.result.structuredContent,v.result?.content?.[0]?.text||v.error?.message||'Fictional operation not verified');
  return v.result.structuredContent;
 };
}
const names=new Set(tools.map(t=>t.name));
async function scope(name,a,call){
 const command=name.slice(6);
 if(command==='prepare_step'){
  exact(a,['confirmed','batchId','next']);check(a.confirmed===true&&typeof a.batchId==='string'&&a.batchId.length<=64&&Number.isInteger(a.next)&&a.next>=-1&&a.next<=113);
  return prepareStep(call,data,a);
 }
 if(command==='review_fixture'){
  exact(a,[]);const s=await call('studio_get_state'),v=inspect(data,s);
  if(v.phase==='scene'||v.phase==='complete')v.progress=await call('studio_find_scene_save',v.scope);
  return v;
 }
 if(command==='review_scene'||command==='approve_scene'){
  const write=command==='approve_scene';exact(a,write?['planId','confirmed']:[]);
  const s=await call('studio_get_state'),payload=placements(data,s);
  check(payload.expectedRevision===44&&payload.expectedTimelineRevision===2&&payload.clips.length===112&&payload.audio.length===37);
  const p=await call('studio_plan_scene_save',payload);
  check(p.totalFrames===12600&&p.priorPictureFrames===112&&p.originalsVerificationPending===true);
  if(!write)return p;
  check(a.planId===p.planId&&a.confirmed===true,'Review and approve only this exact selection');
  return call('studio_authorize_scene_save',{...payload,planId:p.planId,confirmed:true});
 }
 if(command==='attach_checked'){
  exact(a,['confirmed','index']);check(a.confirmed===true&&Number.isInteger(a.index)&&a.index>=1&&a.index<=7);
  return attach(call,data,segments,encoded[a.index-1],a.index);
 }
 if(command==='check_join'){exact(a,[]);return checkedJoin(call,data,segments);}
 if(['advance_scene_save','finish_scene_save','scene_save_status'].includes(command)){
  assertPin(a);check(a.expectedRevision===44&&a.expectedTimelineRevision===2);
 }
 if(/^(find_scene_save|native_workspace|native_reference_catalog|plan_film_segment|read_film_segment|prepare_film_join|film_progress|check_continue_film_picture|preview_storage_checkpoint|create_storage_checkpoint)$/.test(command))assertPin(a);
 if(command==='create_storage_checkpoint')check(a.confirmed===true,'Explicit metadata checkpoint confirmation required');
 // No pass-through import, story creation, media upload, loose action, lock repair, provider or real project tool.
 return call('studio_'+command,a);
}
const modes={availableDisplayModes:['inline','fullscreen'],preferredDisplayMode:'fullscreen'};
const meta={ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[]}},'openai/widgetCSP':{connect_domains:[],resource_domains:[]}};
const origin='https://plotpickle-native-qa.avairis.chatgpt.site';
const threadMeta={...meta,ui:{...meta.ui,...modes,domain:origin},'openai/ui':modes,'openai/widgetDomain':origin};
const launch=thread=>({name:thread?'open_large_film_qa_thread':'open_large_film_qa',title,
 description:'Open private fictional recovery test. Launch does not write or run media tools.',
 inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},
 _meta:thread?{ui:{resourceUri:threadUri,visibility:['model','app'],entrypoints:[{type:'thread'}]},'ui/resourceUri':threadUri,
 'openai/outputTemplate':threadUri,'openai/ui':{entrypoints:[{type:'thread'}]}}:{ui:{resourceUri:homeUri,visibility:['app']},'openai/ui':{entrypoints:[{type:'global'}]}}});
export default {async fetch(req,env,ctx){
 const old=()=>previous.fetch(req,env,ctx),url=new URL(req.url);
 if(req.method!=='POST'||url.pathname!=='/mcp')return old();
 let q;try{q=await req.clone().json()}catch{return old()}
 if(q?.jsonrpc!=='2.0')return old();
 const {method,id,params:p={}}=q,uid=req.headers.get('oai-authenticated-user-id'),from=req.headers.get('origin');
 const isCall=method==='tools/call'&&(p.name?.startsWith('qa318_')||['open_large_film_qa','open_large_film_qa_thread'].includes(p.name));
 const isRead=method==='resources/read'&&[homeUri,threadUri].includes(p.uri);
 if((isCall||isRead)&&(!uid||from&&from!==url.origin&&from!=='https://chatgpt.com'))return result(id,fail(Error('Owner sign-in and private ChatGPT origin required')));
 if(isCall)try{
  const a=p.arguments??{};
  if(p.name.startsWith('open_')){exact(a,[]);return result(id,ok({qaVersion:version,fictionalOnly:true,readOnly:true,projectId:data.plan.pin.projectId}))}
  check(names.has(p.name),'Unadvertised QA action denied');
  const begin=Date.now(),out=await scope(p.name,a,await worker(req,env,uid,id));
  return result(id,ok({...out,qa318HostMs:Date.now()-begin}));
 }catch(e){return result(id,fail(e))}
 if(isRead)return result(id,{resultType:'complete',cacheScope:'private',ttlMs:0,contents:[{uri:p.uri,mimeType:'text/html;profile=mcp-app',text:panel,_meta:p.uri===threadUri?threadMeta:meta}]});
 if(!['tools/list','resources/list','initialize','server/discover'].includes(method))return old();
 const base=await old(),v=await base.clone().json(),r=v.result;
 if(!r)return base;
 if(r.serverInfo)r.serverInfo.version=version;
 if(r._meta?.['io.modelcontextprotocol/serverInfo'])r._meta['io.modelcontextprotocol/serverInfo'].version=version;
 if(r.tools)r.tools.push(launch(false),launch(true),...tools);
 if(r.resources)r.resources.push({name:'recovery-private-global',title,uri:homeUri,mimeType:'text/html;profile=mcp-app',_meta:meta},
  {name:'recovery-private-thread',title,uri:threadUri,mimeType:'text/html;profile=mcp-app',_meta:threadMeta});
 return json(v);
}};
