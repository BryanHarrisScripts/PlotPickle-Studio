import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import panel from '../web-components/native-studio/native-panel.mjs';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
const source = JSON.parse(readFileSync(new URL('../skills/plotpickle-creative/data/learn/writing-craft-lab.json',import.meta.url),'utf8'));
const lesson=source.lessons.find(x=>x.number===104);
const runtime=panel.slice(panel.indexOf('var BS='),panel.indexOf('var ZC=',panel.indexOf('var BS=')));
assert(runtime.startsWith('var BS=') && runtime.includes('function QC'));
const {BS,WC,QC,cl}=new Function('zr','be',runtime+';return {BS,WC,QC,cl}')((s)=>s,()=> 'Selected fictional scope');
const pin={title:'Fictional Pool',projectId:'fictional-243',screenplayVersion:'draft-1',sourceRevision:2,studioRevision:7,ppfSha256:'a'.repeat(64)};
const scope={block:1,miniBlock:null};
test('existing Lesson 104, original content and integrated curriculum remain matched',()=>{
  assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(x=>x.topic.id==='writing-craft-lab'),source);
  assert.equal(source.lessonCount,8);assert.equal(lesson.id,'reader-expectation-lab');
  assert(lesson.sections.some(x=>x.heading==='Optional First Ten Pages Check'&&x.points.length===5));
  assert(lesson.sections.some(x=>x.heading==='Optional craft calibration: earned revelation and unconventional form'));
});
test('separate Story action and Reports option remain distinct from full First Read',()=>{
  assert(panel.includes('Yo("first-ten-pages","First Ten Pages Check (optional)")'));
  assert(cl.some(r=>r[0]==='first-ten-pages'));assert(cl.some(r=>r[0]==='first-read'));
  assert(BS['first-read'].includes('fresh, ungraded first read'));
});
test('exact saved source and selected scope guarded; no silent expansion',()=>{
  const text=WC(pin,scope,null,'first-ten-pages','','production').content[0].text;
  assert.match(text,/first ten pages check/i);assert.match(text,/do not silently expand scope/i);
  assert.match(text,/sourceRevision|revision/i);assert(text.includes(pin.ppfSha256));
  assert.match(text,/No project switch, no production write/);
  assert.throws(()=>WC({...pin,ppfSha256:''},scope,null,'first-ten-pages'));
});
test('Reports pinned opening is not entire screenplay; attachment must be explicit',()=>{
  const text=QC('first-ten-pages','pinned',pin).content[0].text;
  assert.match(text,/Authorized opening pages only/);assert.doesNotMatch(text,/Entire screenplay/);
  assert.match(text,/No fixed page deadlines, score, market prediction, rewrite or save/);
  assert.match(QC('first-ten-pages','attached').content[0].text,/explicitly attached/);
  assert.throws(()=>QC('first-ten-pages','pinned',null));
  assert.match(QC('first-read','pinned',pin).content[0].text,/Entire screenplay/);
});
test('all five lenses and short/incomplete/layout caveats route consistently',()=>{
 const t=BS['first-ten-pages'];
 for(const term of ['presentation','creative promise','character choices','audience experience','forward momentum','complete shorter opening','layout only if rendered'])assert(t.toLowerCase().includes(term));
 assert.match(t,/No fixed page deadlines/);
});
