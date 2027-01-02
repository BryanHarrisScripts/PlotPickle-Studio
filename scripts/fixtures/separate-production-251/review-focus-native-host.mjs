// Read-only synthetic host. Args: exact staged runtimeRoot, synthetic fixtureRoot.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {createServer} from 'node:http';
const runtimeRoot=resolve(process.argv[2]),runtimeLoad=p=>import(pathToFileURL(resolve(runtimeRoot,p))); const [{default:engine},{default:panel},{createProductionNativeWorker}]=await Promise.all([runtimeLoad('studio.mjs'),runtimeLoad('native/native-panel-preassembled.mjs'),runtimeLoad('native/production-native-worker.mjs')]); const service=createProductionNativeWorker(engine,panel);
const fixtureRoot=process.argv[3],load=p=>import(pathToFileURL(resolve(fixtureRoot,p)));
const [{default:md},{default:seeds}]=await Promise.all([load('metadata.mjs'),load('seed-imports.mjs')]);
const actor='synthetic-owner-a',origin='https://plotpickle-studio-300.avairis.chatgpt.site',sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(md.scope.originalPin.projectId,'fictional-film');
const rows=new Map(),safe=k=>typeof k==='string'&&!k.includes('..')&&(k.startsWith('studio/v1/'+actor+'/')||k.startsWith('studio-isolated-intake/v1/'+actor+'/')||k.startsWith('studio-separate-production/v1/'+actor+'/'));
for(let i=0;i<seeds.length;i++){const {default:p}=await seeds[i](),raw=gunzipSync(Buffer.from(p.base64,'base64'));assert.equal(sha(raw),p.sha256);assert.equal(p.sha256,md.seedParts[i].sha256);for(const [k,v] of JSON.parse(raw.toString('utf8'))){assert.ok(safe(k)&&!rows.has(k)&&!k.endsWith('/write-lock.json'));rows.set(k,v)}}
const cfg=JSON.parse(readFileSync(join(runtimeRoot,'full-activation.mjs'),'utf8').match(/const cfg=(\{[^\n]+\});/)[1]),key='studio-migration/v1/'+actor+'/'+cfg.fingerprint+'/complete.json',receipt=JSON.stringify({...cfg,complete:true,objects:cfg.count,allOriginalBytesVerified:true});
let writes=0,gets=0,behavior='normal',log=[];
const bucket={async get(k){gets++;const v=k===key?receipt:rows.get(k);return v===undefined?null:{etag:'fixture:'+k,text:async()=>v,json:async()=>JSON.parse(v)}},async list(o={}){return {objects:[...rows.keys()].filter(k=>k.startsWith(o.prefix??'')).map(key=>({key})),truncated:false}},async put(){writes++;throw Error('Read only')},async delete(){writes++;throw Error('Read only')}};
async function rpc(q){const r=await service.fetch(new Request(origin+'/mcp',{method:'POST',headers:{'content-type':'application/json',origin,'oai-authenticated-user-id':actor},body:JSON.stringify(q)}),{BUCKET:bucket},{});return r.json()}
const launch=(await rpc({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'open_studio_home',arguments:{}}})).result;
const tools=await rpc({jsonrpc:'2.0',id:2,method:'tools/list',params:{}});const uri=tools.result.tools.find(t=>t.name==='open_studio_home')._meta.ui.resourceUri;
const html=(await rpc({jsonrpc:'2.0',id:3,method:'resources/read',params:{uri}})).result.contents[0].text;
const host='<!doctype html><meta charset=utf-8><iframe id="app" src="/main" style="width:100%;height:95vh;border:0"></iframe><script>const app=document.getElementById("app"),launch='+JSON.stringify(launch)+';window.addEventListener("message",async e=>{if(e.source!==app.contentWindow)return;const m=e.data;if(!m||m.jsonrpc!=="2.0")return;const send=x=>app.contentWindow.postMessage(x,"*");if(m.method==="ui/initialize"){send({jsonrpc:"2.0",id:m.id,result:{protocolVersion:m.params.protocolVersion,hostInfo:{name:"Local fictional native QA",version:"1.0"},hostCapabilities:{},hostContext:{}}});return;}if(m.method==="ui/notifications/initialized"){send({jsonrpc:"2.0",method:"ui/notifications/tool-result",params:launch});return;}if(m.method==="tools/call"){const r=await fetch("/rpc",{method:"POST",body:JSON.stringify(m)}),j=await r.json();send(j);return;}if(m.id!==undefined)send({jsonrpc:"2.0",id:m.id,result:{}});});</script>';
const server=createServer(async(req,res)=>{try{
 if(req.url==='/'||req.url==='/main'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(req.url==='/'?host:html);return;}
 if(req.url==='/rpc'&&req.method==='POST'){const chunks=[];for await(const c of req)chunks.push(c);const q=JSON.parse(Buffer.concat(chunks)),n=q.params?.name,shot=q.params?.arguments?.shot,record={name:n,shot,behavior,time:Date.now()};log.push(record);if(n==='studio_read_separate_opening_chunk'&&behavior==='slow-range'){behavior='normal';await new Promise(r=>setTimeout(r,1500));}if(n==='open_separate_opening_still'&&['slow','fail'].includes(behavior)){const mode=behavior;behavior='normal';await new Promise(r=>setTimeout(r,mode==='slow'?1500:350));if(mode==='fail'){res.end(JSON.stringify({jsonrpc:'2.0',id:q.id,result:{isError:true,content:[{type:'text',text:'Fictional delayed review unavailable'}]}}));return;}}res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(await rpc(q)));return;}
 if(req.url.startsWith('/behavior/')){behavior=req.url.slice(10);res.end('ok');return;}
 if(req.url==='/evidence'){res.end(JSON.stringify({log,writes,gets,rows:rows.size}));return;}res.writeHead(404);res.end();
}catch(e){res.writeHead(500);res.end(String(e));}});server.listen(0,'127.0.0.1',()=>console.log('PORT',server.address().port));
