import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {INTEGRATED_LEARN_TOPICS,PRODUCTION_CRAFT_LABS,OVERNIGHT_BENCHMARK_REPORTS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {craftPrompt,prepareCraftDraft,augmentIntegratedLearnPanel,withProductionCraftSection} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import {bookLinks} from '../web-components/native-studio/storymap.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const learn=t=>JSON.parse(read('skills/plotpickle-creative/data/learn/'+t+'.json'));
const visual=learn('visual-storytelling'),craft=learn('writing-craft-lab');
const l=(topic,n)=>topic.lessons.find(x=>x.number===n);
const motion=l(visual,100),editing=l(visual,97),sound=l(craft,107);
const block=(x,h)=>x.sections.find(s=>s.heading.startsWith(h));
const text=s=>JSON.stringify(s);
const pin={title:'Fictional Last Light',projectId:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:1,expectedRevision:2};
const scope={block:17,miniBlock:1};
test('original canon and all three books connect to existing Learn routes without duplicate topics',()=>{
 assert.equal(bookLinks.length,24);assert.equal(bookLinks[16].lesson,l(visual,95).id);
 assert.match(text(l(visual,95)),/Continue to Learn #100/);
 assert.equal(bookLinks[18].lesson,sound.id);assert.equal(bookLinks[19].lesson,editing.id);
 assert.deepEqual(PRODUCTION_CRAFT_LABS['visual-storytelling/'+motion.id],block(motion,'Optional Motion Lab'));
 assert.deepEqual(PRODUCTION_CRAFT_LABS['visual-storytelling/'+editing.id],block(editing,'Optional Editing Lab'));
 const oldMotion={...motion,sections:motion.sections.slice(0,-1)};
 const oldEditing={...editing,sections:editing.sections.slice(0,-1)};
 assert.deepEqual(withProductionCraftSection(oldMotion),motion);
 assert.deepEqual(withProductionCraftSection(oldEditing),editing);
 const cached={...oldMotion};delete cached.topic;const expected={...motion};delete expected.topic;assert.deepEqual(withProductionCraftSection(cached,PRODUCTION_CRAFT_LABS,'visual-storytelling'),expected);
 assert.deepEqual(withProductionCraftSection(motion),motion);
 assert.match(augmentIntegratedLearnPanel(augmentNativePanel(panel)),/__ppOriginalLessonRender/);
 assert.deepEqual(PRODUCTION_CRAFT_LABS['visual-storytelling/'+l(visual,95).id],l(visual,95).sections.at(-1));
 assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(t=>t.topic.id===craft.topic.id),craft);
 assert.equal(OVERNIGHT_BENCHMARK_REPORTS.slice(0,6).reduce((a,b)=>a+b.scoredDrafts,0),84);
 const idx=JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json'));
 assert.equal(idx.lessonCount,116);assert.equal(idx.topicCount,17);assert.equal(idx.sourceCount,162);
});
test('original exercises cover motion, cue perspective and sound bridges with exact frame math',()=>{
 const m=text(block(motion,'Optional Motion Lab')),s=text(block(sound,'Optional Sound Lab')),e=text(block(editing,'Optional Editing Lab'));
 for(const str of ['192 frames','[0,192)','axis','eyeline','static','without','reveal','continuity'])assert.ok(m.includes(str),str);
 for(const str of ['cue sheet','interior room tone','dry, crowded, balanced','intelligibility','No recreation of copyrighted music','cue-plan exercise only','OpenAI-first'])assert.ok(s.includes(str),str);
 for(const str of ['J-cut','L-cut','frame 84','picture changes at 96','frame 108','half-open','No automatic','verified audio handles'])assert.ok(e.includes(str),str);
 assert.equal(8*24,192);assert.equal((96-0)+(144-96)+(192-144),192);
 assert.equal((72-0)+(144-72)+(192-144),192);assert.equal(96-84,12);assert.equal(108-96,12);
});
test('existing contextual read-only coaching routes to optional labs without auto-send or writes',async()=>{
 for(const [n,view,needle] of [[105,'Motion','Optional Motion Lab'],[109,'Editor','Optional Editing Lab'],[107,'Voices','Optional Sound Lab'],[107,'Foley','Optional Sound Lab'],[107,'Music','Optional Sound Lab']]){
  const current={pin,scope,view},lesson=l(craft,n),p=craftPrompt(lesson,current);
  assert.ok(p.includes(needle),view);assert.match(p,/Reverify the source/);assert.match(p,/No replacement text, rewrite, Save, Lock/);
  let calls=0,staged=0;const host={callServerTool:async({name})=>{calls++;assert.equal(name,'studio_get_state');return {structuredContent:{revision:2,project:{id:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:1}}}}};
  const stage=async(h,m)=>{staged++;assert.equal(h,host);assert.equal(m._meta['openai/message'].send,false);return 'draft-staged'};
  assert.equal(await prepareCraftDraft(host,lesson,current,{stage}),'confirmation-required');
  assert.equal(calls,0);assert.equal(staged,0);
  assert.equal(await prepareCraftDraft(host,lesson,current,{confirmed:true,stage}),'draft-staged');
  assert.equal(await prepareCraftDraft(host,lesson,{...current,pin:{...pin,expectedRevision:3}},{confirmed:true,stage}),'stale');
  assert.equal(staged,1);
 }
 const rev=craftPrompt(l(craft,105),{pin,scope,view:'MotionRevision'});assert.match(rev,/controlled clip revision/);assert.doesNotMatch(rev,/Optional Motion Lab/);
 const rendered=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 assert.match(rendered,/Optional Sound Lab/);assert.match(rendered,/Optional Motion Lab/);assert.match(rendered,/Optional Editing Lab/);
 const ref=read('skills/plotpickle-creative/references/production-craft-labs.md');
 for(const word of ['CozyClay','Draft to Take','Nomi','Film Engine','No provider credentials','OpenAI'])assert.ok(ref.includes(word));
 for(const skill of ['plotpickle-elara','plotpickle-creative','plotpickle-assets','plotpickle-editor','plotpickle-animation-motion-v1','plotpickle-creative-editor'])assert.match(read('skills/'+skill+'/SKILL.md'),/production-craft-labs\.md/);
});
test('private actual Studio worker serves exact three sections and preserves read-only catalogue',async()=>{
 const root=new URL('../dist/trial/runtime/',import.meta.url);
 assert.ok(existsSync(root),'Stage independently verified release kit with sync_production_craft_labs.py first');
 const {default:engine}=await import(new URL('studio.mjs',root));
 const {default:html}=await import(new URL('native/native-panel.mjs',root));
 const {augmentNativePanel:wardrobe}=await import(new URL('native/wardrobe-native-overlay.mjs',root));
 const {augmentIntegratedLearnPanel:augment}=await import(new URL('native/integrated-learn-overlay.mjs',root));
 const {createProductionNativeWorker}=await import(new URL('native/production-native-worker.mjs',root));
 const worker=createProductionNativeWorker(engine,augment(wardrobe(html)));
 const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'},{get(t,k){if(['D1','DB','BUCKET'].includes(k))throw Error('unexpected storage');return t[k]}});
 async function rpc(name,args={}) {
  const req=new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'production-craft-fixture'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})});
  const result=(await (await worker.fetch(req,env)).json()).result;
  assert.equal(result?.isError??false,false,name);return result.structuredContent??JSON.parse(result.content[0].text);
 }
 for(const [topic,item,heading] of [['visual-storytelling',motion,'Optional Motion Lab'],['visual-storytelling',editing,'Optional Editing Lab'],['writing-craft-lab',sound,'Optional Sound Lab']]){
  const payload=await rpc('studio_get_lesson',{topic,lessonId:item.id});
  assert.equal(payload.projectWritten,false);assert.deepEqual(block(payload.lesson,heading),block(item,heading));
  // Use the actual existing native lesson renderer with pure stand-ins for small helpers.
  const renderText=augment(wardrobe(html));
  const i=renderText.indexOf('function mP('),j=renderText.indexOf('var F=',i);
  assert.ok(i>=0&&j>i);
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const render=new Function('he','ge','Xo','Ht','ab','mr',renderText.slice(i,j)+';return mP')(
    esc,x=>'<p>'+esc(x)+'</p>',xs=>'<ul>'+(xs??[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>',(a,b)=>'<section><h3>'+esc(a)+'</h3>'+b+'</section>',()=>'<section>A/B fixture</section>',(t,u)=>esc(t));
  const output=render(payload.lesson);
  assert.ok(output.includes(block(item,heading).heading));
  assert.ok(output.includes('The Last Light'));
  assert.match(output,/No project writes/);
 }
 const camera=await rpc('studio_get_lesson',{topic:'visual-storytelling',lessonId:l(visual,95).id});
 assert.deepEqual(camera.lesson.sections.at(-1),l(visual,95).sections.at(-1));
 const catalog=await rpc('studio_list_lessons');assert.equal(catalog.lessonCount,116);assert.equal(catalog.topics.length,17);
 const finder=await rpc('studio_find_screenplay_references',{query:'Toy Story 5 (2026)'});
 assert.equal(finder.repository.indexedFiles,340);assert.equal(finder.repository.matchCount,1);
});
