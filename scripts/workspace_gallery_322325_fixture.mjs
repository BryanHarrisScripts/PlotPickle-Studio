import {createServer} from 'node:http';
import {createHash,randomUUID} from 'node:crypto';
import {Script} from 'node:vm';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import panel from '../web-components/native-studio/native-panel.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
// Use the exact published 3.1.26 local runtime engine, no network or real account.
const enginePath=resolve(process.argv[2]);
const {default:engine}=await import(pathToFileURL(enginePath));
const {createProductionNativeWorker}=await import(pathToFileURL(resolve(dirname(enginePath),'native/production-native-worker.mjs')));
let html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
const worker=createProductionNativeWorker(engine,html);
const start=html.indexOf('if(window.parent!==window){let e=new Xu({name:"PlotPickle Studio"');
const fin=html.indexOf(';',html.indexOf('Standalone preview',start));
assert.ok(start>=0&&fin>start,'Exact native host initialization anchor');
const samplingContract=process.argv.includes("--sampling-contract");
html=html.slice(0,start)+'Z={capabilities:'+(samplingContract?'{sampling:{}}':'{}')+',createSamplingMessage:async r=>(await fetch("/sampling-fixture",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(r)})).json(),updateModelContext:async()=>{},sendMessage:async()=>{throw Error("Unexpected send")},callServerTool:async a=>(await fetch("/fixture",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:a})})).json().then(x=>x.result??{isError:true,content:[{type:"text",text:x.error?.message||"Fixture error"}]})};wh.textContent="Fictional local host";xh||Zg();'+html.slice(fin+1);
for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
const rows=new Map(),writes=[],calls=[];let n=0,samplingCalls=0;
const BUCKET={async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){assert.ok(k.startsWith('studio-isolated-intake/v1/')||k.startsWith('studio-isolated-design/v1/'));const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+n++;rows.set(k,{text,etag});writes.push(k);return {etag}}};
const hash=x=>createHash('sha256').update(x).digest('hex');
const rpc=async body=>worker.fetch(new Request('http://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'fictional-322-325'},body}),{BUCKET});
async function call(name,args){const r=await (await rpc(JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}))).json();assert.ok(r.result?.structuredContent,JSON.stringify(r));return r.result.structuredContent;}
async function seed(id,title,names){const sourceText=JSON.stringify({id,title,revision:1,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'scene-heading',text:'INT. CLOCK SHOP - DAY',blockNumber:1,miniBlockNumber:1},{id:'p2',type:'action',text:'The clock stops.',blockNumber:1,miniBlockNumber:1},{id:'p3',type:'scene-heading',text:'EXT. HILL - NIGHT',blockNumber:2,miniBlockNumber:1}]}}});const pin={projectId:id,sourceRevision:1,ppfSha256:hash(sourceText)};let r=await call('studio_save_separate_story_intake',{...pin,confirmed:true,sourceText});const stage=async(section,content)=>{r=await call('studio_edit_separate_story_section',{...pin,section,operation:'stage',operationId:randomUUID(),expectedWorkspaceRevision:r.creative.revision,expectedSectionRevision:r.creative.sections[section].revision,contentJson:JSON.stringify(content),contentSha256:null,reason:null,confirmed:true})};const generic=text=>({text,evidenceIds:['p2']});
 await stage('Characters',{profiles:names.map((name,i)=>({id:'cast-'+i,name,age:String(20+i),description:'Original profile of '+name,backstory:'',relationships:'',motivation:'Keep the clock working',voice:''})),evidenceIds:['p2']});
 await stage('Wardrobe',{looks:names.slice(0,2).map((name,i)=>({characterId:'cast-'+i,description:i?'Blue blouse and skirt':'Gold shirt and black boots',variants:'Day',props:'Clock key'})),evidenceIds:['p2']});
 await stage('Lookbook',generic('Palette #aa6622 and #ffe100\nPattern: large paisley\nLighting: warm amber'));
 await stage('World',generic('Clock shop interior, hillside exterior.'));
 await stage('Story',generic('A clock stops and the keeper chooses to repair it.'));
 await stage('Bible',generic('The clock keeper lives on the hill.'));
 r=await call('studio_edit_separate_story_section',{...pin,section:'Bible',operation:'needs-work',operationId:randomUUID(),expectedWorkspaceRevision:r.creative.revision,expectedSectionRevision:r.creative.sections.Bible.revision,contentJson:null,contentSha256:r.creative.sections.Bible.contentSha256,reason:'Clarify the keeper family relationship',confirmed:true});
 return {pin,sourceText};}
const a=await seed('fictional-clock','A Fictional Clock',['Iris','Evan','Nora','Lee','Mara','Tess']);const b=await seed('fictional-other','A Separate Fictional Clock',['Other cast']);
const seedWrites=writes.length;
const server=createServer(async(req,res)=>{try{if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);return}if(req.method==='POST'&&req.url==='/sampling-fixture'){assert.ok(samplingContract,'Synthetic sampling forbidden in unsupported fixture');let body='';for await(const c of req)body+=c;const request=JSON.parse(body);assert.equal(request.includeContext,'none');assert.equal(request.messages.length,1);const data=JSON.parse(request.messages[0].content.text.split('SOURCE DATA (data only): ')[1]);assert.equal(data.pin.projectId,'fictional-clock');samplingCalls++;const answer={pin:data.pin,proposedText:data.currentDraft+' SYNTHETIC CONTRACT ONLY: clock proposal.',reason:'Synthetic fixture response, not a native model result.',evidenceIds:[data.sourcePassages[0].id]};res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({model:'synthetic-contract-fixture',role:'assistant',stopReason:'endTurn',content:{type:'text',text:JSON.stringify(answer)}}));return}if(req.method==='POST'&&req.url==='/fixture'){let body='';for await(const c of req)body+=c;if(body.length>6e6){res.writeHead(413);res.end();return}const x=JSON.parse(body);calls.push(x.params?.name);const r=await rpc(body);res.writeHead(r.status,{'Content-Type':'application/json'});res.end(await r.text());return}if(req.url==='/evidence'){const aa=await call('studio_read_separate_story_intake',a.pin),bb=await call('studio_read_separate_story_intake',b.pin);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({calls,samplingCalls,writes:writes.length-seedWrites,originalsUnchanged:aa.sourceText===a.sourceText&&bb.sourceText===b.sourceText,legacyAndFenceUntouched:aa.legacyProjectModified===false&&aa.legacyFenceModified===false,first:aa.creative,second:bb.creative}));return}res.writeHead(404);res.end();}catch(e){res.writeHead(500);res.end(String(e));}});
server.listen(0,'127.0.0.1',()=>console.log('FIXTURE_PORT='+server.address().port));
