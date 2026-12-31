import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {INTEGRATED_LEARN_TOPICS,OVERNIGHT_BENCHMARK_REPORTS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {craftPrompt,renderBenchmarkReader,augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const lessons=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons);
test('245 original underdog lesson, no new topic, usable reference',()=>{
  const l=lessons.find(x=>x.number===104);
  const section=l.sections.find(x=>x.heading==='Optional case study: The Human Underdog');
  assert.ok(section); assert.equal(section.points.length,6);
  assert.match(section.paragraphs.join(' '),/film-level interpretation/);
  assert.match(read('skills/plotpickle-creative/references/human-underdog.md'),/original score|original physical action/);
  assert.match(read('skills/plotpickle-elara/SKILL.md'),/human-underdog\.md/);
});
test('246 preserves 32 and adds sixteen title-labelled exact educational reports',()=>{
 assert.deepEqual(OVERNIGHT_BENCHMARK_REPORTS.map(x=>x.scoredDrafts),[16,16,16,4,16,16,16]);
 const r=OVERNIGHT_BENCHMARK_REPORTS[2];assert.equal(r.studies.length,16);
 assert.equal(new Set(r.studies.map(s=>s.title)).size,16);
 const index=read('skills/plotpickle-creative/references/overnight-benchmark-index.md');
 const html=renderBenchmarkReader(OVERNIGHT_BENCHMARK_REPORTS,esc);
 assert.match(html,/100 scored drafts across 7 dated studies/);
 for(const s of r.studies){
   const path=r.id+'-studies/'+s.id+'.md';
   assert.ok(index.includes(path));assert.equal(s.markdown,read('skills/plotpickle-creative/references/'+path));
   assert.ok(html.includes('<summary>'+esc(s.title)+'</summary>')); assert.ok(html.includes(esc(s.markdown)));
   assert.doesNotMatch(s.markdown,/libfile_|chatgpt\.com\/library|BryanHarrisScripts|appgprj_|asdk_app_sites_/i);
 }
 assert.match(html,/Consolidated scorecard and craft synthesis/);
 assert.match(r.markdown,/6,293 PDF pages/);assert.match(r.markdown,/1,996 PDF pages/);
 assert.match(read('skills/plotpickle-creative/references/screenplay-craft-calibration.md'),/fifty-two distinct scored screenplays/);
});
test('249 shared twelve adjustable lenses, context and source boundaries',()=>{
 const l=lessons.find(x=>x.number===105);
 const s=l.sections.find(x=>x.heading==='Optional PicklePsyche: Personality and Motivation');
 const c=JSON.parse(read('skills/plotpickle-creative/data/learn/character.json')).lessons.find(x=>x.number===57);
 assert.deepEqual(c.sections.find(x=>x.heading===s.heading),s);
 assert.equal(s.points.length,20);
 assert.match(s.paragraphs.join(' '),/not a ranking, psychometric test, fixed type or diagnosis/);
 const p=craftPrompt(l,{view:'Characters',pin:{title:'Fictional',projectId:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:0,expectedRevision:1},scope:{block:1,miniBlock:null}});
 assert.match(p,/Use PicklePsyche Personality and Motivation/);assert.match(p,/No ranking, fixed type or diagnosis/);
 assert.match(p,/Reverify the source/);assert.match(p,/No replacement text, rewrite, Save, Lock/);
 assert.match(craftPrompt(l,null),/Do not open a saved story/);
 const h=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 assert.match(h,/PicklePsyche \/ Personality and Motivation/);
 assert.match(read('skills/plotpickle-character-psychology/references/personality-motivation.md'),/Ensemble/);
});
