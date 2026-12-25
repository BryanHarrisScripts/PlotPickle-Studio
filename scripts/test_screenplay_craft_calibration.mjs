import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {craftPrompt,prepareCraftDraft,scopeSnapshot} from '../web-components/native-studio/integrated-learn-overlay.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const lab=JSON.parse(read('skills/plotpickle-creative/data/learn/writing-craft-lab.json'));
const targets=[103,104,105,106,107,109];
const lessons=lab.lessons.filter(l=>targets.includes(l.number));
const ref='skills/plotpickle-creative/references/screenplay-craft-calibration.md';
test('the six existing labs contain the new diagnostic extensions and match native Learn',()=>{
 assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(t=>t.topic.id==='writing-craft-lab'),lab);
 assert.deepEqual(lessons.map(l=>l.number),targets);
 assert.equal(lab.lessonCount,8);assert.equal(lab.sourceCount,2);
 assert.equal(JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json')).lessonCount,116);
 for(const l of lessons) assert.equal(l.sections.filter(s=>s.heading.startsWith('Optional craft calibration:')).length,1);
});
test('dialogue coaching exposes leverage, silence, subtext, repeated exchange and no edit',()=>{
 const lesson=lessons.find(l=>l.number===107);
 const p=craftPrompt(lesson,null);
 for(const phrase of ['want, hide or control','avoidance, gesture or silence','shift leverage','repeated later','Do not open a saved story','Ask one question at a time','No replacement text']) assert.ok(p.includes(phrase),phrase);
});
test('all six original fictional exercises are reachable and preserve writer control',()=>{
 for(const l of lessons){
  const p=craftPrompt(l,null);
  assert.ok(p.includes(l.example.text));
  assert.ok(p.includes(l.storyboardContext.prompt));
  assert.match(p,/Do not open a saved story/);
  assert.match(p,/No replacement text, rewrite, Save, Lock, generation, provider spend/);
 }
});
test('contextual coaching requires consent, exact source readback and unsent draft',async()=>{
 const pin={title:'Fictional fixture',projectId:'fict',ppfSha256:'a'.repeat(64),sourceRevision:1,studioRevision:2,sourceBytesVerified:true};
 const selected=scopeSnapshot({pin},{scope:'block',block:1,miniBlock:null,act:1,sequence:1},'Screenplay');
 let reads=0,stages=0;
 const host={callServerTool:async({name})=>{assert.equal(name,'studio_get_state');reads++;return {structuredContent:{project:{id:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:1},revision:2}}}};
 const stage=async(_,msg,confirm)=>{assert.equal(confirm,true);assert.equal(msg._meta['openai/message'].send,false);assert.match(msg.content[0].text,/Block 1/);stages++;return 'draft-staged'};
 for(const l of lessons){
  assert.equal(await prepareCraftDraft(host,l,selected,{confirmed:false,stage}),'confirmation-required');
  assert.equal(await prepareCraftDraft(host,l,selected,{confirmed:true,stage}),'draft-staged');
  assert.equal(await prepareCraftDraft({callServerTool:async()=>({structuredContent:{project:{id:'other'},revision:2}})},l,selected,{confirmed:true,stage}),'stale');
 }
 assert.equal(reads,6);assert.equal(stages,6);
});
test('each existing relevant skill routes to the shared craft reference without a new skill',()=>{
 for(const name of ['plotpickle-creative','plotpickle-creative-reviewer','plotpickle-writer','plotpickle-dialogue-shape','plotpickle-theme-tone-motif','plotpickle-character-psychology','plotpickle-director','plotpickle-cinematographer','plotpickle-design','plotpickle-creative-editor','plotpickle-reports']){
  const base=new URL('../skills/'+name+'/SKILL.md',import.meta.url);
  const link=readFileSync(base,'utf8').match(/\]\(([^)]+screenplay-craft-calibration\.md)\)/)?.[1];
  assert.ok(link,name);assert.ok(existsSync(new URL(link,base)),name);
 }
 assert.match(read(ref),/no replacement text without an explicit rewrite request/);
 assert.match(read(ref),/existing rubric unchanged/);
});
