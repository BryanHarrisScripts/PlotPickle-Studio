import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {INTEGRATED_LEARN_TOPICS} from './integrated-learn-lessons.mjs';
import {craftPrompt,prepareCraftDraft,scopeSnapshot,installIntegratedLearn} from './integrated-learn-overlay.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const lab=JSON.parse(read('skills/plotpickle-creative/data/learn/writing-craft-lab.json'));
const lesson=lab.lessons.find(l=>l.number===108);
const pin={title:'Fictional fixture',projectId:'fict',ppfSha256:'a'.repeat(64),sourceRevision:1,studioRevision:2,sourceBytesVerified:true};
const selected=scopeSnapshot({pin},{scope:'block',block:10,miniBlock:null,act:2,sequence:5},'Bible');
const reference=read('skills/plotpickle-creative/references/long-form-story-integrity.md');
test('Learn #108 keeps original exercise, adds optional check and native copy matches exact packaged topic',()=>{
 assert.deepEqual(lab,INTEGRATED_LEARN_TOPICS.find(t=>t.topic.id==='writing-craft-lab'));
 assert.equal(lab.lessonCount,8);assert.equal(lab.sourceCount,2);
 assert.ok(lesson.exercise.startsWith('Record one working question'));
 assert.ok(lesson.sections.some(s=>s.heading==='Optional practice: Long-form Story Integrity Check'));
 const index=JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json'));
 assert.equal(index.lessonCount,116);assert.equal(index.topics.length,17);assert.equal(index.sourceCount,162);
});
test('fictional Learn coaching carries state, clues, after-state, optional lenses, consent and no saved project',()=>{
 const p=craftPrompt(lesson,null);
 for(const s of ['caretaker','flood warning','photograph','current character goal/voice/knowledge/relationship','actual changes','open/advanced/paid-off/intentionally unresolved/unknown','no forced cliffhanger or beat timing','Do not open a saved story','No replacement text, rewrite, Save, Lock'])assert.ok(p.includes(s),s);
});
test('selected scope prompt asks before expanding and carries exact pin',()=>{
 const p=craftPrompt(lesson,selected);
 for(const s of [pin.projectId,pin.ppfSha256,'source revision 1','Studio revision 2','Block 10','ask before expanding earlier or later scope','unknown, not missing globally','Reverify the source and selected scope','explicitly selected relevant checkpoint IDs and subjects','withhold future reveals and stale notes','never claim a native save from a portable candidate'])assert.ok(p.includes(s),s);
});
test('existing prepare route requires consent and independently rejects mismatched source; stages only editable unsent draft',async()=>{
 let reads=0,stages=0;
 const host={callServerTool:async({name})=>{assert.equal(name,'studio_get_state');reads++;return {structuredContent:{project:{id:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:1},revision:2}}}};
 const stage=async(_,msg,confirmed)=>{assert.equal(confirmed,true);assert.equal(msg._meta['openai/message'].send,false);assert.match(msg.content[0].text,/Block 10/);stages++;return 'draft-staged'};
 assert.equal(await prepareCraftDraft(host,lesson,selected,{confirmed:false,stage}),'confirmation-required');
 assert.equal(reads,0);
 assert.equal(await prepareCraftDraft(host,lesson,selected,{confirmed:true,stage}),'draft-staged');
 assert.equal(reads,1);assert.equal(stages,1);
 assert.equal(await prepareCraftDraft({callServerTool:async()=>({structuredContent:{project:{id:'other'},revision:2}})},lesson,selected,{confirmed:true,stage}),'stale');
 assert.equal(stages,1);
});
test('all five Develop views mount an explicit selectable #108, no extra top-level menu',()=>{
 const root={children:[],prepend(x){this.children.unshift(x)}};
 const el=tag=>({tag,children:[],dataset:{},append(...children){this.children.push(...children)},prepend(x){this.children.unshift(x)},setAttribute(){},textContent:''});
 const prev=globalThis.document;
 globalThis.document={querySelector:id=>id==='#workSurface'?root:null,createElement:el};
 try{
  let clicked=0;
  const api={lessons:lab.lessons,snapshot:()=>selected,openLesson:(topic,id)=>{assert.equal(topic,'writing-craft-lab');assert.equal(id,'draft-momentum-lab');clicked++}};
  const integrated=installIntegratedLearn(api);
  for(const view of ['Story','Structure','Bible','Treatment','Screenplay']){
   integrated.mountStoryboard({},{},view);
   const card=root.children[0],select=card.children[1],button=card.children[2];
   const option=select.children.find(o=>o.value==='draft-momentum-lab');
   assert.ok(option,view);assert.match(option.textContent,/Long-form Story Integrity Check/);
   select.value=option.value;button.onclick();
  }
  assert.equal(clicked,5);
 }finally{globalThis.document=prev}
});
test('seven existing skills point to the original optional reference and preserve creator control',()=>{
 for(const skill of ['plotpickle-creative','plotpickle-writer','plotpickle-creative-reviewer','plotpickle-story-flow','plotpickle-continuity','plotpickle-character-psychology','plotpickle-theme-tone-motif']){
  const base=new URL('../../skills/'+skill+'/SKILL.md',import.meta.url);
  const link=readFileSync(base,'utf8').match(/\]\(([^)]+long-form-story-integrity\.md)\)/)?.[1];
  assert.ok(link,skill);assert.ok(existsSync(new URL(link,base)),skill);
 }
 for(const s of ['never silently expand','not missing globally','earned change','claim from a fact','No replacement text','No mandatory midpoint','No new required files'])assert.match(reference.toLowerCase(),new RegExp(s.toLowerCase()),s);
});
