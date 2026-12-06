const route = '/learn/screenplay-reader/the-second-chime/';
const uri = 'ui://plotpickle/screenplay-reader-v1.html';
const identification = { id:'the-second-chime', draft:'Original study draft v1' };
const CAPABILITIES = {tools:{},resources:{}};

export function readerServer({origin, files, widget}) {
  const parsedOrigin = new URL(origin);
  if (origin !== parsedOrigin.origin || parsedOrigin.protocol !== 'https:' ||
      !(parsedOrigin.hostname === 'plotpickle.com' || /^plotpickle-reader-staging\.[a-z0-9-]+\.chatgpt\.site$/.test(parsedOrigin.hostname))) throw Error('Unrecognized deployment origin');
  const destination = origin + route;
  const tool = {
    name:'studio_open_screenplay_reader',
    title:'Read The Second Chime',
    description:'Open the interactive read-only screenplay reader for The Second Chime, Original study draft v1. Do not use for catalogue titles.',
    inputSchema:{type:'object',additionalProperties:false,properties:{id:{type:'string',const:identification.id},draft:{type:'string',const:identification.draft}},required:['id','draft']},
    annotations:{readOnlyHint:true,openWorldHint:false,destructiveHint:false},
    _meta:{ui:{resourceUri:uri},'openai/outputTemplate':uri,'openai/toolInvocation/invoking':'Opening the screenplay reader','openai/toolInvocation/invoked':'Screenplay reader ready'}
  };
  const headers = {'cache-control':'private, no-store','x-content-type-options':'nosniff'};
  const json = (data,status=200)=>Response.json(data,{status,headers});
  const section = `<section class="study-questions" aria-label="Screenplay Reader pilot"><h2>Screenplay Reader</h2><p><strong>The Second Chime</strong> · Original study draft v1</p><p>Read one page at a time and collect questions for Elara.</p><p><a href="${route}">Read in Studio</a></p></section>`;
  const learn = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Learn · PlotPickle Reader Staging</title><link rel="stylesheet" href="${route}reader.css"><main><p class="brand">PlotPickle Studio / Owner-only staging</p><h1>Learn</h1>${section}<p class="muted">Pilot only. No other catalogue files or saved stories are available here.</p></main></html>`;
  const csp = "default-src 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  return {
    section, tool,
    async fetch(request){
      const url = new URL(request.url);
      const path = url.pathname;
      if (!request.headers.get('oai-authenticated-user-id')) {
        if(request.method==='GET' && path!=='/mcp') return Response.redirect(origin+'/signin-with-chatgpt?returnTo='+encodeURIComponent(path+url.search),302);
        return json({error:'Authentication required'},401);
      }
      if (path === '/mcp') {
        if(request.method!=='POST') return new Response(null,{status:405,headers:{allow:'POST'}});
        const callerOrigin=request.headers.get('origin');
        if(callerOrigin && callerOrigin!=='https://chatgpt.com' && callerOrigin!==origin) return json({error:'Origin denied'},403);
        if(Number(request.headers.get('content-length')||0)>8192) return json({error:'Request too large'},413);
        let call;try{const text=await request.text();if(text.length>8192) return json({error:'Request too large'},413);call=JSON.parse(text)}catch{return json({error:'Invalid JSON'},400)}
        const id=call?.id??null;
        const reply=result=>json({jsonrpc:'2.0',id,result});
        const error=(code,message)=>json({jsonrpc:'2.0',id,error:{code,message}});
        if(call?.jsonrpc!=='2.0'||typeof call.method!=='string') return error(-32600,'Invalid request');
        if(call.method==='notifications/initialized') return new Response(null,{status:202});
        switch(call.method){
          case 'server/discover': return reply({supportedVersions:['2026-07-28'],capabilities:CAPABILITIES});
          case 'initialize': return reply({protocolVersion:['2026-07-28','2025-11-25','2025-06-18','2025-03-26'].includes(call.params?.protocolVersion)?call.params.protocolVersion:'2025-11-25',capabilities:CAPABILITIES,serverInfo:{name:'plotpickle-reader-staging',title:'PlotPickle Reader Staging',version:'0.1.0'}});
          case 'ping': return reply({});
          case 'tools/list': return reply({tools:[tool]});
          case 'resources/list': return reply({resources:[{uri,name:'The Second Chime reader',mimeType:'text/html;profile=mcp-app'}]});
          case 'resources/read': return call.params?.uri===uri ? reply({contents:[{
            uri,mimeType:'text/html;profile=mcp-app',text:widget,
            _meta:{ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[]}},'openai/widgetCSP':{connect_domains:[],resource_domains:[]}}
          }]}) : error(-32602,'Unknown resource');
          case 'tools/call': {
            if(call.params?.name!==tool.name)return error(-32602,'Unknown tool');
            const args=call.params.arguments;
            if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length!==2||args.id!==identification.id||args.draft!==identification.draft)return reply({isError:true,content:[{type:'text',text:'Only The Second Chime, Original study draft v1, is available.'}]});
            return reply({
              content:[{type:'text',text:'The reader panel is ready for The Second Chime. If it does not appear, use the Studio Workspace URL.'}],
              structuredContent:{...identification,workspaceUrl:destination},
            });
          }
          default:return error(-32601,'Method not found');
        }
      }
      if(!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
      if(path==='/'||path==='/home'||path==='/learn')return new Response(request.method==='HEAD'?null:learn,{headers:{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':csp}});
      if(!path.startsWith(route)) return json({error:'Not found'},404);
      const key=path.slice(route.length)||'index.html';
      if(!Object.hasOwn(files,key))return json({error:'Not found'},404);
      const asset=files[key];
      const data=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
      return new Response(request.method==='HEAD'?null:data,{headers:{...headers,'content-type':asset.type,'content-security-policy':csp,'content-length':String(data.length)}});
    }
  };
}
