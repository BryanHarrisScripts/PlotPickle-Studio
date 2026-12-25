import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {craftPrompt,prepareCraftDraft,scopeSnapshot} from '../web-components/native-studio/integrated-learn-overlay.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(path.join(root,p),'utf8');
const lab=JSON.parse(read('skills/plotpickle-creative/data/learn/writing-craft-lab.json'));
const shot=lab.lessons.find(l=>l.number===105);
const edit=lab.lessons.find(l=>l.number===109);
const doc='skills/plotpickle-creative/references/cinematic-shot-and-sequence-review.md';
test('native Learn payload matches the canonical curriculum, both original lessons retain metadata',()=>{
  assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(x=>x.topic.id==='writing-craft-lab'),lab);
  assert.equal(lab.lessonCount,8);
  assert.equal(lab.sourceCount,2);
  assert.equal(shot.id,'screen-evidence-lab');
  assert.equal(edit.id,'revision-loss-test-lab');
  assert.ok(shot.sections.some(s=>s.heading==='Optional cinematic shot pass'));
  assert.ok(edit.sections.some(s=>s.heading==='Optional sequence attention pass'));
  assert.equal(JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json')).lessonCount,116);
});
test('pinned attribution and optional source boundaries are present in both lessons and central reference',()=>{
  for(const l of [shot,edit]){
    assert.equal(l.sources.length,1);
    assert.match(l.sources[0].url,/df65a20f68f46ec36314a0b77fbf446da86b1f23/);
    assert.match(l.sources[0].usage,/Serge Shima.*CC BY 4\.0/);
    assert.match(l.apply,/Never change source, Save, Lock, generate or spend automatically/);
  }
  assert.match(read(doc),/Serge Shima.*Visual Skills/);
  assert.match(read(doc),/No automatic replacement dialogue/);
  for(const skill of ['plotpickle-director','plotpickle-cinematographer','plotpickle-animation-motion-v1','plotpickle-creative-editor','plotpickle-character-psychology','plotpickle-image-production']){
    const p='skills/'+skill+'/SKILL.md';
    const link=read(p).match(/\]\((\.\.\/plotpickle-creative\/references\/cinematic-shot-and-sequence-review\.md)\)/)?.[1];
    assert.ok(link,skill);
    assert.ok(existsSync(path.resolve(root,path.dirname(p),link)),skill);
  }
});
test('fictional craft coaching includes original exercises and never opens a real story',()=>{
  for(const l of [shot,edit]){
    const p=craftPrompt(l,null);
    assert.ok(p.includes(l.example.text));
    assert.ok(p.includes(l.exercise));
    assert.ok(p.includes(l.storyboardContext.prompt));
    assert.match(p,/Do not open a saved story/);
    assert.match(p,/No replacement text, rewrite, Save, Lock, generation, provider spend/);
  }
});
const pin={title:'Fictional fixture',projectId:'fictional',ppfSha256:'a'.repeat(64),sourceRevision:7,studioRevision:11,sourceBytesVerified:true};
const saved=scopeSnapshot({pin},{scope:'mini-block',block:1,miniBlock:1,act:1,sequence:1},'Storyboard');
test('both contextual drafts preserve exact scope and require explicit composer consent',async()=>{
  let reads=0,stages=0;
  const host={callServerTool:async({name})=>{
    assert.equal(name,'studio_get_state');reads++;
    return {structuredContent:{project:{id:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:pin.sourceRevision},revision:11}};
  }};
  const stage=async(_,msg,confirmed)=>{stages++;assert.equal(confirmed,true);assert.equal(msg._meta['openai/message'].send,false);assert.match(msg.content[0].text,/Block 1 · Mini-Block 1/);return 'draft-staged'};
  for(const l of [shot,edit]){
    assert.equal(await prepareCraftDraft(host,l,saved,{confirmed:false,stage}),'confirmation-required');
    assert.equal(await prepareCraftDraft(host,l,saved,{confirmed:true,stage}),'draft-staged');
  }
  assert.equal(reads,2);assert.equal(stages,2);
});
test('missing or stale source cannot stage either craft prompt',async()=>{
  let stages=0;const stage=()=>{stages++};
  assert.equal(scopeSnapshot({pin:{...pin,sourceBytesVerified:false}},{scope:'mini-block',block:1,miniBlock:1},'Motion'),null);
  for(const l of [shot,edit]){
    assert.equal(await prepareCraftDraft({},l,saved,{confirmed:true,stage}),'source-unverified');
    assert.equal(await prepareCraftDraft({callServerTool:async()=>({structuredContent:{project:{id:'wrong'},revision:11}})},l,saved,{confirmed:true,stage}),'stale');
    assert.equal(await prepareCraftDraft({},l,saved,{confirmed:true,stage,stillCurrent:()=>false}),'stale');
  }
  assert.equal(stages,0);
});
