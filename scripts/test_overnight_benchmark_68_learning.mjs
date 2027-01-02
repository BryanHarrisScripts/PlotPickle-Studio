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
// Verified GitHub historical contents metadata and actual git-show bytes at the
// immutable commit/tree. Only hashes, IDs, order and counts are stored for CI
// that cannot resolve an old path (e.g. partial checkout or historical object eviction).
const base='5da633eb1a0e3642470f57b626fab103030455fd';
const historyBytes=raw('scripts/fixtures/learn-history/overnight-benchmark-68-original-hashes.json');
const hash=(v,algorithm='sha256')=>createHash(algorithm).update(v).digest('hex');
assert.equal(hash(historyBytes),'66f9ef8974d5e8cc7655145a76b8015e86278c6a2b2e58b6da4d6aeeb59a8975');
const history=JSON.parse(historyBytes);
assert.equal(history.schema,'plotpickle.learn-history-hash-manifest.v1');
assert.equal(history.historicalCommit,base);
assert.equal(history.historicalTree,'ce29f842cbf7b6be404e0f976d811f5d51eaa057');
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const exactGit=(...args)=>execFileSync('git',args,{maxBuffer:2**20,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
const blobSha=byte=>hash(Buffer.concat([Buffer.from('blob '+byte.length+'\0'),byte]),'sha1');
function historical(p,pinned,git=exactGit){
 let bytes;
 // If Git can supply either path or exact blob, validate it. A mismatch is
 // an assertion failure, never a reason to fall back to the frozen manifest.
 try{bytes=git('show',base+':'+p)}catch{
  try{bytes=git('cat-file','blob',pinned.gitBlobSha1)}catch{return null}
 }
 assert.equal(bytes.length,pinned.sizeBytes,p);
 assert.equal(blobSha(bytes),pinned.gitBlobSha1,p);
 assert.equal(hash(bytes),pinned.rawSha256,p);
 const before=JSON.parse(bytes);
 assert.equal(before.lessonCount,pinned.lessonCount,p);assert.equal(before.sourceCount,pinned.sourceCount,p);
 assert.deepEqual(before.lessons.map(l=>({id:l.id,sectionCount:l.sections.length,canonicalSha256:hash(canonical(l))})),pinned.lessons,p);
 return before;
}
const dynamics=read(path+'character-dynamics-282.v1.json'),second=read(path+'second-viewing-practice.v1.json');
const laterWritingSections=[...read(path+'dramatic-inference-practice.v1.json').sections,...read(path+'optical-editorial-practice.v1.json').sections];
function provePriorLessons(git=exactGit){
 const index=read(path+'curriculum-index.json'),manifest=read(path+'curriculum-package-manifest.json');
 assert.equal(index.lessonCount,116);assert.equal(manifest.lessonCount,116);assert.equal(manifest.topicCount,17);assert.equal(index.sourceCount,162);
 assert.equal(canon.labs.length,7);
 const topics=[...new Set(canon.labs.map(x=>x.topic))];
 assert.deepEqual(Object.keys(history.topics),topics);
 const results=[];
 for(const topic of topics){
  const p=path+'learn/'+topic+'.json',pinned=history.topics[topic],before=historical(p,pinned,git),now=read(p),byte=raw(p);
  assert.equal(now.lessonCount,pinned.lessonCount);assert.equal(now.sourceCount,pinned.sourceCount);
  assert.equal(now.lessons.length,pinned.lessons.length);
  assert.deepEqual(now.lessons.map(l=>l.id),pinned.lessons.map(l=>l.id),topic+' exact prior lesson ID/order');
  for(const [i,lesson] of now.lessons.entries()){
   const old=pinned.lessons[i],lab=canon.labs.find(x=>x.lessonId===lesson.id&&x.topic===topic);
   const extra=[...(lab?[lab.section]:[]),...(topic===dynamics.topic&&lesson.id===dynamics.lessonId?[dynamics.section]:[]),...(topic===second.topic&&lesson.id===second.lessonId?[second.section]:[]),...(topic==='writing-craft-lab'&&lesson.number===107?[LONG_MONOLOGUE_LABS['dialogue/dialogue-speech-silence-action']]:[]),...(topic==='writing-craft-lab'?laterWritingSections.filter(a=>a.lessonId===lesson.id).map(a=>a.section):[])];
   assert.equal(lesson.sections.length,old.sectionCount+extra.length,topic+'/'+lesson.id+' section count');
   assert.deepEqual(lesson.sections.slice(old.sectionCount),extra,topic+'/'+lesson.id+' exact appended sections/order');
   const original={...lesson,sections:lesson.sections.slice(0,old.sectionCount)};
   assert.equal(hash(canonical(original)),old.canonicalSha256,topic+'/'+lesson.id+' exact original object');
   if(before)assert.deepEqual(original,before.lessons[i],topic+'/'+lesson.id+' actual historical object');
  }
  assert.equal(index.topics.find(x=>x.id===topic).gitBlobSha1,blobSha(byte));assert.equal(manifest.sourceFiles[topic].sha256,hash(byte));
  assert.equal(manifest.sourceFiles[topic].sizeBytes,byte.length);
  results.push({topic,historicalBytesVerified:before!==null,lessons:pinned.lessons.length});
 }
 return results;
}
test('seven exact original lesson additions preserve all previous content and count',()=>{
 const result=provePriorLessons();
 assert.equal(result.reduce((n,t)=>n+t.lessons,0),40);
});
test('missing historical path and blob still verify all 40 original lesson hashes and exact added sections',()=>{
 const attempts=[];const missing=(...args)=>{attempts.push(args);throw Error('Simulated unavailable historical git object')};
 const result=provePriorLessons(missing);
 assert.equal(result.reduce((n,t)=>n+t.lessons,0),40);
 assert.equal(result.every(t=>t.historicalBytesVerified===false),true);
 assert.equal(attempts.length,10);
 assert.deepEqual(attempts.filter(a=>a[0]==='cat-file').map(a=>a[2]),Object.values(history.topics).map(t=>t.gitBlobSha1));
});
test('historical byte mismatch is rejected without falling back to the pinned manifest',()=>{
 const [topic,pinned]=Object.entries(history.topics)[0];
 let calls=0;assert.throws(()=>historical(path+'learn/'+topic+'.json',pinned,()=>{calls++;return Buffer.alloc(pinned.sizeBytes)}),assert.AssertionError);
 assert.equal(calls,1);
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
