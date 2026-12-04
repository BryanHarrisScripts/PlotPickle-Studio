// Private staging harness. It has no bucket binding or production data access.
import { STORY_GRAPH_TOOL, readStudioStoryGraph } from '../../../skills/read-plotpickle-project/scripts/studio-story-graph-adapter.mjs';
import { readStoryGraph, lookupStoryGraph } from '../../../skills/read-plotpickle-project/scripts/story-knowledge-graph.mjs';
const name='studio_graph_qa_fixture', projectId='synthetic-missing-key', revision=1;
const p=(id,number,type,text)=>({id,type,text,sceneId:'scene-'+number,sceneNumber:number});
const sourceDocument=JSON.stringify({format:'2.0-foundation',id:projectId,revision,
 sourceEvidence:{screenplay:{passages:[
  p('p-01',1,'action','The cabinet key vanishes.'),
  p('p-02',1,'character','IVO'),
  p('p-03',1,'dialogue','Dee stole the key.'),
  p('p-04',2,'character','DEE'),
  p('p-05',2,'action','Dee pulls the key out of the drain.')
 ]}}});
const bytes=new TextEncoder().encode(sourceDocument);
const hash=async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
 b=>b.toString(16).padStart(2,'0')).join('');
const fixtureTool={name,title:'Get Story Graph QA fixture',description:'Get the source pin and example query for the synthetic Missing key fixture. This is not live PlotPickle Studio.',
 inputSchema:{type:'object',properties:{},additionalProperties:false},
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}};
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const rpc=(id,result)=>json({jsonrpc:'2.0',id,result});
const content=data=>({structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]});
const fail=code=>({isError:true,content:[{type:'text',text:code}]});
const home='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Story Graph QA</title><style>body{margin:3rem auto;padding:0 1rem;max-width:40rem;background:#18151e;color:#f5f1ff;font:1rem/1.6 system-ui}code{color:#e5c8ff}</style><h1>Story Graph QA</h1><p>Private test for PlotPickle issue #41. It contains only the synthetic Missing key story. It does not open, read, or change your Studio projects.</p><p>In ChatGPT, connect Story Graph QA and ask: <em>Get the Story Graph QA fixture, then look up the Missing key thread. Give the scene and passage references, and say whether the payoff is confirmed.</em></p></html>';
export default {async fetch(request){
 const path=new URL(request.url).pathname;
 if(path==='/' && request.method==='GET')return new Response(home,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store'}});
 if(path!=='/mcp'||request.method!=='POST')return json({error:'Not found'},404);
 const principal=request.headers.get('oai-authenticated-user-id');
 if(!principal)return json({error:'ChatGPT sign-in required'},401);
 let q;try{const t=await request.text();if(t.length>16000)return json({error:'Request too large'},413);q=JSON.parse(t);}catch{return json({error:'Invalid JSON'},400);}
 const id=q?.id??null;
 if(q?.jsonrpc!=='2.0'||typeof q.method!=='string')return json({jsonrpc:'2.0',id,error:{code:-32600,message:'Invalid request'}},400);
 if(q.method.startsWith('notifications/'))return new Response(null,{status:202});
 switch(q.method){
 case 'server/discover':return rpc(id,{supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
 case 'initialize':return rpc(id,{protocolVersion:q.params?.protocolVersion||'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'story-graph-qa',title:'Story Graph QA',version:'0.1.0'}});
 case 'ping':return rpc(id,{});
 case 'tools/list':return rpc(id,{tools:[fixtureTool,STORY_GRAPH_TOOL]});
 case 'tools/call':{
  const tool=q.params?.name,args=q.params?.arguments??{};
  if(tool!==name&&tool!==STORY_GRAPH_TOOL.name)return rpc(id,fail('UNKNOWN_QA_TOOL'));
  const sha256=await hash(),source={id:projectId,revision,sha256};
  if(tool===name){
   if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length)return rpc(id,fail('INVALID_QUERY'));
   return rpc(id,content({scope:'synthetic QA only',query:{projectId,sourceRevision:revision,ppfSha256:sha256,type:'thread',label:'Missing key'}}));
  }
  try{
   const graph=await readStudioStoryGraph(request,args,{
    loadActive:async()=>({project:{id:projectId,sourceRevision:revision,ppfSha256:sha256},sourceDocument}),
    loadDraftAnnotations:async()=>{
     const g=await readStoryGraph({projectId,revision,sha256},{
      principal,authorizedProjects:new Set([projectId]),resolveSource:async()=>({principal,bytes})});
     const cue=label=>lookupStoryGraph(g,source,{type:'character',label}).match.id;
     return {source,threads:[{id:'key',label:'Missing key'}],links:[
      {id:'setup',type:'setup',from:'key',sceneId:'scene-1',passageIds:['p-01']},
      {id:'involvement',type:'thread-involvement',from:'key',to:cue('Dee'),sceneId:'scene-2',passageIds:['p-05']},
      {id:'payoff',type:'payoff',from:'key',sceneId:'scene-2',passageIds:['p-05']},
      {id:'accusation',type:'accusation',from:cue('Ivo'),to:cue('Dee'),sceneId:'scene-1',passageIds:['p-03']}
     ]};
    }
   });
   return rpc(id,content({...graph,scope:'synthetic QA only'}));
  }catch(e){return rpc(id,fail(e?.code||'GRAPH_UNAVAILABLE'));}
 }
 default:return json({jsonrpc:'2.0',id,error:{code:-32601,message:'Unknown method'}});
 }
}};
