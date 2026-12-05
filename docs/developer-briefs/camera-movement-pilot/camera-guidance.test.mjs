import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readStudioStoryGraph } from '../../../skills/read-plotpickle-project/scripts/studio-story-graph-adapter.mjs';
import { composeCameraGuidance, lesson } from './compose-camera-guidance.mjs';

const id = 'camera74-fixture', revision = 3, cue = 'ari-cue';
const sourceDocument = JSON.stringify({format:'2.0-foundation',id,revision,sourceEvidence:{screenplay:{passages:[
  {id:cue,sceneId:'rehearsal',sceneNumber:1,type:'character',text:'ARI'},
  {id:'action-1',sceneId:'rehearsal',sceneNumber:1,type:'action',text:'Ari turns on a lamp in the rehearsal room.'}
]}},production:{approvedAssets:['fixture-lock']}});
const hash = createHash('sha256').update(sourceDocument).digest('hex');
const source = {id,revision,sha256:hash};
const shot = {id:'fixture-shot-01',source,sceneId:'rehearsal',passageId:cue};
const saved = Object.freeze({project:Object.freeze({id,sourceRevision:revision,ppfSha256:hash}),sourceDocument});
const args = {projectId:id,sourceRevision:revision,ppfSha256:hash,type:'character',label:'Ari'};
const req = new Request('https://fixture.invalid/mcp',{headers:{'oai-authenticated-user-id':'fixture-owner'}});
const graphFor = (a=args,request=req, state=saved) => readStudioStoryGraph(request,a,{loadActive:async()=>state});
const row = (at, viewerKnows, characterKnows, verdict='not-observable', observation=null) =>
  ({at,viewerKnows,characterKnows,verdict,observation});
const horror = {intent:'Intend a late surprise',checkpoints:[
  row('opening','The doorway restricts my view','Ari sees a desk','on-plan','Divider masks the performer'),
  row('midpoint','I see only Ari and the desk','Ari is focused on the lamp','off-plan','Head visible over divider'),
  row('closing','A performer is visible to the viewer','Ari has not looked back')
]};
const comedy = {intent:'Intend comic anticipation',checkpoints:[
  row('opening','The room looks ordinary','Ari sees a desk'),
  row('midpoint','I see the mascot','Ari faces away','on-plan','Track clears the divider'),
  row('closing','I wait for Ari to turn','Ari has not seen the mascot')
]};
const run = (graph, override={}) => composeCameraGuidance({source,graph,shot,plan:horror,...override});

test('live-shaped adapter links exact synthetic cue without modifying story',async()=>{
  const original=JSON.stringify(saved), graph=await graphFor();
  assert.equal(graph.projectMutated,false);
  const result=run(graph);
  assert.equal(result.status,'proposal');
  assert.deepEqual(result.evidence,{sceneId:'rehearsal',passageId:cue,shotId:shot.id});
  assert.equal(result.intendedAudienceEffect.status,'hypothesis');
  assert.equal(result.approval,'not-assessed');
  assert.equal(result.projectMutated,false);
  assert.equal(JSON.stringify(saved),original);
});
test('horror and comedy are alternatives tied to the same scene, not graph facts',async()=>{
  const graph=await graphFor(), before=JSON.stringify(graph);
  const a=run(graph), b=run(graph,{plan:comedy});
  assert.deepEqual(a.evidence,b.evidence);
  assert.equal(a.lesson,b.lesson);
  assert.equal(a.checkpoints[1].verdict,'off-plan');
  assert.equal(b.checkpoints[1].verdict,'on-plan');
  assert.notEqual(a.checkpoints[1].viewerKnows,b.checkpoints[1].viewerKnows);
  assert.equal(JSON.stringify(graph),before);
});
test('unseen final frame remains not observable',async()=>{
  const result=run(await graphFor());
  assert.equal(result.checkpoints[2].verdict,'not-observable');
  assert.equal(result.checkpoints[2].observation,null);
});
test('a fabricated observation on an unobserved frame is rejected',async()=>{
  const graph=await graphFor(),p=structuredClone(horror);
  p.checkpoints[2].observation='Imagined frame';
  assert.throws(()=>run(graph,{plan:p}),/INVALID_PLAN/);
});
test('duplicate or out-of-order checkpoints are rejected',async()=>{
  const graph=await graphFor(),p=structuredClone(horror);
  p.checkpoints[1].at='opening';
  assert.throws(()=>run(graph,{plan:p}),/INVALID_PLAN/);
});
test('stale revision or fingerprint cannot attach a proposal',async()=>{
  const graph=await graphFor();
  for(const delta of [{revision:4},{sha256:'0'.repeat(64)}]){
    assert.throws(()=>run(graph,{source:{...source,...delta}}),/STALE_GRAPH/);
    assert.throws(()=>run(graph,{shot:{...shot,source:{...source,...delta}}}),/STALE_SHOT/);
  }
});
test('uncited scene or passage and unknown character stay unbound',async()=>{
  const graph=await graphFor();
  for(const item of [{...shot,sceneId:'different'},{...shot,passageId:'action-1'}])
    assert.equal(run(graph,{shot:item}).status,'unbound-evidence');
  assert.equal(run(await graphFor({...args,label:'Not in this scene'})).status,'unbound-evidence');
});
test('missing auth and wrong active project fail at the original graph boundary',async()=>{
  await assert.rejects(graphFor(args,new Request('https://fixture.invalid/mcp')),e=>e.code==='SIGN_IN_REQUIRED');
  await assert.rejects(graphFor({...args,projectId:'other'}),e=>e.code==='NO_AUTHORIZED_ACTIVE_SOURCE');
});
test('invalid identifiers or verdict fail closed',async()=>{
  const graph=await graphFor(),p=structuredClone(horror);
  p.checkpoints[0].verdict='approved';
  assert.throws(()=>run(graph,{plan:p}),/INVALID_PLAN/);
  assert.throws(()=>run(graph,{shot:{...shot,id:''}}),/INVALID_SHOT/);
  assert.throws(()=>run(graph,{source:{...source,sha256:9}}),/INVALID_SOURCE/);
});
test('packaged guidance maps all four stages and locates the lesson',async()=>{
  const root=new URL('../../../',import.meta.url);
  const text=await readFile(new URL(lesson,root),'utf8');
  for(const label of ['Learn','Experiment','Develop','Pitch']) assert.match(text,new RegExp('## '+label+':'));
  assert.match(text,/Learn lesson · Visual Storytelling/);
  assert.match(text,/95add77d06fec2756ebc3492a098db9c6cbb752c/);
  const skill=await readFile(new URL('skills/plotpickle-cinematographer/SKILL.md',root),'utf8');
  assert.match(skill,/references\/plan-the-move\.md/);
});
