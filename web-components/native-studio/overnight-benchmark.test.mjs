import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {Script} from 'node:vm';
import {INTEGRATED_LEARN_TOPICS, OVERNIGHT_BENCHMARK_REPORTS} from './integrated-learn-lessons.mjs';
import {renderBenchmarkReader, augmentIntegratedLearnPanel, craftPrompt} from './integrated-learn-overlay.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import panel from './native-panel.mjs';
import {storyPrompt} from './story-intake.mjs';
const read=(p)=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
test('both complete teaching reports match the Markdown bundled in the Creative skill and expose no account identifiers',()=>{
 assert.ok(OVERNIGHT_BENCHMARK_REPORTS.length>=2);
 for(const r of OVERNIGHT_BENCHMARK_REPORTS){
  assert.equal(r.markdown,read('skills/plotpickle-creative/references/'+r.id+'.md'));
  const rows=r.markdown.split(/## (?:Ranked|Complete) scorecard/)[1].split('\n## ')[0].split('\n').filter(l=>/^\|\s*\d+\s*\|/.test(l));
  assert.equal(rows.length,r.scoredDrafts);
  assert.doesNotMatch(r.markdown,/libfile_|chatgpt\.com\/library|Bryan Harris|appgprj_|asdk_app_sites_/);
 }
 assert.match(OVERNIGHT_BENCHMARK_REPORTS[0].markdown,/2,107 PDF pages/);
 assert.match(OVERNIGHT_BENCHMARK_REPORTS[1].markdown,/2,190 assessed PDF pages/);
});
test('read-only native Learn navigation and rendering use the existing lesson route',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
 assert.doesNotThrow(()=>new Script(script));
 assert.match(script,/data-topic="writing-craft-lab" data-lesson="precision-inference-lab">Overnight screenplay benchmarks/);
 assert.match(script,/l\.id==="precision-inference-lab"\?__ppBenchmarkReader/);
 const rendered=renderBenchmarkReader(OVERNIGHT_BENCHMARK_REPORTS,esc);
 for(const r of OVERNIGHT_BENCHMARK_REPORTS)assert.ok(rendered.includes(esc(r.markdown)));
 assert.doesNotMatch(rendered,/<script|<iframe|<form|<button|data-coach-lesson/);
 assert.match(renderBenchmarkReader([{markdown:'<script>alert(1)</script>',title:'<img>'}],esc),/&lt;script&gt;/);
 const lesson=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons).find(l=>l.id==='precision-inference-lab');
 assert.match(craftPrompt(lesson,null),/Do not open a saved story/);
});
test('new-story and existing-review routes share the nine lenses without expanding the rubric or skills',()=>{
 const guidance=read('skills/plotpickle-creative/references/screenplay-craft-calibration.md');
 for(const label of ['Pacing','Dialogue','Writing style','Action language','Character psychology','Scene purpose','Audience knowledge','Setup and payoff','Visual and sonic storytelling']) assert.match(guidance,new RegExp(label));
 for(const name of ['plotpickle-elara','plotpickle-writer','plotpickle-creative']){
  assert.match(read('skills/'+name+'/SKILL.md'),/new.story|new premise/i);
  assert.match(read('skills/'+name+'/SKILL.md'),/screenplay-craft-calibration\.md/);
 }
 assert.match(guidance,/not all nine by default/);
 assert.match(guidance,/turning point changes available choices or stakes/);
 assert.match(guidance,/familiar world from the new rules or pressures/);
 assert.match(guidance,/conflict between incompatible objectives/);
 assert.match(guidance,/six existing rubric dimensions remain unchanged/);
 assert.match(guidance,/no replacement text without an explicit rewrite request/);
 assert.equal(JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json')).lessonCount,116);
});


test('new and life-story prompts use optional benchmark guidance; resume never starts a premise',()=>{
 for(const intent of ['new','once']){const p=storyPrompt(intent,null); assert.match(p,/one or two relevant lenses/);assert.match(p,/overnight screenplay craft calibration/);assert.match(p,/Ask one question at a time/);assert.match(p,/without separate approval/);}
 assert.doesNotMatch(storyPrompt('continue',null),/overnight screenplay craft calibration/);
 assert.match(storyPrompt('continue',null),/Do not start a premise interview/);
});

test('executed native overlay resolves both reports through the actual Learn route',async()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const start=html.indexOf('const __ppBenchmarkReports=');
 const end=html.indexOf('nc("Home");if(window.parent',start);
 assert.ok(start>=0&&end>start);
 const ctx={aP:[],pP:()=>'<nav></nav>',fP:async()=>null,mP:()=>'<h2>Original lesson</h2>',he:esc,_b:()=>{throw Error('unexpected send')}};
 const vm=new Script(html.slice(start,end)+';globalThis.actualNav=pP;globalThis.actualLesson=fP;globalThis.actualRenderer=mP;');
 vm.runInNewContext(ctx);
 assert.match(ctx.actualNav('screenplay-study','study'),/data-topic="writing-craft-lab" data-lesson="precision-inference-lab"/);
 const lesson=await ctx.actualLesson('writing-craft-lab','precision-inference-lab');
 const result=ctx.actualRenderer(lesson);
 assert.match(result,/Overnight screenplay benchmarks/);
 for(const r of OVERNIGHT_BENCHMARK_REPORTS)assert.ok(result.includes(esc(r.markdown)));
 assert.match(result,/Original lesson/);
 assert.doesNotMatch(ctx.actualRenderer({id:'other'}),/Overnight screenplay benchmarks/);
});

test('future dated studies expand the archive count without changing the reader',()=>{
 const reports=[...OVERNIGHT_BENCHMARK_REPORTS,{title:'Next fictional study',scoredDrafts:1,markdown:'Original teaching notes only.'}];
 const out=renderBenchmarkReader(reports,esc);
 assert.match(out,new RegExp(String(reports.reduce((n,r)=>n+r.scoredDrafts,0))+' scored drafts across '+reports.length+' dated studies'));
 assert.match(out,/Next fictional study/);
});

test('each dated Markdown report is in the archive and no title is scored twice',()=>{
 const files=readdirSync(new URL('../../skills/plotpickle-creative/references/',import.meta.url)).filter(n=>/^overnight-benchmark-\d{4}-\d{2}-\d{2}(?:-evening)?\.md$/.test(n)).sort((a,b)=>a.slice(20,30).localeCompare(b.slice(20,30))||Number(a.includes("-evening"))-Number(b.includes("-evening")));
 assert.deepEqual(OVERNIGHT_BENCHMARK_REPORTS.map(r=>r.id+'.md'),files);
 const seen=new Set();
 for(const r of OVERNIGHT_BENCHMARK_REPORTS){
  assert.match(read('skills/plotpickle-creative/references/overnight-benchmark-index.md'),new RegExp(r.id+'\\.md'));
  const section=r.markdown.split(/## (?:Ranked|Complete) scorecard/)[1].split('\n## ')[0];
  for(const match of section.matchAll(/^\|\s*\d+\s*\|\s*([^|]+?)\s*\|/gm)){
   const key=match[1].trim().toLowerCase();
   assert.ok(!seen.has(key),'Duplicate scored title '+key);
   seen.add(key);
  }
 }
 assert.equal(seen.size,OVERNIGHT_BENCHMARK_REPORTS.reduce((n,r)=>n+r.scoredDrafts,0));
});
