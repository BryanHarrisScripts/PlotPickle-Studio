import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {scopeSnapshot,craftPrompt,prepareCraftDraft,installIntegratedLearn} from '../web-components/native-studio/integrated-learn-overlay.mjs';
const lessons=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons);
const l=lessons.find(x=>x.number===105), other=lessons.find(x=>x.number===109);
const pin={title:'Fictional cyclist',projectId:'fixture',ppfSha256:'b'.repeat(64),sourceRevision:1,studioRevision:2,sourceBytesVerified:true};
const selection={scope:'mini-block',block:1,miniBlock:2,act:1,sequence:1};
const snap=scopeSnapshot({pin},selection,'MotionRevision');

test('motion revision intent creates only a source-scoped six-section prompt',()=>{
 const p=craftPrompt(l,snap);
 assert.match(p,/controlled clip revision \(prompt only\)/);
 assert.match(p,/project fixture.*Block 1 · Mini-Block 2/);
 assert.match(p,/exact authorized shot and original clip asset\/version/);
 assert.match(p,/Source, Preserve, Change, Timing, Audio, Continuity and acceptance/);
 assert.match(p,/do not pad a three-second shot/);
 assert.match(p,/original audio or silence/);
 assert.match(p,/No provider call, upload, render, Save, Lock, overwrite or generation/);
 assert.equal(craftPrompt(other,snap),null);
});
test('ordinary Learn prompts preserve prior intent and use the fictional exercise',()=>{
 const p=craftPrompt(l,null);
 assert.ok(p.includes(l.example.text));assert.ok(p.includes(l.exercise));
 assert.match(p,/Do not open a saved story/);
 assert.doesNotMatch(p,/project fixture/);
 const ordinary=craftPrompt(l,scopeSnapshot({pin},selection,'Motion'));
 assert.match(ordinary,/coach me through PlotPickle Learn lesson #105/);
 assert.doesNotMatch(ordinary,/controlled clip revision \(prompt only\)/);
});
test('revision will not stage an unconfirmed or stale selection; approved draft is never sent',async()=>{
 let reads=0,stages=0;
 const host={callServerTool:async({name})=>{assert.equal(name,'studio_get_state');reads++;
  return {structuredContent:{project:{id:pin.projectId,sourceRevision:pin.sourceRevision,ppfSha256:pin.ppfSha256},revision:2}};}};
 const stage=async(_,msg,confirmed)=>{stages++;assert.equal(confirmed,true);assert.equal(msg._meta['openai/message'].send,false);assert.match(msg.content[0].text,/prompt only/);return 'draft-staged';};
 assert.equal(await prepareCraftDraft(host,l,snap,{confirmed:false,stage}),'confirmation-required');
 assert.equal(stages,0);assert.equal(reads,0);
 assert.equal(await prepareCraftDraft({callServerTool:async()=>({structuredContent:{project:{id:'different'},revision:2}})},l,snap,{confirmed:true,stage}),'stale');
 assert.equal(await prepareCraftDraft(host,l,snap,{confirmed:true,stage,stillCurrent:()=>false}),'stale');
 assert.equal(stages,0);
 assert.equal(await prepareCraftDraft(host,l,snap,{confirmed:true,stage}),'draft-staged');
 assert.equal(reads,1);assert.equal(stages,1);
});
test('Motion mounts a dedicated prompt-only button, disabled without a verified source scope',()=>{
 const node=tag=>({tag,textContent:'',children:[],dataset:{},append(...children){this.children.push(...children)},prepend(...children){this.children.unshift(...children)},setAttribute(){}});
 const root=node('root');let opened=[],views=[];
 globalThis.document={querySelector(sel){return sel==='#workSurface'?root:null},createElement(tag){return node(tag)}};
 try{
  const api={lessons,snapshot(d,s,v){views.push(v);return scopeSnapshot(d,s,v)},openLesson(t,id){opened.push([t,id])}};
  const app=installIntegratedLearn(api);
  app.mountStoryboard({pin},selection,'Motion');
  let card=root.children[0],button=card.children.find(x=>x.dataset.ppMotionRevision==='1');
  assert.ok(button);assert.equal(button.textContent,'Revise clip (prompt only)');assert.equal(button.disabled,false);button.onclick();
  assert.deepEqual(opened,[['writing-craft-lab','screen-evidence-lab']]);assert.equal(views.at(-1),'MotionRevision');
  app.mountStoryboard({pin:{...pin,sourceBytesVerified:false}},selection,'Motion');
  assert.equal(root.children[0].children.find(x=>x.dataset.ppMotionRevision==='1').disabled,true);
  app.mountStoryboard({pin},selection,'Storyboard');
  assert.equal(root.children[0].children.some(x=>x.dataset.ppMotionRevision==='1'),false);
 }finally{delete globalThis.document;}
});
test('motion skill and original revision reference retain the no-provider and no-write boundaries',()=>{
 const ref=readFileSync(new URL('../skills/plotpickle-animation-motion-v1/clip-revision.md',import.meta.url),'utf8');
 assert.match(ref,/Never pad, extend or retime a three-second shot/);
 assert.match(ref,/If only a plan or thumbnail is available, say so/);
 assert.match(ref,/A prompt is an instruction, not evidence/);
 assert.match(ref,/No Muse API, model claim, new dependency or paid provider/);
 assert.match(ref,/No generated audio in this planning pass/);
 const skill=readFileSync(new URL('../skills/plotpickle-animation-motion-v1/SKILL.md',import.meta.url),'utf8');
 assert.match(skill,/\(clip-revision\.md\)/);
});
