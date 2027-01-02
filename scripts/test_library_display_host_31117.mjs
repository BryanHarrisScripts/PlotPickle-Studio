import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script} from 'node:vm';
import {libraryDisplayTools} from '../web-components/native-studio/library-display-preferences.mjs';
const root=resolve(process.argv[2]||process.env.PLOTPICKLE_QA_HOST||'dist/trial');
const load=p=>import(pathToFileURL(resolve(root,p)));
const {createProductionNativeWorker}=await load('runtime/native/production-native-worker.mjs');
const {default:panel}=await load('runtime/native/native-panel.mjs');
const {augmentNativePanel}=await load('runtime/native/wardrobe-native-overlay.mjs');
const {augmentIntegratedLearnPanel}=await load('runtime/native/integrated-learn-overlay.mjs');
const catalogue={projects:[],availableStories:[{entryType:'source-reference',entryId:'ref-draft'}]};
const prefs=[null,null,null,{kind:'source-reference',id:'ref-draft',alias:'Fictional Meadow',location:'plotpickle',visibility:'visible'}];
const read=libraryDisplayTools[0].name,write=libraryDisplayTools[1].name;
function bucket(){const db=new Map();let count=0;return{db,get:async k=>{const v=db.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.value)}},put:async(k,value,options)=>{const old=db.get(k),c=options?.onlyIf;if(c?.etagMatches!==undefined&&old?.etag!==c.etagMatches||c?.etagDoesNotMatch==='*'&&old)return null;db.set(k,{etag:String(++count),value});return{etag:String(count)}}};}
test('real registered worker uses authenticated private tools, denies untrusted origin and never calls project mutations',async()=>{
 const calls=[],store=bucket(),engine={async fetch(req){
  const q=await req.json();calls.push([q.method,q.params?.name,req.headers.get('oai-authenticated-user-id')]);
  if(q.method==='tools/list')return Response.json({jsonrpc:'2.0',id:q.id,result:{tools:[]}});
  if(q.method==='tools/call'&&q.params.name==='studio_list_projects')return Response.json({jsonrpc:'2.0',id:q.id,result:{structuredContent:catalogue}});
  return Response.json({jsonrpc:'2.0',id:q.id,error:{code:-32601,message:'No other original operation authorized'}});
 }};
 const integrated=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const worker=createProductionNativeWorker(engine,integrated);
 const rpc=async(method,params={},uid='fixture-owner',origin='https://chatgpt.com')=>{
  const headers={'content-type':'application/json',origin};if(uid)headers['oai-authenticated-user-id']=uid;
  return (await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),{BUCKET:store})).json();
 };
 const listed=await rpc('tools/list');for(const t of libraryDisplayTools){const actual=listed.result.tools.find(x=>x.name===t.name);assert.deepEqual(actual._meta.ui.visibility,['app']);assert.equal(actual.annotations.destructiveHint,false);}
 const name=write,arguments_={...prefs[3],confirmed:true,expectedRevision:0};
 assert.equal((await rpc('tools/call',{name,arguments:arguments_},null)).result.isError,true);
 assert.ok((await rpc('tools/call',{name,arguments:arguments_},'fixture-owner','https://foreign.invalid')).error);
 assert.equal((await rpc('tools/call',{name,arguments:arguments_})).result.structuredContent.readbackVerified,true);
 assert.deepEqual((await rpc('tools/call',{name:read,arguments:{}},'fixture-other')).result.structuredContent.preferences,[]);
 assert.equal(calls.filter(c=>c[0]==='tools/call'&&c[1]!== 'studio_list_projects').length,1); // rejected foreign route delegated, no write
 assert.ok([...store.db.keys()].every(k=>k.startsWith('studio-library-display/v1/')));
 for(const m of integrated.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 for(const marker of ['__ppLibrary.options(e,Re)','__ppLibrary.mount(t,e,Ae?.catalogue)','studio_native_update_library_preference','data-pp-library-filter'])assert.ok(integrated.includes(marker),marker);
 const {STUDIO_RELEASE}=await load('runtime/release.mjs');
 if(['3.1.30','3.1.31','3.1.32','3.1.33','3.1.34','3.1.35','3.1.36','3.1.37','3.1.38','3.1.39','3.1.40','3.1.41','3.1.42','3.1.43','3.1.44','3.1.45','3.1.46','3.1.47','3.1.48','3.1.49','3.1.50','3.1.51','3.1.52','3.1.53','3.1.54','3.1.55','3.1.56','3.1.57','3.1.58','3.1.59','3.1.60'].includes(STUDIO_RELEASE)){
  const match=integrated.match(/Dh=Object\.freeze\((\[\[.*?\]\])\),cr=null/);assert.ok(match);
  assert.deepEqual(JSON.parse(match[1]).map(([g])=>g),['Create','Design','Assets','Edit','Quality Control','Share']);
  if(['3.1.33','3.1.34','3.1.35','3.1.36','3.1.37','3.1.38','3.1.39','3.1.40','3.1.41','3.1.42','3.1.43','3.1.44','3.1.45','3.1.46','3.1.47','3.1.48','3.1.49','3.1.50','3.1.51','3.1.52','3.1.53','3.1.54','3.1.55','3.1.56','3.1.57','3.1.58','3.1.59','3.1.60'].includes(STUDIO_RELEASE)){const groups=Object.fromEntries(JSON.parse(match[1]));assert.deepEqual(groups.Edit,['Editor','Voices','ControlGrade']);assert.deepEqual(groups['Quality Control'],['ControlShots','ControlCamera']);}
 }else assert.match(integrated,/Dh=Object\.freeze\(\[\["Develop".*?\["Design"/);
});

test('actual original Studio catalogue and native MCP app use separate private display metadata with unchanged source registry',async()=>{
 const {default:engine}=await load('runtime/studio.mjs');
 const integrated=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const worker=createProductionNativeWorker(engine,integrated);
 const uid='fictional-owner-entry',other='fictional-other-entry',projectId='fictional-paper-wharf',sha='a'.repeat(64);
 const state={project:{id:projectId,title:'Fictional Paper Wharf',sourceRevision:0,ppfSha256:sha},sourceDocument:'fictional contents',revision:7,shots:[],assets:[],referenceAssets:[],reviews:{}};
 const row={title:'Fictional Meadow source',projectId:'fictional-meadow',entryId:'source-exact-fixture',libraryPath:'/My Projects/Meadow.ppf',source:{kind:'ppf',path:'/My Projects/Meadow.ppf',revision:0,sha256:'b'.repeat(64)}};
 const registry={revision:2,entries:[row]};
 const originalBytes=JSON.stringify([state,registry]),stored=bucket(),calls=[];
 const BUCKET={
  async get(key){calls.push(['get',key]);if(key==='studio/v1/'+uid+'/third-bell.json')return {etag:'original-state',json:async()=>structuredClone(state)};if(key==='studio/v1/'+uid+'/discovery/registry.json')return {etag:'original-registry',json:async()=>structuredClone(registry)};return stored.get(key)},
  async list({prefix}){calls.push(['list',prefix]);return {objects:[],truncated:false}},
  async put(key,value,opts){calls.push(['put',key]);assert.ok(key.startsWith('studio-library-display/v1/'));return stored.put(key,value,opts)},
  async delete(){assert.fail('No deletes allowed')}
 };
 const rpc=async(method,params={},account=uid)=>{
  const request=new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':account},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  const response=await worker.fetch(request,{BUCKET,PLOTPICKLE_STORYBOARD_VERTICALS:'1'});
  const result=await response.json();assert.equal(result.error,undefined);assert.equal(result.result?.isError??false,false,JSON.stringify(result).slice(0,700));return result.result;
 };
 const tool=(name,args,account)=>rpc('tools/call',{name,arguments:args},account);
 const listed=await rpc('tools/list');
 const uri=listed.tools.find(t=>t.name==='open_studio_home')._meta.ui.resourceUri;
 assert.ok((await rpc('resources/read',{uri})).contents[0].text.includes('__ppLibrary.options(e,Re)'));
 const cat=(await tool('studio_list_projects',{})).structuredContent;
 assert.equal(cat.projects.length,1);assert.equal(cat.availableStories.length,2);
 const savedId=cat.projects[0].catalogId;
 const old=(await tool(read,{})).structuredContent;assert.equal(old.preferenceRevision,0);
 const a=(await tool(write,{kind:'studio',id:savedId,alias:'Fictional alias',location:'chatgpt',visibility:'visible',confirmed:true,expectedRevision:0})).structuredContent;
 assert.equal(a.readbackVerified,true);assert.equal(a.preferences[0].id,savedId);
 const b=(await tool(write,{kind:'source-reference',id:row.entryId,alias:'',location:'plotpickle',visibility:'hidden',confirmed:true,expectedRevision:1})).structuredContent;
 assert.equal(b.readbackVerified,true);
 const reopened=(await tool(read,{})).structuredContent;assert.equal(reopened.preferences.length,2);
 assert.deepEqual((await tool(read,{},other)).structuredContent.preferences,[]);
 assert.equal(JSON.stringify([state,registry]),originalBytes);assert.equal(calls.filter(x=>x[0]==='put').length,2);
 assert.equal((await tool('studio_list_projects',{})).structuredContent.projects[0].catalogId,savedId);
});
