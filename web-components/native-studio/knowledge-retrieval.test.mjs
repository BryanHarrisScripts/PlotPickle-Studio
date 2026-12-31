import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {selectKnowledge,retrieveForStory,withDecisionReference,DECISION_REFERENCE_ID} from './knowledge-retrieval.mjs';
import {learnAction} from './learn-action.mjs';
import {readStoryGraph} from '../../skills/read-plotpickle-project/scripts/story-knowledge-graph.mjs';
import g from './knowledge-data.mjs';
const byid=new Map(g.nodes.map(x=>[x.id,x]));
const q=(query,stage=null)=>selectKnowledge(g,{query,stage});
const nums=r=>r.groups.lesson.map(x=>x.number);
const ids=r=>Object.values(r.groups).flat().map(x=>x.id);
test('canonical exact inventory 116 lessons 17 topics 51 skills 100 studies',()=>{assert.equal(g.coverage.actual.lesson,116);assert.equal(g.coverage.actual.topic,17);assert.equal(g.coverage.actual.skill,51);assert.equal(g.coverage.actual.study,100);assert.equal(g.pluginVersion,'3.1.25');assert.equal(g.coverage.actual.catalogue,340);assert.equal(g.coverage.distinctCatalogueBlobs,339);assert.equal(byid.size,g.nodes.length)});
test('all 24 exact book and block links resolve to real canonical lessons; book is planned',()=>{assert.equal(g.books.length,24);for(let i=0;i<24;i++){let x=g.books[i];assert.equal(byid.get(x.id).block,i+1);assert.equal(byid.get(x.id).act,Math.ceil((i+1)/6));assert.match(byid.get(x.id).state,/planned/);assert.equal(byid.get(x.lesson).type,'lesson')}});
test('every edge resolves to two recorded nodes; canonical resource source hashes match',()=>{for(const e of g.edges){assert.ok(byid.has(e.from)&&byid.has(e.to));if(e.source.path)assert.equal(e.source.sha256,g.sources[e.source.path]?.sha256);assert.ok(e.status)}for(const n of g.nodes.filter(x=>x.source))assert.equal(n.source.sha256,g.sources[n.source.path]?.sha256)});
test('all lessons and skills have associated concepts without changing canonical content',()=>{assert.deepEqual(g.coverage.conceptCoverage.lesson,116);assert.deepEqual(g.coverage.conceptCoverage.skill,51);assert.equal(g.coverage.sourceReferenceCount,162)});
test('68 actual individual reports and 32 synthesis records, no fictional private reports',()=>{assert.equal(g.coverage.studyIndividual,68);assert.equal(g.coverage.studySynthesisOnly,32);assert.equal(g.nodes.filter(x=>x.type==='study'&&x.state==='aggregate-synthesis').length,32)});
test('rights metadata only, no protected PDF links or raw sources stored',()=>{for(const n of g.nodes.filter(x=>x.type==='reference'||x.type==='catalogue')){assert.ok(!('content'in n)&&!('pdfUrl'in n));if(n.type==='reference')assert.match(n.rights,/not established/)}assert.ok(g.edges.filter(e=>e.type==='TITLE_MATCH_CANDIDATE').every(e=>e.status==='unverified-edition'))});
test('monologue retrieval cites relevant actual lessons and original review cases',()=>{const r=q('long monologue with subtext and emotional payoff','Develop');assert.ok(nums(r).includes(69)&&nums(r).includes(107)&&nums(r).includes(67));assert.ok(r.groups.case.some(x=>x.title.includes('My Dinner with Andre')));assert.ok(r.groups.skill.some(x=>x.title==='plotpickle-dialogue-shape'));assert.equal(r.trace.applied.length,0)});
test('character motivation retrieves playable choices and contextual psychology',()=>{const r=q('character motivation under pressure','Develop');assert.ok(nums(r).some(n=>[57,58,31].includes(n)));assert.ok(r.groups.skill.some(x=>x.title==='plotpickle-character-psychology'))});
test('composition retrieves actual visual lessons, cinematographer',()=>{const r=q('cinematic composition and lighting','Design');assert.ok(nums(r).includes(16));assert.ok(r.groups.skill.some(x=>x.id==='skill:plotpickle-cinematographer'))});
test('motion retrieves existing motion lessons',()=>{const r=q('motivated camera movement motion clip','Make');assert.ok(nums(r).includes(95)&&nums(r).includes(100));assert.ok(r.groups.skill.some(x=>x.title==='plotpickle-animation-motion-v1'))});
test('sound retrieves relevant existing audio practice and sound-focused study',()=>{const r=q('sound Foley ambience listening','Edit');assert.ok(nums(r).includes(107)&&nums(r).includes(97));assert.ok(r.groups.study.some(x=>['Sound of Metal','Daddio','The Humans',"Ma Rainey's Black Bottom"].includes(x.title)));assert.ok(q('Sound of Metal','Edit').groups.study.some(x=>x.title==='Sound of Metal'));assert.ok(r.groups.skill.some(x=>x.title==='plotpickle-editor'))});
test('editing retrieves timing and hold/cut rather than forcing a grid',()=>{const r=q('editing rhythm hold or cut','Edit');assert.ok(nums(r).includes(97));assert.ok(r.groups.skill.some(x=>x.id==='skill:plotpickle-creative-editor'))});
test('pitch includes truthful promise and audience guidance',()=>{const r=q('pitch audience promise','Share');assert.ok(nums(r).includes(110));assert.ok(r.groups.skill.some(x=>x.id==='skill:plotpickle-pitch-deck'))});
test('literal title makes even a synthesis-only film discoverable',()=>assert.ok(q('Oppenheimer').groups.study.some(x=>x.title==='Oppenheimer')));
test('unknown query is honest and returns no invented evidence',()=>{let r=q('zzqqqq unicorn-chess');assert.equal(r.status,'no-matching-knowledge');assert.equal(ids(r).length,0)});
test('bounded deterministic retrieval never claims consulted or applied',()=>{const x=q('character motivation dialogue visual motion sound editing pitch'),y=q('character motivation dialogue visual motion sound editing pitch');assert.deepEqual(x,y);assert.ok(ids(x).length<=17);assert.deepEqual(x.trace.consulted,[]);assert.deepEqual(x.trace.applied,[]);assert.ok(Object.values(x.groups).flat().every(x=>x.source.url&&x.trace==='candidate-retrieved-not-applied'))});
test('invalid query or stage and stale graph reject',()=>{assert.throws(()=>q('','Make'),/INVALID_QUERY/);assert.throws(()=>q('theme','unreal'),/INVALID_STAGE/);assert.throws(()=>selectKnowledge(g,{query:'theme',commit:'0'.repeat(40)}),/STALE_GRAPH/)});
test('corrupt source hash cannot be used as retrieved evidence',()=>{const copy=structuredClone(g);for(const n of copy.nodes.filter(x=>x.type==='lesson'))n.source.sha256='0'.repeat(64);assert.equal(selectKnowledge(copy,{query:'monologue'}).groups.lesson.length,0)});
const b=Buffer.from(JSON.stringify({format:'2.0-foundation',id:'fixture-p294',revision:1,sourceEvidence:{screenplay:{passages:[{id:'a',type:'action',sceneId:'scene-1',sceneNumber:1,text:'A fictional announcer waits at an empty window.'},{id:'b',type:'dialogue',sceneId:'scene-1',sceneNumber:1,text:'I have something to say.'}]}} ,production:{approvedAssets:['fixture-asset']}}));
const sha=createHash('sha256').update(b).digest('hex');
const req={projectId:'fixture-p294',revision:1,sha256:sha,sceneId:'scene-1',query:'monologue and subtext',stage:'Develop'};
const host={principal:'fixture-owner',authorizedProjects:new Set(['fixture-p294']),resolveSource:async()=>({principal:'fixture-owner',bytes:b}),verifiedReviews:new Set()};
test('existing #41 read-only graph binds selected scene and shares only ephemeral evidence IDs',async()=>{const before=Buffer.from(b),index=JSON.stringify(g);const r=await retrieveForStory(g,req,{readStoryGraph,host});assert.equal(r.privateContext.source.sha256,sha);assert.equal(r.privateContext.scene.sceneId,'scene-1');assert.ok(r.privateContext.scene.evidenceIds.includes('a'));assert.ok(nums(r.knowledge).includes(69));assert.deepEqual(b,before);assert.equal(JSON.stringify(g),index);assert.ok(!JSON.stringify(g).includes('fixture-p294'))});
test('cross account refused before private source resolve',async()=>{const h={...host,authorizedProjects:new Set(),resolveSource:()=>assert.fail('no unauthorized reads')};await assert.rejects(retrieveForStory(g,req,{readStoryGraph,host:h}),e=>e.code==='NOT_AUTHORIZED')});
test('stale story pin and absent scene refused',async()=>{await assert.rejects(retrieveForStory(g,{...req,sha256:'0'.repeat(64)},{readStoryGraph,host}),e=>e.code==='STALE_SOURCE');await assert.rejects(retrieveForStory(g,{...req,sceneId:'base-missing'},{readStoryGraph,host}),/SCENE_NOT_EVIDENCED/)});
test('request-supplied principal grant cannot override host',async()=>{await assert.rejects(retrieveForStory(g,{...req,principal:'fixture-owner',authorizedProjects:new Set(['fixture-p294'])},{readStoryGraph,host:{...host,authorizedProjects:new Set()}}),e=>e.code==='NOT_AUTHORIZED')});
test('graph makes no PPF edit or save tool callable',async()=>{await assert.rejects(retrieveForStory(g,req,{}),/HOST_REQUIRED/)});

test('Learn control text remains valid UTF-8 and shared source retains exact provenance',()=>{
 const decode=name=>new TextDecoder('utf8',{fatal:true}).decode(readFileSync(new URL(name,import.meta.url)));
 const ui=decode('./integrated-learn-overlay.mjs');
 assert.ok(ui.includes('Finding references'+String.fromCodePoint(8230)));
 const raw=decode('./knowledge-data.mjs').slice('export default '.length);
 assert.equal(createHash('sha256').update(raw.trimEnd()+'\r\n').digest('hex'),'193b551ad8dd7d1842d36ca09cdfc32297ba6acb9416c6244fc6cae6dd2a1016');
 assert.doesNotMatch(raw,/libfile_|owner-private|chatgpt.com\/library/i);
});

test('#340 adds one source-pinned optional resource with discipline and canonical concept links, preserving prior graph',()=>{
 const before=JSON.stringify(g);const h=withDecisionReference(g);
 assert.equal(h.nodes.length,g.nodes.length+1);assert.equal(h.edges.length,g.edges.length+21);
 assert.deepEqual(h.nodes.slice(0,g.nodes.length),g.nodes);assert.deepEqual(h.edges.slice(0,g.edges.length),g.edges);
 assert.equal(withDecisionReference(h),h);
 assert.equal(h.coverage.actual.lesson,g.coverage.actual.lesson);assert.equal(h.coverage.actual.skill,g.coverage.actual.skill);assert.equal(h.coverage.actual.concept,g.coverage.actual.concept);
 const ref=h.nodes.find(n=>n.id===DECISION_REFERENCE_ID);
 assert.equal(ref.source.sha256,createHash('sha256').update(readFileSync(new URL('../../skills/plotpickle-creative/references/behavioral-design-storytelling-reference.md',import.meta.url))).digest('hex'));
 assert.equal(ref.source.sha256,h.sources[ref.source.path].sha256);
 assert.match(h.sources[ref.source.path].url,/15187b16a40d029b64e9e7592577e8a7c2d7512d/);
 for(const id of ['concept:workspace','concept:audience','concept:research','skill:plotpickle-writer','skill:plotpickle-cinematographer','skill:plotpickle-creative-editor','skill:plotpickle-creative-reviewer','skill:plotpickle-studio-design','skill:plotpickle-elara'])assert.ok(h.edges.some(e=>e.from===id&&e.to===DECISION_REFERENCE_ID));
 assert.equal(JSON.stringify(g),before);
});
test('#340 actual Learn in Action tool discovers reference by UX, writing and learning phrases without mutating any story',async()=>{
 for(const [query,stage] of [['progressive disclosure','Design'],['loss aversion','Develop'],['curiosity gap','Develop'],['peak-end rule','Edit'],['active recall','Develop'],['interleaving learning methods','Develop'],['decoy effect','Share'],['tactical empathy','Develop'],['steelmanning competing beliefs','Develop'],['earned credibility','Share'],['shared identity','Develop'],['contrast principle','Share'],['ethical persuasion','Develop'],['optional-reference:behavioral-design-storytelling','Develop']]){
  const r=await learnAction({query,stage},()=>assert.fail('no source access'));
  const refs=r.groups['optional-reference'];assert.equal(refs.length,1,query);assert.equal(refs[0].id,DECISION_REFERENCE_ID);assert.equal(refs[0].trace,'candidate-retrieved-not-applied');
  assert.ok(r.concepts.length>0,query);assert.ok(r.groups.lesson.length>0,query);assert.deepEqual(r.trace.consulted,[]);assert.deepEqual(r.trace.applied,[]);assert.deepEqual(r.trace.reviewed,[]);
 }
 for(const query of ['character motivation','sound Foley ambience','zzqqqq unicorn-chess']){
  const r=await learnAction({query,stage:'Develop'},()=>assert.fail('no source access'));assert.equal(r.groups['optional-reference'].length,0);
 }
});

test('#350 fresh revision recall retrieves the same optional reference without scoring or applying it',async()=>{for(const query of ['fresh read','independent recall','generic recognition','pressured choice','spaced revisit']){const r=await learnAction({query,stage:'Develop'},()=>assert.fail('no story access'));assert.equal(r.groups['optional-reference'].length,1);assert.equal(r.groups['optional-reference'][0].source.sha256,'80274c4492cadab80a1151eeed693214631443bf01da046f40a6ce5fef6ecb77');assert.deepEqual(r.trace.consulted,[]);assert.deepEqual(r.trace.applied,[]);} });
