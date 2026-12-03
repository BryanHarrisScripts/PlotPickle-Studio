import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readStoryGraph, lookupStoryGraph } from './story-knowledge-graph.mjs';
const story = 'fixture-missing-key', owner = 'fixture-owner';
const row = (id, sceneNumber, type, text) => ({ id, sceneId:'scene-'+sceneNumber, sceneNumber, type, text });
const passages = [
  row('setup',1,'action','The cabinet key vanishes.'),
  row('ivo',1,'character','IVO'),
  row('accuse',1,'dialogue','Dee stole the key.'),
  row('dee',2,'character','DEE'),
  row('found',2,'action','Dee pulls the missing key from the drain.')
];
const bytes = (rows=passages, revision=1, id=story) => Buffer.from(JSON.stringify({
  format:'2.0-foundation', id, revision, sourceEvidence:{ screenplay:{ passages:rows } },
  production:{ approvedAssets:['fixture-lock'] }
}));
function fixture(original=bytes(), revision=1) {
  const sha256 = createHash('sha256').update(original).digest('hex');
  const source = {id:story, revision, sha256};
  const input = {projectId:story, revision, sha256};
  const host = {principal:owner, authorizedProjects:new Set([story]),
    resolveSource:async () => ({principal:owner, bytes:original}), verifiedReviews:new Set()};
  return {original,input,source,host};
}
async function withNotes(f) {
  const graph = await readStoryGraph(f.input, f.host);
  const char = label => graph.nodes.find(n => n.label===label).id;
  return {source:f.source, threads:[{id:'key',label:'Missing key'}],links:[
    {id:'setup-1',type:'setup',from:'key',sceneId:'scene-1',passageIds:['setup']},
    {id:'rumour-1',type:'accusation',from:char('IVO'),to:char('DEE'),sceneId:'scene-1',passageIds:['accuse'],confirmed:true},
    {id:'key-dee',type:'thread-involvement',from:'key',to:char('DEE'),sceneId:'scene-2',passageIds:['found']},
    {id:'payoff-1',type:'payoff',from:'key',sceneId:'scene-2',passageIds:['found']}
  ]};
}
const code = code => err => err?.code === code;

test('two scenes and exact passages, candidate payoff and reported accusation; deterministic and preserves source bytes', async () => {
  const f=fixture(), before=Buffer.from(f.original), annotations=await withNotes(f);
  const graph=await readStoryGraph({...f.input,annotations}, f.host);
  const result=lookupStoryGraph(graph,f.source,{type:'thread',label:'Missing key'});
  assert.deepEqual(result.scenes.map(s=>s.sceneNumber),[1,2]);
  assert.deepEqual(result.links.flatMap(l=>l.passageIds).sort(),['found','found','setup']);
  assert.equal(result.match.payoff,'candidate');
  assert.deepEqual(result.related.map(r=>[r.node.label,r.status]),[['DEE','inferred']]);
  assert.equal(graph.links.find(l=>l.type==='accusation').status,'reported-claim');
  assert.ok(graph.links.every(l=>l.source.sha256===f.source.sha256));
  assert.deepEqual(graph,await readStoryGraph({...f.input,annotations},f.host));
  assert.deepEqual(f.original,before);
});
test('review applies to exact evidence and cannot turn a speech claim into a fact',async()=>{
  const f=fixture(), annotations=await withNotes(f), i={...f.input,annotations};
  let g=await readStoryGraph(i,f.host);
  for (const l of g.links.filter(l=>l.reviewKey)) f.host.verifiedReviews.add(l.reviewKey);
  g=await readStoryGraph(i,f.host);
  assert.equal(lookupStoryGraph(g,f.source,{type:'thread',label:'Missing key'}).match.payoff,'confirmed');
  assert.equal(g.links.find(l=>l.type==='accusation').status,'reported-claim');
  annotations.threads[0].label='Different claim';
  g=await readStoryGraph(i,f.host);
  assert.equal(g.links.find(l=>l.type==='payoff').status,'inferred');
});
test('removed payoff expires both old graph and annotations',async()=>{
  const f=fixture(), annotations=await withNotes(f), g=await readStoryGraph({...f.input,annotations},f.host);
  const next=fixture(bytes(passages.filter(r=>r.id!=='found'),2),2);
  assert.throws(()=>lookupStoryGraph(g,next.source,{type:'thread',label:'Missing key'}),code('STALE_GRAPH'));
  await assert.rejects(readStoryGraph({...next.input,annotations},next.host),code('STALE_ANNOTATIONS'));
  await assert.rejects(readStoryGraph({...next.input,annotations:{...annotations,source:next.source}},next.host),code('UNBOUND_EVIDENCE'));
  const refreshed=await readStoryGraph({...next.input,annotations:{...annotations,source:next.source,links:annotations.links.filter(l=>!l.passageIds.includes('found'))}},next.host);
  assert.equal(lookupStoryGraph(refreshed,next.source,{type:'thread',label:'Missing key'}).match.payoff,'not-evidenced-in-this-revision');
});
test('denies ungranted projects before lookup and refuses another account’s result',async()=>{
  const f=fixture();
  const host={...f.host,resolveSource:()=>assert.fail('unauthorized lookup attempted')};
  await assert.rejects(readStoryGraph({...f.input,projectId:'other'},host),code('NOT_AUTHORIZED'));
  await assert.rejects(readStoryGraph(f.input,{...f.host,resolveSource:async()=>({principal:'other',bytes:f.original})}),code('NOT_AUTHORIZED'));
});
test('same revision with wrong bytes is stale',async()=>{
  const f=fixture();
  await assert.rejects(readStoryGraph({...f.input,sha256:'0'.repeat(64)},f.host),code('STALE_SOURCE'));
});
test('missing source information stays unknown and duplicate evidence is rejected',async()=>{
  const blank=fixture(bytes([]));
  let g=await readStoryGraph(blank.input,blank.host);
  assert.equal(g.state,'unknown');
  assert.equal(lookupStoryGraph(g,blank.source,{type:'character',label:'Ivo'}).status,'unknown');
  const dup=fixture(bytes([...passages,passages[0]]));
  await assert.rejects(readStoryGraph(dup.input,dup.host),code('INVALID_PASSAGES'));
});
test('different exact cues can make lookup ambiguous without auto-merging',async()=>{
  const f=fixture(bytes([...passages,row('ivo2',2,'character','Ivo')]));
  const g=await readStoryGraph(f.input,f.host);
  const match=lookupStoryGraph(g,f.source,{type:'character',label:'Ivo'});
  assert.equal(match.status,'ambiguous');
  assert.equal(match.matches.length,2);
});
test('wrong-scene and missing-passage evidence is rejected',async()=>{
  const f=fixture(), annotations=await withNotes(f);
  for (const ref of ['setup','missing']) {
    annotations.links.find(l=>l.type==='payoff').passageIds=[ref];
    await assert.rejects(readStoryGraph({...f.input,annotations},f.host),code('UNBOUND_EVIDENCE'));
  }
});
