import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {Script} from 'node:vm';
import {INTEGRATED_LEARN_TOPICS,OVERNIGHT_BENCHMARK_REPORTS,LONG_MONOLOGUE_LABS,LONG_MONOLOGUE_CASES} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {renderLongMonologueLab,augmentIntegratedLearnPanel,craftPrompt,prepareCraftDraft} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),json=p=>JSON.parse(read(p));
const sha=x=>createHash('sha256').update(x).digest('hex');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const data='skills/plotpickle-creative/data/';
const source=json(data+'long-monologue-lab.v1.json');
const reference=read('skills/plotpickle-creative/references/long-monologue-lab.md');
const ids=['my-dinner-with-andre','jaws','good-will-hunting','shawshank-redemption','pulp-fiction'];
const dialogue=json(data+'learn/dialogue.json'),craft=json(data+'learn/writing-craft-lab.json');
const l69=dialogue.lessons.find(x=>x.number===69),l107=craft.lessons.find(x=>x.number===107);
const heading=source.practice.heading;
const section=l=>l.sections.filter(s=>s.heading===heading);
test('exact existing curricula and counts preserved; one original new optional section on #69 and #107',()=>{
 assert.deepEqual(source.cases.map(c=>c.id),ids);assert.deepEqual(LONG_MONOLOGUE_CASES,source.cases);
 assert.equal(section(l69).length,1);assert.deepEqual(section(l69),section(l107));
 assert.deepEqual(LONG_MONOLOGUE_LABS,{'dialogue/dialogue-speech-silence-action':section(l69)[0]});
 assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(t=>t.topic.id==='writing-craft-lab'),craft);
 for(const [lesson,old] of [[l69,'357fef5a5b9e6081fd5bf072b27c0c51676a8fdf366781025c07c90bc628b5df'],[l107,'7ad0bb0663e99685b09502171d92794bd082c8f995bd1d528dc8cd56d09a2a67']]){
  const added=json(data+'optical-editorial-practice.v1.json').sections.filter(x=>x.number===lesson.number);for(const x of added)assert.deepEqual(lesson.sections.filter(s=>s.heading===x.section.heading),[x.section]);const priorSections=lesson.sections.filter(s=>s.heading!==heading&&!added.some(x=>x.section.heading===s.heading)).map(s=>s.heading.startsWith("Optional overnight practice:")&&lesson.number===107?{...s,paragraphs:[s.paragraphs[0].split(" Fifth benchmark refinement:")[0],s.paragraphs[1].split(" Second exercise:")[0]]}:s); assert.equal(sha(JSON.stringify({...lesson,sections:priorSections})),old);
 }
 const idx=json(data+'curriculum-index.json'),manifest=json(data+'curriculum-package-manifest.json');
 assert.deepEqual([idx.lessonCount,idx.topicCount,idx.sourceCount],[116,17,162]);
 for(const t of ['dialogue','writing-craft-lab'])assert.equal(manifest.sourceFiles[t].sha256,sha(Buffer.from(read(data+'learn/'+t+'.json'))));
 const cat=json(data+'educational-screenplay-inventory.v1.json');assert.equal(cat.count,340);assert.equal(new Set(cat.files.map(x=>x.blob)).size,339);
 assert.equal(readdirSync(new URL('skills/',root),{withFileTypes:true}).filter(x=>x.isDirectory()).length,51);
 assert.equal(sha(JSON.stringify(OVERNIGHT_BENCHMARK_REPORTS.slice(0,5))),'5941e563cd8e1574807cfbdc1d3963114c9e349dbeb09246b16db0729b2bb625');
});
test('five title-specific original review links precede original analyses and exercises, duration unknown',()=>{
 assert.equal(source.reviewFirst,true);
 const urls=['https://groveatlantic.com/book/my-dinner-with-andre/','https://www.youtube.com/watch?v=u9S41Kplsbs','https://www.miramax.com/movie/good-will-hunting/','https://www.youtube.com/watch?v=hUbIsfzOjk4','https://www.miramax.com/movie/pulp-fiction/'];
 source.cases.forEach((c,i)=>{
  assert.ok(c.title.includes(['My Dinner with Andre (1981)','Jaws (1975)','Good Will Hunting (1997)','The Shawshank Redemption (1994)','Pulp Fiction (1994)'][i]));
  assert.ok(c.credit&&c.location&&c.evidence&&c.exercise&&c.performance&&c.mechanism.length>=3);
  assert.equal(c.timing,null);assert.equal(c.reviewSources[0].url,urls[i]);assert.match(c.reviewSources[0].label,/Review the original/);
  assert.match(c.evidence,/unverified|not independently|not .*verified/i);
  const part=reference.split('### '+c.title)[1].split(/^### |^## /m)[0];
  assert.ok(part.indexOf(c.reviewSources[0].url)>=0);
  assert.ok(part.indexOf(c.reviewSources[0].url)<part.indexOf('PlotPickle original craft breakdown'));
  assert.match(part,/Evidence and timing status/);
  assert.match(part,/Original fictional exercise/);
 });
 assert.match(source.timingRule,/elapsed selected passage, speaking time, pauses/);
 assert.doesNotMatch(JSON.stringify(source),/libfile_|appgprj_|asdk_app_sites_|\.mp4\b|<iframe|<video|\d{1,2}:\d{2}:\d{2}/);
 assert.match(reference,/Future PlotPickle book framework \(#239\)/);
});
test('review-first card has five prominent titles, authorized HTTPS anchors and initially collapsed breakdowns',()=>{
 for(const l of [l69,l107]){
  const html=renderLongMonologueLab(l,LONG_MONOLOGUE_CASES,esc);
  assert.equal((html.match(/data-monologue-case=/g)||[]).length,5);
  assert.equal((html.match(/<details data-monologue-breakdown>/g)||[]).length,5);
  assert.doesNotMatch(html,/<(?:script|iframe|form|video|audio)|<details[^>]*\bopen\b|javascript:/i);
  for(const c of source.cases){
   const card=html.split('data-monologue-case="'+c.id+'"')[1].split('</article>')[0];
   assert.ok(card.includes('<h3>'+esc(c.title)+'</h3>'));
   assert.ok(card.indexOf('<h4>Review the original</h4>')<card.indexOf('href='));
   assert.ok(card.indexOf('href=')<card.indexOf('<details'));
   assert.ok(card.includes(c.reviewSources[0].url.replaceAll('&','&amp;')));
   assert.match(card,/Not independently measured/);assert.ok(card.includes('rel="noopener noreferrer"'));
  }
 }
 assert.equal(renderLongMonologueLab({id:'other'},LONG_MONOLOGUE_CASES,esc),'');
 const bad=structuredClone(source.cases[0]);bad.reviewSources=[{label:'bad',url:'javascript:alert(1)',access:'bad'},{label:'bad',url:'https://attacker.example/',access:'bad'}];
 const html=renderLongMonologueLab(l69,[bad],esc);assert.doesNotMatch(html,/href=/i);
});
test('original fictional comparison and unsent #107 optional coaching, no mandatory length or added score',async()=>{
 const content=section(l107)[0].paragraphs.join(' ')+section(l107)[0].points.join(' ');
 for(const term of ['three-line','approximately one minute','concise but flat','repetitive lecture','intentional repetition','silent board member','self or someone absent','No mandatory length'])assert.ok(content.includes(term),term);
 const prompt=craftPrompt(l107,null);assert.match(prompt,/If the learner chooses optional Long Monologue practice/);assert.match(prompt,/Do not open a saved story/);assert.match(prompt,/No replacement text, rewrite, Save, Lock, generation/);
 assert.doesNotMatch(craftPrompt(craft.lessons.find(l=>l.number===105),null),/long-monologue-lab\.md/);
 let staged=0;const host={callServerTool(){throw Error('Unexpected source read')}};
 const stage=async(h,p)=>{staged++;assert.equal(p._meta['openai/message'].send,false);return 'draft-staged';};
 assert.equal(await prepareCraftDraft(host,l107,null,{stage}),'confirmation-required');
 assert.equal(await prepareCraftDraft(host,l107,null,{confirmed:true,stage}),'draft-staged');assert.equal(staged,1);
});
test('compiled existing Learn renderer exposes both #69 and #107 without new surface or automatic send',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));const start=html.indexOf('const __ppBenchmarkReports='),end=html.indexOf('nc("Home");if(window.parent',start);assert.ok(start>=0&&end>start);
 const ctx={aP:[],pP:()=>'<nav></nav>',fP:async(t,id)=>id===l69.id?{...l69,sections:l69.sections.filter(s=>s.heading!==heading)}:null,mP:l=>esc(l?.title??''),he:esc,_b:()=>{throw Error('unexpected send')}};
 new Script(html.slice(start,end)+';globalThis.actualLesson=fP;globalThis.actualRenderer=mP;').runInNewContext(ctx);
 for(const [topic,l] of [['dialogue',l69],['writing-craft-lab',l107]]){
  const actual=await ctx.actualLesson(topic,l.id),rendered=ctx.actualRenderer(actual);
  assert.match(rendered,/data-long-monologue-lab/);assert.equal((rendered.match(/data-monologue-case=/g)||[]).length,5);
 }
 assert.doesNotMatch(ctx.actualRenderer({id:'other',title:'Other'}),/data-long-monologue-lab/);
});
test('actual isolated host returns both existing lesson records and native Learn resource, read-only synthetic identity',async()=>{
 const root=new URL('../dist/trial/runtime/',import.meta.url);
 const {default:engine}=await import(new URL('studio.mjs',root));
 const {default:hostPanel}=await import(new URL('native/native-panel.mjs',root));
 const {augmentNativePanel:hostWardrobe}=await import(new URL('native/wardrobe-native-overlay.mjs',root));
 const {augmentIntegratedLearnPanel:hostLearn}=await import(new URL('native/integrated-learn-overlay.mjs',root));
 const {createProductionNativeWorker}=await import(new URL('native/production-native-worker.mjs',root));
 const html=hostLearn(hostWardrobe(hostPanel)),worker=createProductionNativeWorker(engine,html);
 const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'},{get(t,k){if(['D1','DB','BUCKET'].includes(k))throw Error('Unexpected private storage');return t[k];}});
 async function rpc(method,params={}){
  const r=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'qa-monologue-fictional'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),env);
  const x=await r.json();assert.equal(x.error,undefined,JSON.stringify(x.error));assert.equal(x.result?.isError??false,false);return x.result;
 }
 for(const [topic,lesson] of [['dialogue',l69],['writing-craft-lab',l107]]){
  const r=await rpc('tools/call',{name:'studio_get_lesson',arguments:{topic,lessonId:lesson.id}}),payload=r.structuredContent??JSON.parse(r.content[0].text);
  assert.equal(payload.projectWritten,false);assert.deepEqual(section(payload.lesson),section(lesson));
 }
 const {tools}=await rpc('tools/list');const home=tools.find(x=>x.name==='open_studio_home');
 const resource=await rpc('resources/read',{uri:home._meta.ui.resourceUri});const received=resource.contents[0].text;
 assert.ok(received.includes('LONG_MONOLOGUE')||received.includes('data-long-monologue-lab'));
 for(const c of LONG_MONOLOGUE_CASES)assert.ok(received.includes(c.reviewSources[0].url));
 const r=await rpc('tools/call',{name:'studio_list_lessons',arguments:{}}),payload=r.structuredContent??JSON.parse(r.content[0].text);
 assert.equal(payload.lessonCount,116);assert.equal(payload.topics.length,17);
});
test('existing specialist routes, no new skill, source or media',()=>{
 for(const name of ['dialogue-shape','elara','creative','writer','director','creative-editor','creative-reviewer']){
  const s=read('skills/plotpickle-'+name+'/SKILL.md');assert.equal((s.match(/Optional Long Monologue Lab \(#287\)/g)||[]).length,1);
  assert.match(s,/long-monologue-lab\.md/);
 }
 assert.match(read('skills/plotpickle-dialogue-shape/SKILL.md'),/Hold the Floor: The One-Minute Monologue/);
 assert.doesNotMatch(reference,/libfile_|appgprj_|asdk_app_sites_/);
});
