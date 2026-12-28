import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import panel from '../web-components/native-studio/native-panel.mjs';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const curriculum=JSON.parse(read('../skills/plotpickle-creative/data/learn/writing-craft-lab.json'));
const lesson=curriculum.lessons.find(x=>x.number===110);
const runtime=panel.slice(panel.indexOf('var BS='),panel.indexOf('var ZC=',panel.indexOf('var BS=')));
const {BS,WC}=new Function('zr','be',runtime+';return {BS,WC}')((s)=>s,()=> 'Selected fictional scope');
const pin={title:'Fictional Theatre',projectId:'fictional-244',screenplayVersion:'draft-1',sourceRevision:2,studioRevision:7,ppfSha256:'b'.repeat(64)};
test('existing Pitch Lab id and count preserved; native and portable lesson match',()=>{
 assert.equal(lesson.id,'pitch-promise-lab'); assert.equal(curriculum.lessonCount,8);
 assert.deepEqual(INTEGRATED_LEARN_TOPICS.find(x=>x.topic.id==='writing-craft-lab'),curriculum);
 const x=lesson.sections.find(x=>x.heading==='Optional: From Screenplay to Greenlight');assert.equal(x.points.length,6);
 assert(lesson.sections.some(x=>x.heading==='Optional: Audience, IP, taste and execution'));
 assert(lesson.sections.some(x=>x.heading==='Pitch readiness fictional exercise'));
});
test('Share Pitch optional review opens existing scoped and read-only action',()=>{
 assert(panel.includes('Yo("pitch-readiness-review","Pitch readiness review (optional)")'));
 const text=WC(pin,{block:1,miniBlock:null},null,'pitch-readiness-review','','production').content[0].text;
 assert(text.includes(pin.ppfSha256));assert.match(text,/studio_native_read_story_design/);
 assert.match(text,/saved premise, logline, tone, comps, target audience and why now without duplicate entry/);
 assert.match(text,/No project switch, no production write/);
 assert.throws(()=>WC({...pin,ppfSha256:''},{block:1,miniBlock:null},null,'pitch-readiness-review'));
});
test('commercial context is distinct from actual approval and no invented claims',()=>{
 const text=BS['pitch-readiness-review'];
 for(const lens of ['creative quality','truthful pitch readiness','audience hypothesis','rights/attachments','feasibility questions','actual approval']) assert(text.includes(lens));
 assert.match(text,/Unknown rights, cast interest, finance, market, budget and distribution remain unknown/);
 assert.match(text,/No unsupported guarantees, score, outreach, rewrite, save or production management/);
});
test('Elara and Pitch skill explicitly retrieve shared reference, no new skill',()=>{
 const ref=read('../skills/plotpickle-creative/references/pitch-readiness-greenlight.md');
 assert.match(ref,/Recognition is not demand or permission/);assert.match(ref,/no new duplicate input fields/);
 for(const p of ['../skills/plotpickle-creative/SKILL.md','../skills/plotpickle-elara/SKILL.md','../skills/plotpickle-pitch-deck/SKILL.md'])
  assert.match(read(p),/pitch-readiness-greenlight\.md/);
});

test('audience-specific original pitch practice uses the same lesson and requires evidence',()=>{
 const section=lesson.sections.find(x=>x.heading==='Optional: Audience-specific pitch writing');
 assert.equal(section.points.length,5);
 assert.match(section.points.join(' '),/verifiable source/);
 assert.match(section.points.join(' '),/No invented market demand/);
 assert.match(section.points.join(' '),/no automatic changes/);
 assert.ok(lesson.sections.some(x=>x.heading==='Audience promise practice'));
 assert.match(read('../skills/plotpickle-creative/references/pitch-readiness-greenlight.md'),/Audience-specific pitch writing/);
 assert.equal(lesson.sources.length,0);
});
