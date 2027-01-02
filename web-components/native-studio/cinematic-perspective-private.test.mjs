import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import graph from './knowledge-data.mjs';
import {CINEMATIC_REFERENCE_ID as cinematic,OPENING_TITLE_REFERENCE_ID as title,withCreativeReferenceContext,selectKnowledge} from './knowledge-retrieval.mjs';
import {learnAction} from './learn-action.mjs';
const locator='Optional perspective: what a listener is allowed to know';
const aliases=[['sound distance changes audience knowledge','perspective'],['recording viewpoint versus story truth','perspective'],['audience hears presence but not words','perspective'],['sound bridge private cost public praise','sound'],['prelap exposes private effort','sound'],['direct dialogue boundary later violated','dialogue'],['earned direct refusal after broken promise','dialogue']];
const natural=['How does sound distance changes audience knowledge in this scene?','Can a sound bridge private cost public praise juxtapose rather than synchronize two scenes?','Is an earned direct refusal after broken promise dramatic action?'];
const negative=['change audio gain on shot B01 S07','open an empty timeline','show all lessons','check the shape of a hand','design an opener using typography and score','show screenplay scoring','background noise reduction','caption accessibility compliance','sound bridge','direct dialogue','broken promise','audience knowledge','public praise','private effort','boundary violated','recording viewpoint'];
const sourceReasons=r=>r.groups['optional-reference'].flatMap(x=>x.reasons).filter(x=>x.source?.locator===locator);
test('new narrow aliases retrieve the same existing cinematic source and section without story access',async()=>{
 const g=withCreativeReferenceContext(graph),node=g.nodes.find(n=>n.id===cinematic),f=readFileSync(new URL('../../'+node.source.path,import.meta.url));
 assert.equal(createHash('sha256').update(f).digest('hex'),'4fede2d32c30cb1f309ae8365964831cf8c7210fa6e8d8192487effb0af4c84c');assert.equal(node.source.sourceCommit,'43edd1154d21ab6ba933f2c0d17f72c9b9c000d0');assert.equal(node.source.url,null);
 assert.match(f.toString('utf8'),/A sound can remain absolutely real/);assert.match(f.toString('utf8'),/A motivated sound bridge/);assert.match(f.toString('utf8'),/Let a clear earlier request/);
 for(const [query,concept] of aliases){const r=await learnAction({query,stage:'Edit'},()=>assert.fail('no story access'));const ref=r.groups['optional-reference'][0];assert.equal(ref?.id,cinematic,query);assert.equal(ref.source.sha256,node.source.sha256);assert.equal(ref.source.sourceCommit,node.source.sourceCommit);assert.equal(ref.source.url,null);assert.equal(ref.trace,'candidate-retrieved-not-applied');assert.ok(sourceReasons(r).length,query);assert.ok(g.edges.some(e=>e.from==='concept:'+concept&&e.to===cinematic),query);assert.ok(r.groups.lesson.length,query);for(const k of ['consulted','applied','reviewed'])assert.deepEqual(r.trace[k],[]);}
 for(const query of natural){const r=await learnAction({query,stage:'Develop'},()=>assert.fail('no story access'));assert.equal(r.groups['optional-reference'][0]?.id,cinematic,query);assert.ok(sourceReasons(r).length,query);}
 const r=await learnAction({query:'audience hears presence but not words; sound bridge private cost public praise; earned direct refusal after broken promise',stage:'Edit'},()=>assert.fail('no story access'));assert.equal(r.groups['optional-reference'].length,1);assert.equal(r.groups['optional-reference'][0].id,cinematic);assert.equal(sourceReasons(r).length,3);assert.equal(g.coverage.actual.lesson,116);assert.equal(g.coverage.actual.study,100);assert.equal(g.coverage.actual['optional-reference'],4);
});
test('generic technical requests and existing context do not trigger new narrative perspective locator',async()=>{
 for(const query of negative)for(const stage of ['Design','Develop','Edit']){const r=await learnAction({query,stage},()=>assert.fail('no story access'));assert.equal(sourceReasons(r).length,0,query);}
 for(const [query,id] of [['wrist elbow shoulder',cinematic],['colored reel identification',cinematic],['title sequence mechanical motif',title],['opening title music',title]]){const r=selectKnowledge(graph,{query,stage:'Design'});assert.equal(r.groups['optional-reference'][0]?.id,id);assert.equal(sourceReasons(r).length,0,query);}
 const g=withCreativeReferenceContext(graph),ref=g.nodes.find(x=>x.id===cinematic),tampered={...g,sources:{...g.sources,[ref.source.path]:{...g.sources[ref.source.path],sha256:'0'.repeat(64)}}};assert.ok(!selectKnowledge(tampered,{query:'audience hears presence but not words',stage:'Edit'}).groups['optional-reference'].some(x=>x.id===cinematic));
});
