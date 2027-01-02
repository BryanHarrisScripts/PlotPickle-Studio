import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import graph from './knowledge-data.mjs';
import {withDecisionReference,withEditorialReference,withContextReferences,withCinematicReference,CINEMATIC_REFERENCE_ID,selectKnowledge} from './knowledge-retrieval.mjs';
import {controlGraphProjection,packControlGraph,unpackControlGraph} from './control-graph.mjs';
import {learnAction,knowledgeTool} from './learn-action.mjs';
test('cinematic reference adds an optional source only and preserves complete original graph',()=>{
 const previous=withEditorialReference(withDecisionReference(graph)),next=withCinematicReference(withContextReferences(graph));
 assert.equal(next.nodes.length,previous.nodes.length+1);
 assert.deepEqual(next.nodes.slice(0,previous.nodes.length),previous.nodes);
 assert.deepEqual(next.edges.slice(0,previous.edges.length),previous.edges);
 assert.deepEqual(next.coverage.actual,{...previous.coverage.actual,'optional-reference':3});
 assert.equal(next.coverage.actual.lesson,116); assert.equal(next.coverage.actual.study,100);
 assert.equal(withCinematicReference(next),next);
 const ref=next.nodes.find(n=>n.id===CINEMATIC_REFERENCE_ID);
 const bytes=readFileSync(new URL('../../'+ref.source.path,import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),ref.source.sha256);
 assert.equal(ref.source.sha256,next.sources[ref.source.path].sha256);
 assert.equal(next.sources[ref.source.path].url,null);
 assert.match(bytes.toString('utf8'),/Robin, the hall caretaker/);
 assert.match(bytes.toString('utf8'),/small matching sticker, tape tab or elastic/);
 assert.match(bytes.toString('utf8'),/not a checklist/);
 assert.match(knowledgeTool.description,/action-lines-to-cinematic-decisions\.md/);
 for(const id of ['concept:sound','concept:perspective','concept:dialogue','lesson:screenplay-reveals-and-causality','lesson:dialogue-breath-test-lab','skill:plotpickle-continuity','skill:plotpickle-director','skill:plotpickle-creative-editor'])assert.ok(next.edges.some(e=>e.from===id&&e.to===CINEMATIC_REFERENCE_ID),id);
 const projected=controlGraphProjection(graph);
 assert.equal(projected.nodes.length,previous.nodes.length+2); assert.equal(projected.nodes.find(x=>x.id===CINEMATIC_REFERENCE_ID).source.sha256,ref.source.sha256); assert.deepEqual(JSON.parse(JSON.stringify(unpackControlGraph(packControlGraph(projected)))),JSON.parse(JSON.stringify(projected)));
});
const nextSourceUrl=null;
test('actual Learn in Action returns narrow original-reference candidates without project access',async()=>{
 for(const query of ['withheld vantage','practical light reveals information','deliberately direct dialogue','receiver’s consequential choice','recorded-evidence continuity','listener hold versus speaker cut','motion intent versus result','isolated editorial passes','original look transfer','prop legibility','explanatory lettering','colored reel identification','unreadable denomination','How can a public announcement be heard differently and how do I verify that exact replay without rewriting it?']){
  const r=await learnAction({query,stage:'Edit'},()=>assert.fail('no story access'));
  const ref=r.groups['optional-reference'][0];
  assert.equal(ref?.id,CINEMATIC_REFERENCE_ID,query);
  assert.equal(ref.trace,'candidate-retrieved-not-applied');
  assert.match(ref.source.sha256,/^[0-9a-f]{64}$/);
  assert.ok(ref.source.sourceCommit);assert.equal(ref.source.url,nextSourceUrl);
  assert.ok(r.concepts.length);assert.ok(r.groups.lesson.length);
  for(const k of ['consulted','applied','reviewed'])assert.deepEqual(r.trace[k],[]);
 }
 for(const query of ['character motivation','sound Foley ambience','unrelated refrigerator part','reel motor']){
  const r=selectKnowledge(graph,{query,stage:'Develop'});
  assert.ok(!r.groups['optional-reference'].some(x=>x.id===CINEMATIC_REFERENCE_ID));
 }
});
