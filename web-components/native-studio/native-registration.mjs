// PlotPickle 3.0.0 viewer registration. Installed ChatGPT clients can keep the
// v2 Home and v1 editor descriptors after refreshing tools. Retain their exact
// resource identities until these clients have migrated to the native URIs.
const mimeType = 'text/html;profile=mcp-app';
const domain = 'https://plotpickle.avairis.chatgpt.site';
const thread = 'ui://plotpickle/native-studio/v3.html';
const globalHome = 'ui://plotpickle/native-studio/home-v3.html';
const cachedHome = 'ui://plotpickle/studio/home/v2.html';
const cachedSidebar = 'ui://plotpickle/studio/sidebar-home/v2.html';
const cachedEditor = 'ui://plotpickle/studio/review-editor/v1.html';
const cachedStoryboard = 'ui://plotpickle/studio/storyboard-verticals/v1.html';
const globalModes = {availableDisplayModes:['inline'],preferredDisplayMode:'inline'};
const threadModes = {availableDisplayModes:['inline','fullscreen'],preferredDisplayMode:'fullscreen'};
const csp = {connectDomains:[],resourceDomains:[]};
const globalMeta = {
  ui:{prefersBorder:true,csp},
  'openai/ui':globalModes,
  'openai/widgetCSP':{connect_domains:[],resource_domains:[]}
};
const threadMeta = {
  ui:{...threadModes,prefersBorder:true,csp,domain},
  'openai/ui':threadModes,
  'openai/widgetDomain':domain,
  'openai/widgetPrefersBorder':true
};

// Only the two Home tools register entry points. Other launchers retain their
// input schemas, annotations and tool visibility without extra menu entries.
export const nativeEntries = new Set(['open_chat_home','open_studio_home','open_studio_surface',
  'open_studio_review_editor','open_storyboard_workspace']);
export function registerNativeTool(tool) {
  if (!nativeEntries.has(tool.name)) return tool;
  if (tool.name==='open_studio_home') return {...tool,_meta:{
    ui:{resourceUri:globalHome,visibility:['app']},
    'openai/ui':{entrypoints:[{type:'global'}]}
  }};
  const entrypoints = tool.name==='open_chat_home' ? [{type:'thread'}] : undefined;
  return {...tool,_meta:{
    ui:{resourceUri:thread,visibility:['model','app'],...(entrypoints && {entrypoints})},
    'ui/resourceUri':thread,'openai/outputTemplate':thread,
    ...(entrypoints && {'openai/ui':{entrypoints}})
  }};
}

export function nativeResource(uri,env) {
  if (uri===globalHome || uri===cachedSidebar) return {uri,mimeType,_meta:globalMeta};
  if (uri===thread || uri===cachedHome || uri===cachedEditor ||
      (uri===cachedStoryboard && env?.PLOTPICKLE_STORYBOARD_VERTICALS==='1')) {
    return {uri,mimeType,_meta:threadMeta};
  }
  return null;
}
export function registerNativeResources(resources,env) {
  const result = resources.map(item=>{
    const binding = nativeResource(item.uri,env);
    return binding ? {...item,...binding} : item;
  });
  for (const [uri,name] of [[thread,'PlotPickle Studio'],[globalHome,'PlotPickle Studio Home']]) {
    if (!result.some(item=>item.uri===uri)) result.push({name,...nativeResource(uri,env)});
  }
  return result;
}
export function registerNativeServer(result,method) {
  const serverInfo = {...result.serverInfo,name:'plotpickle-studio',title:'PlotPickle Studio',version:'3.0.0'};
  return {...result,serverInfo,capabilities:{...result.capabilities,extensions:{
    ...result.capabilities?.extensions,'io.modelcontextprotocol/ui':{mimeTypes:[mimeType]}
  }},...(method==='server/discover' && {_meta:{...result._meta,'io.modelcontextprotocol/serverInfo':serverInfo}})};
}
