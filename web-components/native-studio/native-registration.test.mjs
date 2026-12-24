import test from 'node:test';
import assert from 'node:assert/strict';
import {registerNativeServer,registerNativeTool,registerNativeResources,nativeResource} from './native-registration.mjs';

const env={PLOTPICKLE_STORYBOARD_VERTICALS:'1'};
const legacy=['home/v2','sidebar-home/v2','review-editor/v1','storyboard-verticals/v1']
  .map(path=>'ui://plotpickle/studio/'+path+'.html');
const globalTool=registerNativeTool({name:'open_studio_home'});
const chatTool=registerNativeTool({name:'open_chat_home'});
test('one app-only global entry and one thread entry have independent display modes',()=>{
  const global=globalTool._meta, chat=chatTool._meta;
  assert.deepEqual(global.ui.visibility,['app']);
  assert.deepEqual(global['openai/ui'].entrypoints,[{type:'global'}]);
  assert.deepEqual(chat.ui.visibility,['model','app']);
  assert.deepEqual(chat.ui.entrypoints,[{type:'thread'}]);
  assert.deepEqual(chat['openai/ui'].entrypoints,chat.ui.entrypoints);
  assert.equal(chat['ui/resourceUri'],chat.ui.resourceUri);
  assert.equal(chat['openai/outputTemplate'],chat.ui.resourceUri);
  assert.notEqual(chat.ui.resourceUri,global.ui.resourceUri);
  for(const name of ['open_studio_surface','open_studio_review_editor','open_storyboard_workspace']){
    const tool=registerNativeTool({name});
    assert.equal(tool._meta.ui.resourceUri,chat.ui.resourceUri);
    assert.equal(tool._meta['openai/ui'],undefined);
  }
  const other={name:'open_plotpickle',_meta:{ui:{resourceUri:'ui://plotpickle/website/v1.html'}}};
  assert.equal(registerNativeTool(other),other);
});
test('all cached resource names resolve exactly, with no extra network access',()=>{
  const resources=registerNativeResources(legacy.map(uri=>({uri,name:uri})),env);
  assert.equal(resources.length,8);
  assert.deepEqual(registerNativeResources(resources,env),resources);
  const oldThread='ui://plotpickle/native-studio/v3.html', oldHome='ui://plotpickle/native-studio/home-v3.html';
  assert.equal(chatTool._meta.ui.resourceUri,'ui://plotpickle/native-studio/v3.0.5.html');
  assert.equal(globalTool._meta.ui.resourceUri,'ui://plotpickle/native-studio/home-v3.0.5.html');
  for(const uri of [...legacy,oldThread,oldHome,globalTool._meta.ui.resourceUri,chatTool._meta.ui.resourceUri]){
    const binding=nativeResource(uri,env);
    assert.equal(binding.uri,uri);
    assert.equal(binding.mimeType,'text/html;profile=mcp-app');
    const meta=binding._meta;
    assert.deepEqual(resources.find(r=>r.uri===uri)._meta,meta);
    assert.deepEqual(meta.ui.csp,{connectDomains:[],resourceDomains:[]});
    if(uri===legacy[1]||uri===oldHome||uri===globalTool._meta.ui.resourceUri){
      assert.deepEqual(meta['openai/ui'],{availableDisplayModes:['inline'],preferredDisplayMode:'inline'});
      assert.deepEqual(meta['openai/widgetCSP'],{connect_domains:[],resource_domains:[]});
    }else{
      assert.equal(meta.ui.domain,'__PP_SITE_ORIGIN__');
      assert.equal(meta['openai/widgetDomain'],meta.ui.domain);
      assert.equal(meta['openai/widgetPrefersBorder'],true);
      assert.equal(meta['openai/ui'].preferredDisplayMode,'fullscreen');
      assert.deepEqual(meta.ui.availableDisplayModes,['inline','fullscreen']);
    }
  }
  assert.equal(nativeResource(legacy[3],{}),null);
  assert.equal(nativeResource(legacy[0]+'?other',env),null);
  assert.equal(nativeResource('ui://plotpickle/website/v1.html',env),null);
});
test('discovery supplies both server identities and preserves unrelated capabilities',()=>{
  const prior={capabilities:{tools:{},resources:{},extensions:{other:{}}},_meta:{other:true}};
  const result=registerNativeServer(prior,'server/discover');
  assert.deepEqual(result._meta['io.modelcontextprotocol/serverInfo'],result.serverInfo);
  assert.equal(result.serverInfo.version,'3.0.5');
  assert.deepEqual(result.capabilities.extensions['io.modelcontextprotocol/ui'].mimeTypes,['text/html;profile=mcp-app']);
  assert.deepEqual(result.capabilities.extensions.other,{});
  assert.equal(result._meta.other,true);
});
