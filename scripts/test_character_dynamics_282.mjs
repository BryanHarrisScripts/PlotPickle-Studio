import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {INTEGRATED_LEARN_TOPICS,OVERNIGHT_BENCHMARK_68_LABS,OVERNIGHT_BENCHMARK_REPORTS,LONG_MONOLOGUE_LABS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {augmentIntegratedLearnPanel,craftPrompt} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
import {bookLinks} from '../web-components/native-studio/storymap.mjs';
const raw=p=>readFileSync(new URL('../'+p,import.meta.url));
const read=p=>JSON.parse(raw(p));
const prev=p=>execFileSync('git',['show','7ddd915f336c776eefe883bfe437e000513bd06f:'+p]);
const data='skills/plotpickle-creative/data/';
const src=read(data+'character-dynamics-282.v1.json');
const ref='skills/plotpickle-character-psychology/references/character-dynamics.md';
const reftext=raw(ref).toString();
const existing='skills/plotpickle-character-psychology/references/personality-motivation.md';
test('the 12 existing lenses, 116/17 curriculum, 84 studies and current Book navigation are preserved',()=>{
 assert.equal(readdirSync(new URL('../skills',import.meta.url),{withFileTypes:true}).filter(e=>e.isDirectory()).length,51);
 assert.equal(read(data+'curriculum-index.json').lessonCount,116);
 assert.equal(read(data+'curriculum-package-manifest.json').topicCount,17);
 assert.equal(OVERNIGHT_BENCHMARK_REPORTS.slice(0,6).reduce((n,r)=>n+r.scoredDrafts,0),84);
 assert.deepEqual(raw(existing),prev(existing));assert.equal(raw(existing).toString().split('## Twelve flexible lenses')[1].split('## Motivation engine')[0].split('\n').filter(s=>s.startsWith('- ')).length,12);
 const mapBefore=prev('web-components/native-studio/storymap.mjs').toString();assert.equal(mapBefore.split('aria-label="StoryMap"').length,2);assert.equal(mapBefore.split('aria-label="StoryMap path"').length,2);const expectedMap=mapBefore.replace('aria-label="StoryMap"','aria-label="Storyboard"').replace('aria-label="StoryMap path"','aria-label="Storyboard path"');const previousMap=execFileSync('git',['show','b9fc5c4058b2d2c675611b2889482f97ab617456:web-components/native-studio/storymap.mjs']).toString();assert.deepEqual(Buffer.from(previousMap),Buffer.from(expectedMap));const currentMap=raw('web-components/native-studio/storymap.mjs').toString();assert.equal(currentMap.split('export function createStoryMap')[0],previousMap.split('export function createStoryMap')[0]);assert.equal(currentMap.split('aria-label="Storyboard"').length,2);assert.equal(currentMap.split('aria-label="Storyboard path"').length,2); const preserved=JSON.parse(prev(data+'learn/character.json'));for(const old of preserved.lessons){const cur=read(data+'learn/character.json').lessons.find(l=>l.id===old.id);for(const sec of old.sections){const next=cur.sections.find(s=>s.heading===sec.heading);assert.ok(next);if(sec.heading.startsWith('Optional overnight practice:')){for(let i=0;i<sec.paragraphs.length;i++)assert.ok(next.paragraphs[i].startsWith(sec.paragraphs[i]));assert.deepEqual(next.points,sec.points)}else assert.deepEqual(next,sec)}}
 assert.equal(bookLinks.length,24);
 assert.equal(OVERNIGHT_BENCHMARK_68_LABS['character/characters-relationships'].heading,'Optional overnight practice: Reciprocal counterpressure');
});
test('one exact optional #106 section, all previous sections intact and native embedded curriculum exact',()=>{
 const p=data+'learn/writing-craft-lab.json',b=raw(p),current=JSON.parse(b),before=JSON.parse(prev(p));const expected=structuredClone(before);
 expected.lessons.find(x=>x.number===106).sections.push(src.section);
 const second=read(data+"second-viewing-practice.v1.json");assert.equal(second.number,104);expected.lessons.find(x=>x.number===104).sections.push(second.section);
 const monologue=LONG_MONOLOGUE_LABS['dialogue/dialogue-speech-silence-action'];assert.equal(monologue.heading,'Optional Long Monologue Lab — an argument in motion');expected.lessons.find(x=>x.number===107).sections.push(monologue);
 for(const lab of read(data+'overnight-benchmark-68-learning.v1.json').labs.filter(x=>x.topic==='writing-craft-lab')){const sec=expected.lessons.find(x=>x.number===lab.number).sections;sec[sec.findIndex(x=>x.heading===lab.section.heading)]=lab.section;}for(const add of [...read(data+"dramatic-inference-practice.v1.json").sections,...read(data+"optical-editorial-practice.v1.json").sections]){expected.lessons.find(x=>x.number===add.number&&x.id===add.lessonId).sections.push(add.section)}assert.deepEqual(current,expected);assert.equal(current.lessonCount,8);assert.equal(current.sourceCount,before.sourceCount);
 assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(x=>x.topic.id==='writing-craft-lab'),current);
 const entry=read(data+'curriculum-index.json').topics.find(t=>t.id==='writing-craft-lab');
 const sha1=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');assert.equal(entry.gitBlobSha1,sha1);
 const manifest=read(data+'curriculum-package-manifest.json').sourceFiles['writing-craft-lab'];assert.equal(manifest.sha256,createHash('sha256').update(b).digest('hex'));
 const assembled=augmentIntegratedLearnPanel(augmentNativePanel(panel));assert.ok(assembled.includes(src.section.heading));
 for(const m of assembled.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
});
test('existing coaching route offers optional read-only Character Dynamics without new UI',()=>{
 const lessons=INTEGRATED_LEARN_TOPICS.find(x=>x.topic.id==='writing-craft-lab').lessons;
 const p=craftPrompt(lessons.find(x=>x.number===106),null);assert.match(p,/If the writer chooses optional PicklePsyche Character Dynamics/);assert.match(p,/character-dynamics\.md/);assert.match(p,/Do not open a saved story/);assert.match(p,/No replacement text, rewrite, Save, Lock, generation/);
 const pin={title:'Fictional',projectId:'fake',sourceRevision:1,studioRevision:1,ppfSha256:'a'.repeat(64)};
 const saved={pin,scope:{block:1,miniBlock:null},view:'Characters'};
 assert.match(craftPrompt(lessons.find(x=>x.number===105),saved),/character-dynamics\.md/);
 assert.match(craftPrompt(lessons.find(x=>x.number===104),{...saved,view:'Bible'}),/character-dynamics\.md/);
 const routes=read(data+'character-dynamics-282-routes.v1.json');assert.equal(Object.keys(routes).length,8);
 for(const [skill,block] of Object.entries(routes)){const s=raw('skills/'+skill+'/SKILL.md').toString();assert.equal(s.split(block).length,2);}
});
test('all six fictional QA situations protect evidence, contextual flexibility, boundaries and agency',()=>{
 assert.equal(src.section.points.length,10);assert.equal(src.section.paragraphs.length,2);
 for(const term of ['Same temperament, different motivation','Same character across relationships','Unexpected but supported behavior','Boundaries','Conflict and repair','Opposite manners, same objective','observed','creator-confirmed','possible interpretation','unknown','No real-person typing','automatic rewrite'])assert.ok(reftext.includes(term),term);
 for(const term of ['Attachment and autonomy','Care and protection','Social play and reserve','Initiative and uncertainty','Trust and conflict','Change across the story'])assert.ok(src.section.points.some(s=>s.startsWith(term)),term);
 assert.match(src.section.points[6],/siblings/);assert.match(src.section.points[7],/rehearsal/);assert.match(src.section.points[8],/colleague/);
 assert.doesNotMatch(JSON.stringify(src),/libfile_|file_00000000|MBTI|legendary/);
 assert.match(reftext,/Source identity\/licence not independently verified/);
});
