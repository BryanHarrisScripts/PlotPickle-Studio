import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {OVERNIGHT_BENCHMARK_REPORTS as reports} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {renderBenchmarkReader} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {SCREENPLAY_SCOREBOARD as scores} from '../web-components/native-studio/screenplay-scoreboard-data.mjs';
import {screenplayScoreboardModel as model} from '../web-components/native-studio/screenplay-scoreboard.mjs';
import g from '../web-components/native-studio/knowledge-data.mjs';
import {selectKnowledge} from '../web-components/native-studio/knowledge-retrieval.mjs';
const base='d46995bd12127c985fc085facd9efc536e284074';
const ref='skills/plotpickle-creative/references/';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const prior=p=>execFileSync('git',['show',base+':'+p],{encoding:'utf8'});
const data='web-components/native-studio/';
const date='overnight-benchmark-2026-12-30';
const wanted=[90.75,92.75,93,93,91.25,89,93,92.75,92.75,93.5,86.25,93.5,91.25,93,92.75,92.75];
const pages=[81,101,91,101,123,117,104,114,80,94,136,101,105,101,66,115];
const old=JSON.parse(prior(data+'screenplay-scoreboard-data.mjs').split('export const SCREENPLAY_SCOREBOARD = ')[1].trim().replace(/;$/,''));
const newest=reports.find(r=>r.id===date);
const cohort=scores.slice(0,84);
test('310 archive and exact frozen score inventory; no earlier score drift',()=>{
 assert.equal(newest.id,date);assert.equal(newest.scoredDrafts,16);assert.equal(newest.studies.length,16);
 assert.equal(reports.slice(0,6).reduce((a,b)=>a+b.scoredDrafts,0),84);
 for(const r of reports.slice(0,5))assert.equal(r.markdown,prior(ref+r.id+'.md'));
 assert.deepEqual(scores.slice(0,68),old);assert.deepEqual(cohort.slice(68).map(s=>s.craft),wanted);
 assert.equal(new Set(cohort.map(s=>s.title.normalize('NFKD').toLowerCase())).size,84);
 assert.equal(pages.reduce((a,b)=>a+b),1630);assert.equal(wanted.reduce((a,b)=>a+b)/16,91.953125);
 assert.equal(model(cohort).top,27);
 assert.equal(cohort.filter(s=>model(cohort).ranks[s.title]<=25&&scores.indexOf(s)>=68).length,11);
 assert.ok(cohort.slice(68).every(s=>s.rtLink===null&&s.grossLink===null&&s.streamLink===null));
 assert.equal(scores.find(s=>s.title==='The Nice Guys (2003 draft)').year,2003);
 assert.match(newest.markdown,/10,052/);
 assert.doesNotMatch(newest.markdown,/libfile_|chatgpt\.com\/library|account_id|appgprj_|education\/screenplays|mean absolute critic gap|critic gap tightened/i);
 const html=renderBenchmarkReader(reports,s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;'));
 for(const [i,r] of newest.studies.entries()){
  assert.equal(r.markdown,read(ref+date+'-studies/'+r.id+'.md'));
  assert.ok(r.markdown.includes(wanted[i].toFixed(2))||r.markdown.includes(String(wanted[i])));
  assert.doesNotMatch(r.markdown,/libfile_|chatgpt\.com\/library|account_id|appgprj_|education\/screenplays/i);
  assert.ok(html.includes(r.title));
 }
 assert.match(html,/100 scored drafts across 7 dated studies/);
});
test('310 graph contains all 16 real reports, source hashes, existing books and context-based retrieval',()=>{
 assert.equal(g.coverage.actual.study,100);assert.equal(g.coverage.studyIndividual,68);
 assert.equal(g.coverage.actual.lesson,116);assert.equal(g.coverage.actual.skill,51);assert.equal(g.books.length,24);
 const ids=new Set(g.nodes.map(n=>n.id));
 for(const r of newest.studies){
  const n=g.nodes.find(n=>n.type==='study'&&n.title===r.title);
  assert.ok(n,r.title);
  assert.equal(n.source.sha256,createHash('sha256').update(read(n.source.path)).digest('hex'));
  const es=g.edges.filter(e=>e.from===n.id);
  assert.ok(es.some(e=>e.type==='ILLUSTRATES_CONCEPT'));assert.ok(es.some(e=>e.type==='REPORT_REFERENCES_LEARN'));assert.ok(es.some(e=>e.type==='REPORT_REFERENCES_BOOK'));
  assert.ok(es.every(e=>ids.has(e.to)));
  const q=selectKnowledge(g,{query:r.title,stage:'Develop'});
  assert.ok(q.groups.study.some(s=>s.id===n.id));assert.deepEqual(q.trace.applied,[]);
 }
 for(const query of ['reciprocal agency listener agency','success liability independent outcomes','witness account observed trace','changed options tempo map']){
  const q=selectKnowledge(g,{query,stage:'Develop'});
  assert.ok(q.groups.study.some(s=>s.id.startsWith('study:2026-12-30:')),query);
  assert.ok(q.groups.lesson.length,query);assert.deepEqual(q.trace.applied,[]);
 }
});

