import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {Script} from 'node:vm';
import {INTEGRATED_LEARN_TOPICS,OVERNIGHT_BENCHMARK_REPORTS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {augmentIntegratedLearnPanel,craftPrompt,prepareCraftDraft} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const json=p=>JSON.parse(read(p));
const data='skills/plotpickle-creative/data/';
const canon=json(data+'second-viewing-practice.v1.json');
const topic=json(data+'learn/writing-craft-lab.json');
const lesson=topic.lessons.find(l=>l.id==='reader-expectation-lab');
const native=INTEGRATED_LEARN_TOPICS.find(t=>t.topic.id==='writing-craft-lab');
const sha=x=>createHash('sha256').update(x).digest('hex');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
test('one original opt-in section in existing Reader Lab, earlier sections and rubric retained',()=>{
 assert.equal(lesson.number,104);
 assert.deepEqual(lesson.sections.filter(s=>s.heading===canon.section.heading),[canon.section]);
 assert.deepEqual(native,topic);
 const added=json(data+"dramatic-inference-practice.v1.json").sections.filter(a=>a.lessonId===lesson.id);for(const a of added)assert.deepEqual(lesson.sections.filter(s=>s.heading===a.section.heading),[a.section]); const old={...lesson,sections:lesson.sections.filter(s=>s.heading!==canon.section.heading&&!added.some(a=>a.section.heading===s.heading))};
 assert.equal(sha(JSON.stringify(old)),'e21511563e7c0a96612d3cb036f3de46042eef69794040356d0d8fe8eb3ef08a');
 const idx=json(data+'curriculum-index.json'),manifest=json(data+'curriculum-package-manifest.json');
 assert.deepEqual([idx.lessonCount,idx.topicCount,idx.sourceCount],[116,17,162]);
 const raw=Buffer.from(read(data+'learn/writing-craft-lab.json'));
 assert.equal(manifest.sourceFiles['writing-craft-lab'].sha256,sha(raw));
 assert.equal(manifest.sourceFiles['writing-craft-lab'].sizeBytes,raw.length);
 const inventory=json(data+'educational-screenplay-inventory.v1.json');
 assert.equal(inventory.count,340);assert.equal(new Set(inventory.files.map(f=>f.blob)).size,339);
 assert.deepEqual(OVERNIGHT_BENCHMARK_REPORTS.map(r=>r.scoredDrafts),[16,16,16,4,16,16,16]);
 assert.equal(readdirSync(new URL('skills/',root),{withFileTypes:true}).filter(x=>x.isDirectory()).length,51);
});
test('one optional unsent prompt, explicitly scoped, no project read from Learn alone',async()=>{
 const prompt=craftPrompt(lesson,null);
 assert.match(prompt,/Do not open a saved story/);assert.match(prompt,/If the learner chooses optional Second Viewing/);
 assert.match(prompt,/No replacement text, rewrite, Save, Lock, generation/);
 assert.equal((prompt.match(/second-viewing\.md/g)||[]).length,1);
 const other=topic.lessons.find(l=>l.number===105);
 assert.doesNotMatch(craftPrompt(other,null),/second-viewing\.md/);
 const pin={title:'Fictional glove',projectId:'qa-only',ppfSha256:'a'.repeat(64),sourceRevision:2,expectedRevision:3};
 const saved={pin,scope:{block:1,miniBlock:1},view:'Storyboard'};
 assert.match(craftPrompt(lesson,saved),/Reverify the source and selected scope/);
 assert.match(craftPrompt(lesson,saved),/Block 1 · Mini-Block 1/);
 let called=0,staged=0;
 const host={callServerTool(){called++;throw Error('Unexpected source read')}};
 const stage=async(h,p)=>{staged++;assert.equal(p._meta['openai/message'].send,false);assert.match(p.content[0].text,/Second Viewing/);return 'draft-staged'};
 assert.equal(await prepareCraftDraft(host,lesson,null,{stage}),'confirmation-required');
 assert.equal(await prepareCraftDraft(host,lesson,null,{confirmed:true,stage}),'draft-staged');
 assert.equal(called,0);assert.equal(staged,1);
});
test('compiled existing Learn reader exposes the second-viewing section through #104, no separate surface',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const start=html.indexOf('const __ppBenchmarkReports='),end=html.indexOf('nc("Home");if(window.parent',start);
 assert.ok(start>=0&&end>start);
 const ctx={aP:[],pP:()=>'<nav></nav>',fP:async()=>null,mP:l=>esc(l.sections?.map(x=>x.heading).join(';')??''),he:esc,_b:()=>{throw Error('unexpected send')}};
 new Script(html.slice(start,end)+';globalThis.actualLesson=fP;globalThis.actualRenderer=mP;').runInNewContext(ctx);
 const l=await ctx.actualLesson('writing-craft-lab','reader-expectation-lab');
 assert.deepEqual(JSON.parse(JSON.stringify(l.sections.filter(s=>s.heading===canon.section.heading))),[canon.section]);
 assert.match(ctx.actualRenderer(l),/Optional Reader Lab: The Art of the Second Viewing/);
 assert.doesNotMatch(ctx.actualRenderer(l),/Overnight screenplay benchmarks/);
});
test('source-aware skill routes and teaching guardrails are explicit',()=>{
 const ref=read('skills/plotpickle-creative/references/second-viewing.md');
 for(const term of ['plausible first reading','First pass','Informed pass','literal function','emotional or thematic question','chronological','navigation and planning aids','familiar-reader simulation','never fabricate evidence','No auto-generation','four Acts and 24 Blocks'])
  assert.ok(ref.includes(term),term);
 for(const name of ['elara','creative','writer','director','cinematographer','creative-editor','creative-reviewer']){
  const s=read('skills/plotpickle-'+name+'/SKILL.md');
  assert.equal((s.match(/Optional second-viewing practice \(#286\)/g)||[]).length,1,name);
  assert.match(s,/second-viewing\.md/);
 }
 assert.match(ref,/exact public interview and post attribution is not independently established/);
 assert.doesNotMatch(ref,/libfile_|appgprj_|asdk_app_sites_/);
});
