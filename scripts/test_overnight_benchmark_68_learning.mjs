import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {INTEGRATED_LEARN_TOPICS,OVERNIGHT_BENCHMARK_68_LABS,PRODUCTION_CRAFT_LABS,CINEMATIC_LOOK_LABS,DESIGN_REFINEMENT_LABS,INDUSTRY_LABS,LONG_MONOLOGUE_LABS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {withProductionCraftSection,augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
const path='skills/plotpickle-creative/data/';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const raw=p=>readFileSync(new URL('../'+p,import.meta.url));
const canon=read(path+'overnight-benchmark-68-learning.v1.json');
const base='5da633eb1a0e3642470f57b626fab103030455fd';
const previous=p=>JSON.parse(execFileSync('git',['show',base+':'+p],{encoding:'utf8'}));
test('seven exact original lesson additions preserve all previous content and count',()=>{
 const index=read(path+'curriculum-index.json'),manifest=read(path+'curriculum-package-manifest.json');
 assert.equal(index.lessonCount,116);assert.equal(manifest.lessonCount,116);assert.equal(manifest.topicCount,17);assert.equal(index.sourceCount,162);
 assert.equal(canon.labs.length,7);
 for(const topic of new Set(canon.labs.map(x=>x.topic))){
  const p=path+'learn/'+topic+'.json';const before=previous(p);const now=read(p);const byte=raw(p);
  assert.equal(now.lessonCount,before.lessonCount);assert.equal(now.sourceCount,before.sourceCount);
  for(const lesson of now.lessons){const old=before.lessons.find(x=>x.id===lesson.id);const lab=canon.labs.find(x=>x.lessonId===lesson.id&&x.topic===topic);const dynamics=read(path+'character-dynamics-282.v1.json');const second=read(path+"second-viewing-practice.v1.json");const extra=[...(topic===dynamics.topic&&lesson.id===dynamics.lessonId?[dynamics.section]:[]),...(topic===second.topic&&lesson.id===second.lessonId?[second.section]:[]),...(topic==='writing-craft-lab'&&lesson.number===107?[LONG_MONOLOGUE_LABS['dialogue/dialogue-speech-silence-action']]:[]),...(topic==='writing-craft-lab'?[...read(path+'dramatic-inference-practice.v1.json').sections,...read(path+'optical-editorial-practice.v1.json').sections].filter(a=>a.lessonId===lesson.id).map(a=>a.section):[])];assert.deepEqual(lesson,lab||extra.length?{...old,sections:[...old.sections,...(lab?[lab.section]:[]),...extra]}:old)}
  const sha=createHash('sha1').update('blob '+byte.length+'\0').update(byte).digest('hex');
  assert.equal(index.topics.find(x=>x.id===topic).gitBlobSha1,sha);assert.equal(manifest.sourceFiles[topic].sha256,createHash('sha256').update(byte).digest('hex'));
  assert.equal(manifest.sourceFiles[topic].sizeBytes,byte.length);
 }
});
test('five supplementary keys do not collide; exact embedded lessons and native source projections are idempotent',()=>{
 assert.equal(Object.keys(OVERNIGHT_BENCHMARK_68_LABS).length,5);
 const maps={...PRODUCTION_CRAFT_LABS,...CINEMATIC_LOOK_LABS,...DESIGN_REFINEMENT_LABS,...INDUSTRY_LABS,...LONG_MONOLOGUE_LABS};
 for(const [key,sec] of Object.entries(OVERNIGHT_BENCHMARK_68_LABS)){assert.equal(maps[key],undefined);const [topic,id]=key.split('/');const l={topic,id,sections:[]};assert.deepEqual(withProductionCraftSection(l).sections,[sec]);assert.deepEqual(withProductionCraftSection(withProductionCraftSection(l)).sections,[sec])}
 for(const topic of INTEGRATED_LEARN_TOPICS)if(topic.topic.id==='writing-craft-lab')assert.deepEqual(topic,read(path+'learn/writing-craft-lab.json'));
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 for(const r of canon.labs)assert.ok(html.includes(r.section.heading));
 for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
});
test('Elara and existing disciplines route to one shared creative guide; no new skill or private data',()=>{
 for(const skill of ['creative','elara','writer','director','character-psychology','cinematographer','continuity','creative-editor','story-flow','pitch-deck']){
  const p='skills/plotpickle-'+skill+'/SKILL.md',s=raw(p).toString();assert.match(s,/overnight-benchmark-68-practice\.md/)
 }
 const text=raw('skills/plotpickle-creative/references/overnight-benchmark-68-practice.md').toString();
 for(const term of ['retain','unknown','24-fps','independent craft scoring','no automatic'])assert.ok(text.includes(term),term);
 assert.doesNotMatch(JSON.stringify(canon),/libfile_|file_00000000|Tomatometer|Popcornmeter/);
});
test('seven fictional mechanisms retain choice, authority and ambiguity; no market or production promises',()=>{
 const at=n=>canon.labs.find(x=>x.number===n).section;
 assert.match(at(58).paragraphs.join(' '),/retained/);
 assert.match(at(62).points.join(' '),/both directions/);
 assert.match(at(83).points.join(' '),/observation\/claim\/inference/);
 assert.match(at(79).points.join(' '),/custodian/);
 assert.match(at(74).points.join(' '),/fixed\/negotiable\/self-imposed/);
 assert.match(at(107).points.join(' '),/verified actual media/);
 assert.match(at(110).points.join(' '),/No numerical regrade/);
});
