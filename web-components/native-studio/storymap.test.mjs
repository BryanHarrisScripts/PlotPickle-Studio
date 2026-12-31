import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {gunzipSync} from 'node:zlib';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {nativeLaunch,safeNativeRoute} from './native-launch.mjs';
import {createStoryMap,bookLinks} from './storymap.mjs';
import {INTEGRATED_LEARN_TOPICS} from './integrated-learn-lessons.mjs';

const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
const fixture=()=>({
 pin:{projectId:'synthetic-signal',title:'Signal <Pier> '+ 'West '.repeat(30),sourceRevision:3,studioRevision:9,ppfSha256:'f'.repeat(64),screenplayVersion:'Test',sourceUpdatedAt:'2026-12-28'},
 blocks:[{number:1,title:'A buoy goes dark',minis:[{number:1,title:'Storm'}]},{number:24,sourcePresent:false}],
 shots:[{block:1,mini:1,shot:9,engineShot:52,sha256:'a'.repeat(64),verifiedNativeSave:true}],
 clips:{video:[{engineShot:52,sha256:'a'.repeat(64)}]},pages:[],unpagedPassages:[{block:1,mini:1,text:'A ferry flashes twice.'}]
});
const section=(start,end)=>{
 const i=html.indexOf(start),j=html.indexOf(end,i);
 assert.ok(i>=0&&j>i,start);return html.slice(i,j);
};
test('native entry, saved-story resume and explicit grid/editor routes',async()=>{
 for(const script of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g))new Script(script[1]);
 const routes=JSON.parse(html.match(/Dh=Object.freeze\((\[\[.*?\]\])\),cr=null/)[1]);
 assert.equal(routes.flatMap(([,items])=>items).length,21);
 for(const [surface,view] of Object.entries({map:'StoryMap',storyboard:'StoryMap',grid:'Storyboard'})){
  const launch=nativeLaunch('open_studio_surface',{surface});
  assert.equal(safeNativeRoute(launch).view,view);
  assert.equal(new Function('Xg','e',section('function $g(','var Ch=')+';return $g(e)')({[surface]:{page:'Storyboard',view}},launch).view,view);
  assert.ok(html.includes(surface+':{page:"Storyboard",view:"'+view+'"}'));
 }
 assert.equal(nativeLaunch('open_studio_review_editor').view,'Editor');
 assert.equal(nativeLaunch('open_studio_home').page,'Home');
 const story=fixture(),calls=[];
 const resume=new Function('Ae','Ns',`
  let Z={callServerTool:true},Fg=false,J,Bt,Tt,ue,oe,sc,G,Ms=0,Re="Library",Qt={},Ls=()=>{},F=()=>({classList:{remove(){}}});
  const __ppNav={consume:f=>f};
  ${section('async function oO(','var qg=')}
  return async()=>{await oO({dataset:{prodCatalog:'resume',prodId:'signal',prodSourceRevision:String(Ae.catalogue.projects[0].sourceRevision),prodSourceSha:Ae.catalogue.projects[0].ppfSha256}});return {J,Tt,ue,oe}}
 `)({refresh:async()=>{},catalogue:{projects:[{catalogId:'signal',active:true,sourceRevision:story.pin.sourceRevision,ppfSha256:story.pin.ppfSha256}]},resume:async id=>{calls.push(id);return story}},view=>calls.push(view));
 const loaded=await resume();
 assert.deepEqual(calls,['signal','StoryMap']);assert.equal(loaded.J,story);assert.equal(loaded.Tt,story.pin);
 assert.ok(loaded.ue&&loaded.oe);
});
test('one-click inactive saved-story resume verifies the exact card; stale or fenced selection never opens',async()=>{
 const story=fixture(),calls=[],entry={catalogId:'signal',active:false,sourceRevision:story.pin.sourceRevision,ppfSha256:story.pin.ppfSha256};
 const run=new Function('Ae','Ns',`
   let Z={callServerTool:true},Fg=false,J,Bt,Tt,ue,oe,sc,G,Ms=0,Re="Library",Qt={},Ls=()=>{},notice='',F=()=>({isConnected:true,classList:{remove(){}},set textContent(t){notice=t},get textContent(){return notice}});
   const __ppNav={consume:f=>f};
   ${section('async function oO(','var qg=')}
   return async sha=>{await oO({isConnected:true,dataset:{prodCatalog:'resume-saved',prodId:'signal',prodSourceRevision:String(Ae.catalogue.projects[0].sourceRevision),prodSourceSha:sha}});return {J,Tt,ue,oe,notice}}
 `);
 const ae={refresh:async()=>calls.push('refresh'),catalogue:{projects:[entry]},verify:async id=>calls.push('verify:'+id),open:async(id,opts)=>{assert.equal(opts.confirmed,true);calls.push('open:'+id);return story}};
 const invoke=run(ae,view=>calls.push(view)),result=await invoke(entry.ppfSha256);assert.deepEqual(calls,['refresh','verify:signal','open:signal','StoryMap']);assert.equal(result.J,story);
 calls.length=0;const stopped=await run(ae,view=>calls.push(view))((entry.ppfSha256[0]==='f'?'e':'f').repeat(64));assert.deepEqual(calls,['refresh']);assert.equal(stopped.J,undefined);assert.match(stopped.notice,/changed or unavailable/);
 calls.length=0;const blocked=await run({...ae,open:async()=>{calls.push('blocked');throw Error('Interrupted write; recovery required')}},view=>calls.push(view))(entry.ppfSha256);assert.deepEqual(calls,['refresh','verify:signal','blocked']);assert.equal(blocked.J,undefined);assert.match(blocked.notice,/Interrupted write/);
});
test('scaffold, independent evidence, unavailable state and safe titles',()=>{
 const d=fixture(),map=createStoryMap(bookLinks,{}),s=d.shots[0];
 const result=map.render(d,{block:1,miniBlock:1});
 assert.match(result,/Signal &lt;Pier&gt;/);
 for(const [k,n] of Object.entries({seq:3,pair:3,slots:1}))assert.equal(result.split('class="'+k+'"').length-1,n);
 assert.equal(result.match(/data-map="p\d+"/g).length,25);
 assert.equal(result.match(/data-map="m\d+"/g).length,4);
 assert.equal(result.match(/aria-label="Shot \d+ · Empty"/g).length,24);
 assert.deepEqual(map.evidence(d,s),['Saved','Placed']);
 assert.deepEqual(map.evidence(d,{...s,verifiedNativeSave:false,verifiedHumanApproval:true,verifiedNativeLock:true}),['Approved','Locked','Placed']);
 assert.deepEqual(map.evidence(d,{origin:'studio-working-copy',storageVerified:true}),['Working copy']);
 assert.deepEqual(map.evidence({},null),['Unknown']);
 assert.deepEqual(map.evidence(d,{...s,sha256:'b'.repeat(64)}),['Saved','Placement unknown']);
 assert.deepEqual(map.evidence({...d,clips:{video:[{engineShot:52,sha256:null}]}},s),['Saved','Placement unknown']);
 assert.equal(bookLinks.find(b=>b.block===19).lesson,'dialogue-breath-test-lab');
 assert.match(map.render(d,{act:4}),/Unplanned/);
});
test('integrated handlers, all 24 books, return, exact scope, shot handoff and stale callback',async()=>{
 const d=fixture(),original=structuredClone(d);
 const data=JSON.parse(gunzipSync(Buffer.from(html.match(/sP="([^"]+)/)[1],'base64')));
 let map,article,scope,shot;
 const root={querySelector:sel=>sel==='.pp-map'?map:{focus(){},click(){return click(sel.split('"')[1])}}};
 function render(){
  map={querySelector:sel=>sel==='article'?article:root.querySelector(sel)};
  article={isConnected:true};scope=app.scope();map.innerHTML=app.map.render(d,scope);app.map.mount(root,d,scope);
 }
 function click(id){return map.onclick({target:{closest:()=>({dataset:{map:id}})}})}
 const app=new Function('J','ci','Ve','go','j6','__ppIntegratedLessons',`
 let oe=true,ue=true,ne="StoryMap",Ar=false,Qt={},gr={},Wt={},Ot={},G={},Ns=v=>go(v,G.shot),yr=()=>{},ar=()=>[],Ls=()=>{},ye=()=>({act:+Qt.value||null,sequence:+gr.value||null,block:+Wt.value||null,miniBlock:+Ot.value||null});
 ${section('const __ppMap=','function Ns(')}
 return {map:__ppMap,scope:ye}
 `)(d,render,render,(v,n)=>shot=[v,n],async()=>data,INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons));
 render();
 assert.equal(new Set(bookLinks.map(x=>x.id)).size,24);
 for(const b of bookLinks){
  const act=Math.ceil(b.block/6);await click('a'+act);
  assert.ok(map.innerHTML.includes('Learn / Book '+b.id.slice(-2)+' — '+b.subject));
  await click(b.id);
  assert.match(map.innerHTML,/Planned book/);assert.match(article.innerHTML,/Exercise/);
  await click('back');assert.deepEqual(scope,{act,sequence:Math.ceil(b.block/2),block:b.block,miniBlock:null});
 }
 await click('s12');await click('b24');await click('m4');await click('p25');
 assert.deepEqual(shot,['Storyboard',25]);assert.equal(scope.miniBlock,4);
 assert.deepEqual(d,original);
 const pending=click('book-24');d.pin.studioRevision++;await pending;
 assert.equal(article.innerHTML,undefined);
});
