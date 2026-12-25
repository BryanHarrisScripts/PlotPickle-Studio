import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {INTEGRATED_LEARN_TOPICS} from './integrated-learn-lessons.mjs';
import {craftPrompt,prepareCraftDraft,scopeSnapshot} from './integrated-learn-overlay.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const lab=JSON.parse(read('skills/plotpickle-creative/data/learn/writing-craft-lab.json'));
const get=n=>lab.lessons.find(l=>l.number===n);
test('both existing lessons match packaged/native lesson and preserve existing count',()=>{
 assert.deepEqual(lab,INTEGRATED_LEARN_TOPICS.find(t=>t.topic.id==='writing-craft-lab'));
 assert.equal(lab.lessonCount,8);
 const index=JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json'));
 assert.equal(index.lessonCount,116);assert.equal(index.topics.length,17);
});
test('existing #105 exposes optional opening/action/end reference and interruption review without generation',()=>{
 const p=craftPrompt(get(105),null);
 for(const phrase of ['opening frame, action, ending state','camera motivation and sound intent','actual reference role and missing or verified status','withhold hidden clues','recover prior request before any proposed retry','Do not open a saved story','No replacement text, rewrite, Save, Lock, generation'])assert.ok(p.includes(phrase),phrase);
});
test('existing #109 exposes cut verification and listening limits without edits',()=>{
 const p=craftPrompt(get(109),null);
 for(const phrase of ['actual cut points','full picture/audio decode','actual spoken timing','loudness and previous version','listening/playback unverified','no automatic trim, mix or save','Do not open a saved story'])assert.ok(p.includes(phrase),phrase);
});
test('both selected prompts are exact-scope, consent-gated and unsent',async()=>{
 const pin={title:'Fictional fixture',projectId:'fict',ppfSha256:'a'.repeat(64),sourceRevision:1,studioRevision:2,sourceBytesVerified:true};
 for(const [n,view] of [[105,'Storyboard'],[109,'Editor']]){
  const scope=scopeSnapshot({pin},{scope:'block',block:1,miniBlock:null,act:1,sequence:1},view);
  let reads=0,stages=0;
  const host={callServerTool:async({name})=>{assert.equal(name,'studio_get_state');reads++;return {structuredContent:{project:{id:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:1},revision:2}}}};
  const stage=async(_,msg)=>{assert.equal(msg._meta['openai/message'].send,false);assert.match(msg.content[0].text,/Block 1/);stages++;return 'draft-staged'};
  assert.equal(await prepareCraftDraft(host,get(n),scope,{confirmed:false,stage}),'confirmation-required');assert.equal(reads,0);
  assert.equal(await prepareCraftDraft(host,get(n),scope,{confirmed:true,stage}),'draft-staged');assert.equal(stages,1);
 }
});
test('existing production skill routes resolve a shared original reference; no extra plugin dependency',()=>{
 for(const skill of ['plotpickle-assets','plotpickle-design','plotpickle-continuity','plotpickle-story-flow','plotpickle-cinematographer','plotpickle-image-production','plotpickle-truth-gate','plotpickle-animation-motion-v1','plotpickle-fal-production','plotpickle-fal-player','plotpickle-produce','plotpickle-creative-editor','plotpickle-editor','plotpickle-creative','plotpickle-creative-reviewer']){
  const base=new URL('../../skills/'+skill+'/SKILL.md',import.meta.url);
  const link=readFileSync(base,'utf8').match(/\]\(([^)]+drama-production-handoff\.md)\)/)?.[1];
  assert.ok(link,skill);assert.ok(existsSync(new URL(link,base)),skill);
 }
 const ref=read('skills/plotpickle-creative/references/drama-production-handoff.md');
 for(const p of ['never job approval or submit','Actual pixels','do not silently','not proof','same source/project'])assert.ok(ref.toLowerCase().includes(p.toLowerCase()),p);
});
