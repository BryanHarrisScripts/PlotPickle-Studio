import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import engine from './runtime/studio.mjs';
import panel from './runtime/native/native-panel.mjs';
import {augmentNativePanel} from './runtime/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel,craftPrompt} from './runtime/native/integrated-learn-overlay.mjs';
import {createProductionNativeWorker} from './runtime/native/production-native-worker.mjs';

const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
const worker=createProductionNativeWorker(engine,html);
let storage=0;
const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'},{get(t,n){
  if(['D1','DB','BUCKET'].includes(n)){storage++; throw Error('Unexpected project storage');}
  return t[n];
}});
async function rpc(method,params={},auth=true) {
  const headers={'content-type':'application/json'};
  if(auth)headers['oai-authenticated-user-id']='preview-fixture';
  const r=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers,
    body:JSON.stringify({jsonrpc:'2.0',id:101,method,params})}),env);
  return r.json();
}
async function call(name,args={}) {
  const {result}=await rpc('tools/call',{name,arguments:args});
  assert.ok(!result.isError);
  return result.structuredContent;
}
test('both launchers and earlier paths return the full curriculum',async()=>{
  const {tools}= (await rpc('tools/list')).result;
  for(const [name,file] of [['open_chat_home','v3.0.7'],['open_studio_home','home-v3.0.7']]) {
    const uri=tools.find(t=>t.name===name)._meta.ui.resourceUri;
    assert.equal(uri,'ui://plotpickle/native-studio/'+file+'.html');
    for(const path of [uri,uri.replace('3.0.7','3')]){
      const out=(await rpc('resources/read',{uri:path})).result.contents[0].text;
      assert.equal(out,html);
      for(const needle of ['116 lessons','17 topics','Writing Craft Lab','Writers Through History',
          'Wardrobe','<title>PlotPickle Studio 3.0.7</title>','<div class="kicker studio-version">Studio 3.0.7</div>',
          '<span class="flag studio-version">PlotPickle Studio 3.0.7</span>',
          '<section class="home-hero"><div class="kicker studio-version">PlotPickle Studio 3.0.7</div>','v3.0.7-preview.1/PlotPickle-Studio-3.0.7.zip','Revise clip']) assert.ok(out.includes(needle),needle);
      assert.doesNotMatch(out,/3\.0\.[056]\b|Published 2\.1\.35|102 lessons|PLOTPICKLE 3\.0\.1/);
      assert.ok(!(await rpc('resources/read',{uri:path},false)).result?.contents);
    }
  }
  assert.doesNotThrow(()=>new Script(html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]));
  assert.equal((await rpc('server/discover')).result.serverInfo.version,'3.0.7');
});
test('116 unique lessons are read-only and the new coaching drafts preserve context',async()=>{
  const {topics,lessonCount}=await call('studio_list_lessons');
  assert.equal(lessonCount,116);
  assert.equal(topics.length,17);
  const lessons=topics.flatMap(t=>t.lessons);
  assert.equal(new Set(lessons.map(l=>l.id)).size,116);
  assert.deepEqual(lessons.map(l=>l.number).sort((a,b)=>a-b),Array.from({length:116},(_,i)=>i+1));
  for (const t of topics){
    const extension=['writers-through-history','writing-craft-lab'].includes(t.id);
    const source=extension?JSON.parse(await readFile('skills-overlay/skills/plotpickle-creative/data/learn/'+t.id+'.json','utf8')):null;
    for(const l of t.lessons){
      const x=await call('studio_get_lesson',{topic:t.id,lessonId:l.id});
      assert.equal(x.projectWritten,false);
      assert.equal(x.lesson.id,l.id);
      if(extension){
        assert.deepEqual(x.lesson,source.lessons.find(y=>y.id===l.id));
        const draft=craftPrompt(x.lesson,null);
        assert.ok(draft.includes(x.lesson.exercise));
        if(t.id==='writing-craft-lab')assert.ok(draft.includes(x.lesson.example.text));
        assert.match(draft,/Do not open a saved story/);
      }
    }
  }
  assert.equal(storage,0);
});

test('authenticated browser routes and the connection page identify this exact build',async()=>{
  const headers={'oai-authenticated-user-id':'preview-fixture'};
  for(const path of ['/studio','/studio?surface=learn','/studio?surface=editor','/MCP']){
    const response=await worker.fetch(new Request('https://fixture.invalid'+path,{headers}),env);
    assert.equal(response.status,200,path);
    const text=await response.text();
    assert.ok(text.includes('<title>PlotPickle Studio 3.0.7'),path);
    assert.ok(!text.includes('__STUDIO_RELEASE__'),path);
    assert.ok(text.includes('v3.0.7-preview.1'),path);
    if(path!=='/MCP'){
      assert.ok(text.includes('<span id="studioRelease">PlotPickle Studio 3.0.7</span>'),path);
      assert.ok(text.includes('id="appVersion">v3.0.7'),path);
    }
  }
  const signedOut=await worker.fetch(new Request('https://fixture.invalid/studio'),env);
  assert.equal(signedOut.status,302);
  assert.equal(new URL(signedOut.headers.get('location')).pathname,'/signin-with-chatgpt');
});
