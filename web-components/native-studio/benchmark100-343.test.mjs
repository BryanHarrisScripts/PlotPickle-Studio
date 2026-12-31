import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import g from './knowledge-data.mjs';
import {selectKnowledge} from './knowledge-retrieval.mjs';
import {OVERNIGHT_BENCHMARK_REPORTS as reports} from './integrated-learn-lessons.mjs';
import {SCREENPLAY_SCOREBOARD as scores} from './screenplay-scoreboard-data.mjs';
import {screenplayScoreboardModel as model} from './screenplay-scoreboard.mjs';
const priorCount=84;
const grades=[92.75,90.25,92.75,92,93.5,92.25,92.75,91.75,92,90,91.5,93.5,91.25,92.25,93.5,92];
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('#343 16 study additions, no repeats, all source hashes and exact rankings',()=>{
 const last=reports.at(-1);assert.equal(last.id,'overnight-benchmark-2026-12-31');assert.equal(last.studies.length,16);assert.equal(reports.reduce((s,r)=>s+r.scoredDrafts,0),100);
 assert.equal(new Set(scores.map(r=>r.title.normalize('NFKD').toLowerCase())).size,100);assert.equal(scores.length,100);
 assert.deepEqual(scores.slice(priorCount).map(s=>s.craft),grades);assert.equal(model(scores).top,33);assert.ok(Math.abs(model(scores).mean-90.7655)<1e-10);
 for(const [i,r] of last.studies.entries()){
  assert.equal(scores[priorCount+i].title,r.title);assert.match(r.markdown,new RegExp(grades[i].toFixed(2)));
  const node=g.nodes.find(n=>n.type==='study'&&n.title===r.title);assert.ok(node);
  assert.equal(node.source.sha256,createHash('sha256').update(read(node.source.path)).digest('hex'));
  assert.match(scores[priorCount+i].craftSource,/9ce081620389dbc56f6f38310d8690d5f054491e/);
  assert.equal(scores[priorCount+i].rtLink,null);assert.equal(scores[priorCount+i].grossLink,null);assert.equal(scores[priorCount+i].streamLink,null);
  const edges=g.edges.filter(e=>e.from===node.id);for(const t of ['ILLUSTRATES_CONCEPT','REPORT_REFERENCES_LEARN','REPORT_REFERENCES_BOOK'])assert.ok(edges.some(e=>e.type===t));
  assert.ok(selectKnowledge(g,{query:r.title,stage:'Develop'}).groups.study.some(x=>x.id===node.id));
  assert.doesNotMatch(r.markdown,/libfile_|chatgpt\.com\/library|education\/screenplays|account_id|appgprj_/i);
 }
 assert.equal(g.coverage.actual.study,100);assert.equal(g.coverage.studyIndividual,68);assert.equal(g.coverage.conceptCoverage.study,97);assert.equal(g.coverage.actual.lesson,116);assert.equal(g.coverage.actual.skill,51);assert.equal(g.coverage.actual.topic,17);assert.equal(g.coverage.actual.concept,35);assert.equal(g.books.length,24);
});
