import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {CINEMATIC_LOOK_RECIPES,FILM_RESPONSE_RECIPES,EDITORIAL_DECISIONS,ILLUSTRATION_FAMILIES,PRODUCTION_CRAFT_LABS,CINEMATIC_LOOK_LABS} from './integrated-learn-lessons.mjs';
import {renderPracticeGuide} from './studio-design-overlay.mjs';
import {withProductionCraftSection,augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import panel from './native-panel.mjs';
const data=JSON.parse(readFileSync(new URL('../../skills/plotpickle-creative/data/editorial-illustration-labs.v1.json',import.meta.url)));
const lookData=JSON.parse(readFileSync(new URL('../../skills/plotpickle-creative/data/cinematic-look-recipes.v1.json',import.meta.url)));
const curriculum=JSON.parse(readFileSync(new URL('../../skills/plotpickle-creative/data/learn/visual-storytelling.json',import.meta.url)));
const idx=JSON.parse(readFileSync(new URL('../../skills/plotpickle-creative/data/curriculum-index.json',import.meta.url)));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
test('canonical twenty editorial decisions and ten illustration families remain unique, original and distinct from preserved 13+10',()=>{
 assert.deepEqual(EDITORIAL_DECISIONS,data.editing);assert.deepEqual(ILLUSTRATION_FAMILIES,data.illustration);
 const all=[...EDITORIAL_DECISIONS,...ILLUSTRATION_FAMILIES];assert.equal(all.length,30);assert.equal(new Set(all.map(x=>x.id)).size,30);
 assert.deepEqual(CINEMATIC_LOOK_RECIPES,lookData.recipes);assert.equal(CINEMATIC_LOOK_RECIPES.length,13);
 assert.deepEqual(FILM_RESPONSE_RECIPES,lookData.filmResponses);assert.equal(FILM_RESPONSE_RECIPES.length,10);
 assert.ok(data.attribution.source.includes('unresolved'));assert.equal(idx.lessonCount,116);assert.equal(idx.topicCount,17);
});
test('exact existing Learn #17 and #97 sections preserve old guidance, provide canonical additions and idempotent overlay',()=>{
 for(const [n,source,kind,prefix] of [[17,ILLUSTRATION_FAMILIES,CINEMATIC_LOOK_LABS,'PicklePalette illustration family — '],[97,EDITORIAL_DECISIONS,PRODUCTION_CRAFT_LABS,'PickleCut decision practice — ']]){
  const l=curriculum.lessons.find(x=>x.number===n),section=kind['visual-storytelling/'+l.id];
  assert.deepEqual(section,l.sections.find(x=>x.heading===section.heading));
  for(const row of source){const points=section.points.filter(x=>x.startsWith(prefix)&&x.includes('['+row.id+']'));assert.equal(points.length,1);for(const value of Object.values(row))assert.ok(points[0].includes(value));}
  assert.deepEqual(withProductionCraftSection(l),l);
  assert.deepEqual(withProductionCraftSection({...l,sections:l.sections.filter(x=>x.heading!==section.heading)}),l);
 }
 const rhythm=EDITORIAL_DECISIONS.find(x=>x.id==='cut-to-musical-rhythm');
 assert.match(rhythm.evidence,/Original or authorized audio only/);assert.match(rhythm.evidence,/silent timeline/);
 assert.match(PRODUCTION_CRAFT_LABS['visual-storytelling/hold-or-cut'].paragraphs.join(' '),/24 fps/);
});
test('existing native Editor and Lookbook integrate closed-by-default read-only references; all fields accessible and escaped; no write or provider control',()=>{
 for(const [rows,kind] of [[EDITORIAL_DECISIONS,'editing'],[ILLUSTRATION_FAMILIES,'illustration']]){
  const html=renderPracticeGuide(rows,kind,esc);
  assert.match(html,/^<details class=/);assert.ok(!/<details[^>]*\sopen(?:[\s=>])/.test(html));assert.ok(!/<(?:button|input|select|textarea|form|script)\b/.test(html));
  assert.equal((html.match(/<details\b/g)||[]).length,rows.length+1);
  for(const row of rows)for(const [key,value] of Object.entries(row))if(key!=='id')assert.ok(html.includes(esc(value)),row.id);
  assert.ok(!renderPracticeGuide([{...rows[0],title:'<script>bad</script>'}],kind,esc).includes('<script>'));
 }
 const native=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 for(const m of native.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 assert.match(native,/__ppEditorRows/);assert.match(native,/__ppIllustrationRows/);assert.match(native,/renderPractice\(editorial,'editing',esc\)/);assert.match(native,/renderPractice\(illustration,"illustration",esc\)/);
});

test('lossless panel packing clones exactly equal lesson sections without changing content or identity',async()=>{
 const d=await import('./integrated-learn-lessons.mjs');
 const {packedProductionLabs}=await import('./integrated-learn-overlay.mjs');
 const labs={...d.PRODUCTION_CRAFT_LABS,...d.CINEMATIC_LOOK_LABS,...d.DESIGN_REFINEMENT_LABS,...d.INDUSTRY_LABS,...d.OVERNIGHT_BENCHMARK_68_LABS,...d.LONG_MONOLOGUE_LABS};
 const topics=d.INTEGRATED_LEARN_TOPICS, expression=packedProductionLabs(labs,topics);
 const before=JSON.stringify(labs), topicBefore=JSON.stringify(topics);
 const reconstructed=new Function('__ppIntegratedTopics','return ('+expression+')')(topics);
 assert.equal(JSON.stringify(reconstructed),before);
 assert.deepEqual(reconstructed,labs);
 assert.ok(Buffer.byteLength(before)-Buffer.byteLength(expression)>2100);
 for(const id of ['writing-craft-lab/pitch-promise-lab','dialogue/dialogue-speech-silence-action']){
  const match=topics.flatMap(t=>t.lessons.flatMap(l=>l.sections??[])).find(v=>JSON.stringify(v)===JSON.stringify(labs[id]));
  assert.ok(match);assert.notEqual(reconstructed[id],match);
  reconstructed[id].heading='independent copy';assert.notEqual(match.heading,reconstructed[id].heading);
 }
 assert.equal(JSON.stringify(topics),topicBefore);assert.equal(JSON.stringify(labs),before);
 const values={same:{heading:'same',points:['full']},different:{heading:'same',points:['different']}};
 const fixtureTopics=[{lessons:[{sections:[{heading:'same',points:['full']}]}]}];
 const emitted=packedProductionLabs(values,fixtureTopics);
 assert.equal((emitted.match(/JSON\.parse\(JSON\.stringify/g)||[]).length,1);
 assert.deepEqual(new Function('__ppIntegratedTopics','return ('+emitted+')')(fixtureTopics),values);
});
test('literal topic packing retains exact JSON and independent nested object/array identities',async()=>{
 const {packedTopicData}=await import('./integrated-learn-overlay.mjs');
 const {INTEGRATED_LEARN_TOPICS:topics}=await import('./integrated-learn-lessons.mjs');
 const expr=packedTopicData(topics),value=new Function('return '+expr)(),before=JSON.stringify(topics);
 assert.equal(JSON.stringify(value),before);assert.deepEqual(value,topics);
 assert.ok(Buffer.byteLength(before)-Buffer.byteLength(expr)>15000);
 const repeated='fictional immutable lesson text '.repeat(8),fixture=JSON.parse(JSON.stringify([{value:repeated,items:[{text:repeated}]},{value:repeated,items:[{text:repeated}]}]));
 Object.defineProperty(fixture[0],'__proto__',{value:repeated,enumerable:true});
 const unpacked=new Function('return '+packedTopicData(fixture))();
 assert.equal(JSON.stringify(unpacked),JSON.stringify(fixture));assert.notEqual(unpacked[0].items,unpacked[1].items);assert.notEqual(unpacked[0].items[0],unpacked[1].items[0]);
 unpacked[0].items[0].text='edited';assert.equal(unpacked[1].items[0].text,repeated);assert.equal(fixture[0].items[0].text,repeated);
});
