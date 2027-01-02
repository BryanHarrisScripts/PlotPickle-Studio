import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import graph from './knowledge-data.mjs';
import {OPENING_TITLE_REFERENCE_ID,CINEMATIC_REFERENCE_ID,withCinematicReference,withContextReferences,withOpeningTitleReference,withCreativeReferenceContext,selectKnowledge} from './knowledge-retrieval.mjs';
import {learnAction,knowledgeTool} from './learn-action.mjs';
import {controlGraphProjection,packControlGraph,unpackControlGraph} from './control-graph.mjs';
const title=OPENING_TITLE_REFERENCE_ID,action=CINEMATIC_REFERENCE_ID;
const positives=['opening titles','main title','opening credits','title design','musical identity','title card typography','title safe margins','main title montage','title score','title musical motif','opening title transition','graphic reveal musical phrase','cold open versus title card','opening title readability','opening title material detail','title sequence mechanical motif','opening title macro detail','opening title layered silhouette','opening title integrated wordmark','opening title spatial journey','title sequence visual journey','opening title geography','How should the main title transition into the first important dialogue?'];
const negatives=['character motivation','sound Foley ambience','score screenplay','make music','music library','dialogue','camera','opening scene','lighting','title insurance','car title transfer','film credits export','subtitle timing','marketing poster','refrigerator','title','music','score','opening','credits','typography','motif','mechanical motif','spatial journey','macro detail','integrated wordmark','layered silhouette','geography','material detail','reel motor','light reflection'];
const anatomy=['wrist elbow shoulder','wrist to elbow to shoulder','hand ownership continuity','hand belongs to character','reaching hand continuity','sleeve and prop continuity'];
test('optional title adds only one reference to canonical graph; anatomy reuses Learn action reference and title is visible in existing Graph',()=>{
 const prev=withCinematicReference(withContextReferences(graph)),next=withCreativeReferenceContext(graph);
 assert.equal(next.nodes.length,prev.nodes.length+1);
 assert.deepEqual(next.nodes.slice(0,prev.nodes.length),prev.nodes);
 assert.deepEqual(next.edges.slice(0,prev.edges.length),prev.edges);
 assert.equal(next.coverage.actual.lesson,116);assert.equal(next.coverage.actual.study,100);
 assert.equal(next.coverage.actual['optional-reference'],4);
 assert.equal(withOpeningTitleReference(next),next);assert.equal(withCreativeReferenceContext(next),next);
 for(const id of [title,action]){
  const n=next.nodes.find(n=>n.id===id),data=readFileSync(new URL('../../'+n.source.path,import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),n.source.sha256);
  assert.ok(n.source.sourceCommit);assert.equal(n.source.url,null);
  const p=controlGraphProjection(graph),mounted=unpackControlGraph(packControlGraph(p));
  assert.equal(p.nodes.find(x=>x.id===id).source.sha256,n.source.sha256);assert.equal(mounted.sources[n.source.path].sha256,n.source.sha256);
  assert.deepEqual(JSON.parse(JSON.stringify(mounted)),JSON.parse(JSON.stringify(p)));
 }
 for(const id of ['concept:visual','concept:sound','concept:editing','concept:pacing','concept:delivery','skill:plotpickle-elara','skill:plotpickle-director','skill:plotpickle-design'])assert.ok(next.edges.some(e=>e.from===id&&e.to===title),id);
 assert.ok(next.edges.some(e=>e.from==='concept:continuity'&&e.to===action));
 assert.match(knowledgeTool.description,/opening-titles-and-musical-identity\.md/);
});
test('actual Learn optional opening title and anatomy aliases, negatives, no story access or writes',async()=>{
 for(const [queries,id] of [[positives,title],[anatomy,action],[['prop legibility','explanatory lettering','colored reel identification','unreadable denomination'],action]])for(const query of queries){
  const result=await learnAction({query,stage:'Edit'},()=>assert.fail('unscoped retrieval must not read story'));
  assert.equal(result.groups['optional-reference'][0]?.id,id,query);
  assert.equal(result.groups['optional-reference'][0].trace,'candidate-retrieved-not-applied');
  for(const key of ['consulted','applied','reviewed'])assert.deepEqual(result.trace[key],[],query);
 }
 for(const query of negatives)assert.ok(!selectKnowledge(graph,{query,stage:'Develop'}).groups['optional-reference'].some(x=>x.id===title),query);
 for(const query of ['hand','elbow pain','shoulder surgery','wrist injury','character wardrobe','prop catalog','hand sanitizer','animation rig','reel motor'])assert.ok(!selectKnowledge(graph,{query,stage:'Design'}).groups['optional-reference'].some(x=>x.id===action),query);
});
test('tampered title source and stale graph do not return verified reference',()=>{
 const g=withCreativeReferenceContext(graph),ref=g.nodes.find(n=>n.id===title);
 const bad={...g,sources:{...g.sources,[ref.source.path]:{...g.sources[ref.source.path],sha256:'0'.repeat(64)}}};
 assert.ok(!selectKnowledge(bad,{query:'main title',stage:'Design'}).groups['optional-reference'].some(x=>x.id===title));
 assert.throws(()=>selectKnowledge(graph,{query:'main title',stage:'Design',commit:'wrong'}),/STALE_GRAPH/);
});
