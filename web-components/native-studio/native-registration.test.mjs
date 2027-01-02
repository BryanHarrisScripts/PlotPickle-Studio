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
  assert.equal(chatTool._meta.ui.resourceUri,'ui://plotpickle/native-studio/v3.1.60.html');
  for(const uri of ['ui://plotpickle/native-studio/v3.1.59.html','ui://plotpickle/native-studio/home-v3.1.59.html','ui://plotpickle/native-studio/v3.1.58.html','ui://plotpickle/native-studio/home-v3.1.58.html','ui://plotpickle/native-studio/v3.1.53.html','ui://plotpickle/native-studio/home-v3.1.53.html','ui://plotpickle/native-studio/v3.1.48.html','ui://plotpickle/native-studio/home-v3.1.48.html','ui://plotpickle/native-studio/v3.1.47.html','ui://plotpickle/native-studio/v3.1.46.html','ui://plotpickle/native-studio/v3.1.45.html','ui://plotpickle/native-studio/v3.1.44.html','ui://plotpickle/native-studio/home-v3.1.47.html','ui://plotpickle/native-studio/home-v3.1.46.html','ui://plotpickle/native-studio/home-v3.1.45.html','ui://plotpickle/native-studio/home-v3.1.44.html','ui://plotpickle/native-studio/v3.1.9.html','ui://plotpickle/native-studio/home-v3.1.9.html','ui://plotpickle/native-studio/v3.1.14.html','ui://plotpickle/native-studio/home-v3.1.14.html','ui://plotpickle/native-studio/v3.1.15.html','ui://plotpickle/native-studio/home-v3.1.15.html','ui://plotpickle/native-studio/v3.1.16.html','ui://plotpickle/native-studio/home-v3.1.16.html']) assert.equal(nativeResource(uri,env).uri,uri);
  assert.equal(globalTool._meta.ui.resourceUri,'ui://plotpickle/native-studio/home-v3.1.60.html');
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
  for(const v of ['3.0.5','3.0.6','3.0.7','3.0.15','3.0.16','3.0.17','3.0.18','3.1.0','3.1.1','3.1.2','3.1.3','3.1.4','3.1.5','3.1.6','3.1.7','3.1.8']){
    assert.equal(nativeResource('ui://plotpickle/native-studio/v'+v+'.html',env)._meta['openai/ui'].preferredDisplayMode,'fullscreen');
    assert.equal(nativeResource('ui://plotpickle/native-studio/home-v'+v+'.html',env)._meta['openai/ui'].preferredDisplayMode,'inline');
  }
  assert.equal(nativeResource(legacy[3],{}),null);
  assert.equal(nativeResource(legacy[0]+'?other',env),null);
  assert.equal(nativeResource('ui://plotpickle/website/v1.html',env),null);
});
test('discovery supplies both server identities and preserves unrelated capabilities',()=>{
  const prior={capabilities:{tools:{},resources:{},extensions:{other:{}}},_meta:{other:true}};
  const result=registerNativeServer(prior,'server/discover');
  assert.deepEqual(result._meta['io.modelcontextprotocol/serverInfo'],result.serverInfo);
  assert.equal(result.serverInfo.version,'3.1.60');
  assert.deepEqual(result.capabilities.extensions['io.modelcontextprotocol/ui'].mimeTypes,['text/html;profile=mcp-app']);
  assert.deepEqual(result.capabilities.extensions.other,{});
  assert.equal(result._meta.other,true);
});

import panel from './native-panel.mjs';
import {STUDIO_RELEASE} from './release.mjs';
test('Launch names stay fixed while the panel and resources follow the release',()=>{
  const title='PlotPickle Studio '+STUDIO_RELEASE;
  assert.equal(registerNativeServer({},'initialize').serverInfo.title,'PlotPickle Studio');
  assert.equal(registerNativeServer({},'initialize').serverInfo.version, STUDIO_RELEASE);
  const resources=registerNativeResources([],env);
  // The immutable 3.1.37 kit predates the hosted fix. Every later kit must ship it.
  const expectedLaunchName=STUDIO_RELEASE==='3.1.37'?title:'PlotPickle Studio';
  for (const tool of [chatTool,globalTool]) {
    assert.equal(tool.title,expectedLaunchName,'Run node scripts/apply-stable-launch-name.mjs before staging the next release');
    assert.equal(registerNativeTool({name:tool.name,title:'Old launch name'}).title,tool.title);
    const uri=tool._meta.ui.resourceUri;
    assert.ok(uri.endsWith('v'+STUDIO_RELEASE+'.html'));
    assert.equal(resources.find(item=>item.uri===uri)?.name,title+(tool===globalTool?' Home':''));
  }
  for (const html of ['<title>'+title+'</title>',
      '<section class="home-hero"><div class="kicker studio-version">'+title+'</div>',
      '<div class="kicker studio-version">Studio '+STUDIO_RELEASE+'</div>',
      '<span class="flag studio-version">'+title+'</span>',
      '<strong>'+title+'</strong>']) assert.ok(panel.includes(html),html);
  assert.ok(panel.includes('releases/tag/v'+STUDIO_RELEASE+'-preview.1'));
});

import {MCP_RELEASE, PUBLIC_DOWNLOAD_RELEASE, PUBLIC_PREVIEW_TAG} from './release.mjs';
import {sharedFooter} from './shared-footer.mjs';
test('the active server, UI and current download all use the manifest release',async()=>{
  const {readFile}=await import('node:fs/promises');
  for(const path of ['plugin.json','.codex-plugin/plugin.json']){
    const manifest=JSON.parse(await readFile(new URL('../../'+path,import.meta.url),'utf8'));
    assert.equal(manifest.version,STUDIO_RELEASE);
    const ui=manifest.interface??manifest.extensions['com.openai'].interface;
    assert.equal(ui.displayName,'PlotPickle Studio');
    for(const text of [manifest.description,ui.shortDescription,ui.longDescription]){
      assert.ok(text?.trim());
      assert.doesNotMatch(text,/\d+\.\d+/);
    }
    assert.equal(ui.logo,'./assets/branding-locked/listing-icon-256.png');
    assert.equal(ui.composerIcon,'./assets/branding-locked/composer-icon.png');
  }
  assert.equal(MCP_RELEASE,STUDIO_RELEASE);
  assert.equal(PUBLIC_DOWNLOAD_RELEASE,STUDIO_RELEASE);
  assert.equal(PUBLIC_PREVIEW_TAG,'v'+STUDIO_RELEASE+'-preview.1');
  for(const html of [panel,sharedFooter]){
    assert.ok(html.includes('/download/'+PUBLIC_PREVIEW_TAG+'/PlotPickle-Studio-'+STUDIO_RELEASE+'.zip'));
    assert.ok(html.includes('PlotPickle release v'+STUDIO_RELEASE));
    assert.doesNotMatch(html,/3\.0\.[05678]\b|releases\/latest/);
  }
});
