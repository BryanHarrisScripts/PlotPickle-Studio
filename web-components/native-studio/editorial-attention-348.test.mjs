import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import graph from './knowledge-data.mjs';
import {withDecisionReference,withEditorialReference,withContextReferences,EDITORIAL_REFERENCE_ID,selectKnowledge} from './knowledge-retrieval.mjs';
import {controlGraphProjection} from './control-graph.mjs';
import {learnAction} from './learn-action.mjs';
import {PRODUCTION_CRAFT_LABS,EDITORIAL_DECISIONS} from './integrated-learn-lessons.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('#348 one independent contextual graph reference preserves all existing nodes and edges, 116 lessons and twenty editorial decisions',()=>{
 const prev=withDecisionReference(graph),next=withContextReferences(graph);
 assert.equal(next.nodes.length,prev.nodes.length+1);
 assert.deepEqual(next.nodes.slice(0,prev.nodes.length),prev.nodes);assert.deepEqual(next.edges.slice(0,prev.edges.length),prev.edges);
 assert.equal(next.coverage.actual.lesson,116);assert.equal(next.coverage.actual.skill,51);assert.equal(next.coverage.actual.concept,35);assert.equal(EDITORIAL_DECISIONS.length,20);
 assert.equal(withEditorialReference(next),next);assert.equal(next.coverage.actual['optional-reference'],2);
 const n=next.nodes.find(n=>n.id===EDITORIAL_REFERENCE_ID);
 const doc=read(n.source.path),bundled=read('skills/plotpickle-creative/references/editorial-attention-reference.md');
 assert.equal(sha(doc),n.source.sha256);assert.deepEqual(doc,bundled);
 assert.match(next.sources[n.source.path].url,/7c0727ae35320faf0aa2da863009e8dc44ecfe57/);
 assert.ok(controlGraphProjection(graph).nodes.some(n=>n.id===EDITORIAL_REFERENCE_ID));
 for(const id of ['concept:editing','concept:audience','concept:visual','concept:delivery','concept:sound','concept:pacing','lesson:hold-or-cut','skill:plotpickle-elara','skill:plotpickle-creative-editor'])assert.ok(next.edges.some(e=>e.from===id&&e.to===EDITORIAL_REFERENCE_ID));
 assert.match(PRODUCTION_CRAFT_LABS['visual-storytelling/hold-or-cut'].paragraphs.join(' '),/Long-film resolution/);
});
test('#348 Learn in Action retrieves relevant editorial context read-only with trace separate; ordinary queries do not force it',async()=>{
 for(const query of ['eye trace','zero dead air','graphic easing','karaoke captions','promotional loop','physical push versus zoom','impact accent','editorial attention']){
  const r=await learnAction({query,stage:'Edit'},()=>assert.fail('no story access'));
  assert.equal(r.groups['optional-reference'][0]?.id,EDITORIAL_REFERENCE_ID,query);assert.equal(r.groups['optional-reference'][0].trace,'candidate-retrieved-not-applied');
  assert.ok(r.concepts.length);assert.deepEqual(r.trace.applied,[]);assert.deepEqual(r.trace.consulted,[]);
 }
 assert.equal(selectKnowledge(graph,{query:'character motivation',stage:'Develop'}).groups['optional-reference'].some(x=>x.id===EDITORIAL_REFERENCE_ID),false);
 assert.equal(selectKnowledge(graph,{query:'unrelated refrigerator part',stage:'Design'}).groups['optional-reference'].length,0);
});
