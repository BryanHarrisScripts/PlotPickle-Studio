// Existing owner-private QA Site: a second synthetic scope. 8:45 Paper Film remains untouched.
import previous from './qa-film-316-entry.mjs';
import engine from './film317/studio.mjs';
import {createProductionNativeWorker} from './film317/native/production-native-worker.mjs';
import {prepareFixtureStep,fixtureStatus,verifyFixturePlan} from './qa-longfilm-controller.mjs';
import {fixture as f,segmentBytes,panel,tools,version,homeUri,threadUri} from './qa-longfilm-generated.mjs';
const native=createProductionNativeWorker(engine,panel),title='PlotPickle Private 30-minute QA';
const check=(ok,msg='Only exact private synthetic 30-minute QA is permitted.')=>{if(!ok)throw Error(msg)};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const enc=new TextEncoder();
const json=v=>Response.json(v,{headers:{'Cache-Control':'private, no-store'}});
const result=(id,r)=>json({jsonrpc:'2.0',id,result:r});
const ok=v=>({resultType:'complete',cacheScope:'private',ttlMs:0,content:[{type:'text',text:'Owner-private synthetic 30-minute check completed.'}],structuredContent:v});
const fail=e=>({resultType:'complete',cacheScope:'private',ttlMs:0,isError:true,content:[{type:'text',text:String(e.message||'Private QA unavailable').slice(0,400)}]});
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const only=(a,keys)=>check(Object.keys(a).sort().join(',')===keys.slice().sort().join(','));
const checkPin=a=>{for(const [k,v] of Object.entries(f.pin))check(a[k]===v,'Exact fictional source pin required.')};
async function scopedBucket(storage,uid){
 check(storage&&uid,'Sign in to the existing owner-private app.');
 const prefix='qa-fictional-317/longfilm-v1/'+await sha(enc.encode(uid))+'/';
 const key=k=>{check(typeof k==='string'&&!k.includes('..')&&!k.startsWith('/')&&!k.includes('\\'));return prefix+k};
 return {get:(k,o)=>storage.get(key(k),o),head:(k,o)=>storage.head(key(k),o),put:(k,b,o)=>storage.put(key(k),b,o),
  delete:k=>{check(k==='studio-controls/v1/'+encodeURIComponent(uid)+'/write-lock.json');return storage.delete(key(k))},
  async list(options={}){const p=await storage.list({...options,prefix:key(options.prefix||'')});return {...p,objects:p.objects.map(o=>{check(o.key.startsWith(prefix));return {...o,key:o.key.slice(prefix.length)}})}}
 }
}
async function original(req,env,uid,id){
 const isolated={BUCKET:await scopedBucket(env.BUCKET,uid),PLOTPICKLE_STORYBOARD_VERTICALS:'1'};
 return async(name,args={})=>{
  const q=new Request(new URL('/mcp',req.url),{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})});
  const r=await native.fetch(q,isolated),v=await r.json();
  check(r.ok&&v.result&&!v.result.isError&&v.result.structuredContent,v.result?.content?.[0]?.text||v.error?.message||'Native fictional operation not verified.');
  return v.result.structuredContent;
 };
}
const calls=new Set(tools.map(t=>t.name));
async function scope(name,a,call){
 check(a&&typeof a==='object'&&!Array.isArray(a));
 if(name==='qa317_prepare_fixture_step'){only(a,['confirmed']);return prepareFixtureStep(call,f,a.confirmed)}
 if(name==='qa317_review_fixture'){only(a,[]);return fixtureStatus(call,f)}
 if(name==='qa317_verify_fixture_plan'){
  only(a,[]);const x=await verifyFixturePlan(call,f);
  return {pin:x.pin,totalFrames:x.plan.totalFrames,segments:x.plan.segments.map(s=>({index:s.index,frames:s.frames,segmentFingerprint:s.segmentFingerprint,attached:s.status.startsWith('attached')})),complete:x.plan.complete,joinVerified:false};
 }
 if(name==='qa317_attach_fixture_segment'){
  only(a,['index','confirmed']);check(a.confirmed===true&&Number.isInteger(a.index)&&a.index>=1&&a.index<=24);
  const s=await fixtureStatus(call,f);check(s.done&&s.frames===43200,'Complete exact fictional timeline first.');
  const plan=await call('studio_prepare_render');check(plan.fingerprint===f.parentFingerprint,'Exact parent fingerprint differs. Do not reuse old segment.');
  const row=f.segments[a.index-1],base64=segmentBytes[a.index-1];check(typeof base64==='string');
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  check(bytes.length===row.bytes&&await sha(bytes)===row.sha256&&row.decodeEvidence.fingerprint===row.segmentFingerprint,'Stored synthetic original differs.');
  const pin={...f.pin,expectedTimelineRevision:plan.plan.timelineRevision,fingerprint:plan.fingerprint,seconds:75,index:a.index};
  const r=await call('studio_attach_film_segment',{...pin,segmentFingerprint:row.segmentFingerprint,sha256:row.sha256,base64,decodeEvidence:row.decodeEvidence});
  check(r.originalBytesVerified===true,'Native attachment not verified.');
  let offset=0;while(offset<bytes.length){
   const length=Math.min(262144,bytes.length-offset),v=await call('studio_read_film_segment',{...pin,offset,length});
   const piece=Uint8Array.from(atob(v.base64),c=>c.charCodeAt(0));check(piece.length===length&&await sha(piece)===v.rangeSha256&&await sha(piece)===await sha(bytes.subarray(offset,offset+length)),'Native bounded range differs');offset+=length;
  }
  return {index:a.index,sha256:row.sha256,bytes:bytes.length,originalBytesVerified:true,rangeReadbackVerified:true,frames:1800,nativePpfModified:false};
 }
 const n=name.slice(6);
 if(/film_segment|prepare_film_join|film_progress|native_workspace|native_reference_catalog|preview_storage_checkpoint|create_storage_checkpoint/.test(n))checkPin(a);
 // Only safe read surfaces or explicitly confirmed private checkpoint tool are advertised.
 return call('studio_'+n,a);
}
const modes={availableDisplayModes:['inline','fullscreen'],preferredDisplayMode:'fullscreen'};
const meta={ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[]}},'openai/widgetCSP':{connect_domains:[],resource_domains:[]}};
const threadMeta={...meta,ui:{...meta.ui,...modes,domain:'https://plotpickle-native-qa.avairis.chatgpt.site'},'openai/ui':modes,'openai/widgetDomain':'https://plotpickle-native-qa.avairis.chatgpt.site'};
const entry=(thread)=>({name:thread?'open_longfilm_qa_thread':'open_longfilm_qa',title,description:'Open exact isolated 30-minute synthetic QA; no real stories or writes on launch.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:thread?{ui:{resourceUri:threadUri,visibility:['model','app'],entrypoints:[{type:'thread'}]},'ui/resourceUri':threadUri,'openai/outputTemplate':threadUri,'openai/ui':{entrypoints:[{type:'thread'}]}}:{ui:{resourceUri:homeUri,visibility:['app']},'openai/ui':{entrypoints:[{type:'global'}]}}});
export default {async fetch(req,env,ctx){
 const old=()=>previous.fetch(req,env,ctx);if(req.method!=='POST'||new URL(req.url).pathname!=='/mcp')return old();
 let q;try{q=await req.clone().json()}catch{return old()};if(q?.jsonrpc!=='2.0')return old();
 const {method,id,params:p={}}=q,uid=req.headers.get('oai-authenticated-user-id');
 if(method==='tools/call'&&['open_longfilm_qa','open_longfilm_qa_thread'].includes(p.name)){if(!exact(p.arguments??{},{}))return json({jsonrpc:'2.0',id,error:{code:-32602,message:'No launch arguments allowed'}});return result(id,ok({qaVersion:version,fictionalOnly:true,readOnly:true,projectId:f.pin.projectId}));}
 if(method==='tools/call'&&(calls.has(p.name)||p.name?.startsWith('qa317_'))){try{check(calls.has(p.name),'Unadvertised fictional tool denied.');return result(id,ok(await scope(p.name,p.arguments??{},await original(req,env,uid,id))))}catch(e){return result(id,fail(e))}}
 if(method==='resources/read'&&[homeUri,threadUri].includes(p.uri))return result(id,{resultType:'complete',cacheScope:'private',ttlMs:0,contents:[{uri:p.uri,mimeType:'text/html;profile=mcp-app',text:panel,_meta:p.uri===threadUri?threadMeta:meta}]});
 if(!['tools/list','resources/list','initialize','server/discover'].includes(method))return old();
 const base=await old(),v=await base.clone().json(),r=v.result;if(!r)return base;
 if(r.serverInfo)r.serverInfo.version=version;if(r._meta?.['io.modelcontextprotocol/serverInfo'])r._meta['io.modelcontextprotocol/serverInfo'].version=version;
 if(r.tools)r.tools.push(entry(false),entry(true),...tools);
 if(r.resources)r.resources.push({name:'longfilm-private-global',title,uri:homeUri,mimeType:'text/html;profile=mcp-app',_meta:meta},{name:'longfilm-private-thread',title,uri:threadUri,mimeType:'text/html;profile=mcp-app',_meta:threadMeta});
 return json(v);
}};
