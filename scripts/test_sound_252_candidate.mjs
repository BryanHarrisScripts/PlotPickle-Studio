import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import panel from '../web-components/native-studio/native-panel.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel,craftPrompt,prepareCraftDraft} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
const lesson=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons).find(x=>x.number===107);
const base={pin:{title:'Fictional Hall',projectId:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:1,expectedRevision:2},scope:{block:1,miniBlock:null}};
test('OpenAI-first sound is optional original coaching and not a purported generation tool',()=>{
 const s=lesson.sections.find(x=>x.heading==='Optional OpenAI-first Sound planning and audition');
 assert.ok(s); assert.match(s.paragraphs.join(' '),/If unavailable/);
 assert.equal(s.points.length,5);
 for(const view of ['Voices','Foley','Music','Editor']){
  const p=craftPrompt(lesson,{...base,view});
  assert.match(p,/OpenAI-first Sound readiness/);assert.match(p,/Check actual native generation, speech and retrieval capabilities first/);
  assert.match(p,/If Sound is unavailable, say so and keep this a cue plan only/);
  assert.match(p,/Reverify the source/);assert.match(p,/No replacement text, rewrite, Save, Lock/);
 }
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 assert.match(html,/OpenAI-first Sound planning/);
 assert.match(html,/Foley:\[4\],Music:\[4\]/);
 assert.match(craftPrompt(lesson,null),/Do not open a saved story/);
});
test('sound prompt staging fails closed without consent or fresh exact source; never sends or generates',async()=>{
 const scoped={...base,view:'Foley'};let calls=0,staged=0;
 const host={callServerTool:async({name})=>{calls++;assert.equal(name,'studio_get_state');return {structuredContent:{revision:2,project:{id:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:1}}}}};
 const stage=async(h,m)=>{staged++;assert.equal(h,host);assert.equal(m._meta['openai/message'].send,false);assert.match(m.content[0].text,/cue plan only/);return 'draft-staged'};
 assert.equal(await prepareCraftDraft(host,lesson,scoped,{stage}), 'confirmation-required');
 assert.equal(calls,0);assert.equal(staged,0);
 assert.equal(await prepareCraftDraft(host,lesson,scoped,{confirmed:true,stage}),'draft-staged');assert.equal(calls,1);assert.equal(staged,1);
 assert.equal(await prepareCraftDraft(host,lesson,{...scoped,pin:{...scoped.pin,expectedRevision:42}},{confirmed:true,stage}),'stale');assert.equal(staged,1);
});
