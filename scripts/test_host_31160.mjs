import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import test from 'node:test';
const root=resolve(process.argv[2]||process.env.PLOTPICKLE_QA_31160||'dist/trial');
const load=p=>import(pathToFileURL(resolve(root,p)));
const {default:engine}=await load('runtime/studio.mjs');
const {default:panel}=await load('runtime/native/native-panel.mjs');
const {augmentNativePanel}=await load('runtime/native/wardrobe-native-overlay.mjs');
const {augmentIntegratedLearnPanel}=await load('runtime/native/integrated-learn-overlay.mjs');
const {createProductionNativeWorker}=await load('runtime/native/production-native-worker.mjs');
const {INTEGRATED_LEARN_TOPICS,INDUSTRY_LABS,OVERNIGHT_BENCHMARK_68_LABS,PRODUCTION_CRAFT_LABS,CINEMATIC_LOOK_LABS,OVERNIGHT_BENCHMARK_REPORTS}=await load('runtime/integrated-learn-lessons.mjs');
const {default:catalog}=await load('runtime/educational-screenplay-inventory.mjs');
const dynamic=augmentIntegratedLearnPanel(augmentNativePanel(panel));
const {default:html}=await load("runtime/native/native-panel-preassembled.mjs");
assert.equal(html,dynamic,"Exact generated panel differs from original overlays");
const worker=createProductionNativeWorker(engine,html);
const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'}, {get(t,k){if(['D1','DB','BUCKET'].includes(k))throw Error('Unexpected storage access');return t[k]}});
async function rpc(method,params={}){
  const req=new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'fictional-q31155'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  const response=await (await worker.fetch(req,env)).json();
  assert.equal(response.error,undefined,JSON.stringify(response.error));assert.equal(response.result?.isError??false,false,method);
  return response.result;
}
const lesson=async(topic,lessonId)=>{
 const r=await rpc('tools/call',{name:'studio_get_lesson',arguments:{topic,lessonId}});
 const data=r.structuredContent??JSON.parse(r.content[0].text);
 assert.equal(data.projectWritten,false);return data.lesson;
};
test('3.1.60 native launch and old alias share the same read-only panel',async()=>{
 const {tools}=await rpc('tools/list');
 const home=tools.find(x=>x.name==='open_studio_home');
 assert.equal(home.title,'PlotPickle Studio');
 const uri=home._meta.ui.resourceUri;
 assert.ok(uri.includes('3.1.60'));
 assert.equal((await rpc('server/discover')).serverInfo.version,'3.1.60');
 for(const u of [uri,uri.replace('3.1.60','3.1.59'),uri.replace('3.1.60','3.1.58'),uri.replace('3.1.60','3.1.57'),uri.replace('3.1.60','3.1.56'),uri.replace('3.1.60','3.1.55'),uri.replace('3.1.60','3.1.54'),uri.replace('3.1.60','3.1.53'),uri.replace('3.1.60','3.1.52'),uri.replace('3.1.60','3.1.51'),uri.replace('3.1.60','3.1.50'),uri.replace('3.1.60','3.1.49'),uri.replace('3.1.60','3.1.48'),uri.replace('3.1.60','3.1.47'),uri.replace('3.1.60','3.1.46'),uri.replace('3.1.60','3.1.45'),uri.replace('3.1.60','3.1.44'),uri.replace('3.1.60','3.1.43'),uri.replace('3.1.60','3.1.42'),uri.replace('3.1.60','3.1.41'),uri.replace('3.1.60','3.1.40'),uri.replace('3.1.60','3.1.39'),uri.replace('3.1.60','3.1.38'),uri.replace('3.1.60','3.1.37'),uri.replace('3.1.60','3.1.36'),uri.replace('3.1.60','3.1.35'),uri.replace('3.1.60','3.1.34'),uri.replace('3.1.60','3.1.33'),uri.replace('3.1.60','3.1.32'),uri.replace('3.1.60','3.1.31'),uri.replace('3.1.60','3.1.30'),uri.replace('3.1.60','3.1.29'),uri.replace('3.1.60','3.1.28'),uri.replace('3.1.60','3.1.27'),uri.replace('3.1.60','3.1.25'),uri.replace('3.1.60','3.1.24'),uri.replace('3.1.60','3.1.23'),uri.replace('3.1.60','3.1.22'),uri.replace('3.1.60','3.1.21'),uri.replace('3.1.60','3.1.20'),uri.replace('3.1.60','3.1.19'),uri.replace('3.1.60','3.1.17'),uri.replace('3.1.60','3.1.16'),uri.replace('3.1.60','3.1.15'),uri.replace('3.1.60','3.1.14'),uri.replace('3.1.60','3.1.13'),uri.replace('3.1.60','3.1.12'),uri.replace('3.1.60','3.1.11'),uri.replace('3.1.60','3.1.10'),uri.replace('3.1.60','3.1.9')]){
  assert.equal((await rpc('resources/read',{uri:u})).contents[0].text,html);
 }
});
test('industry labs traverse actual hosted worker exactly once',async()=>{
 for(const [key,section] of Object.entries(INDUSTRY_LABS)){
   const [topic,id]=key.split('/');
   const l=await lesson(topic,id);
   const matches=l.sections.filter(s=>s.heading===section.heading);
   assert.deepEqual(matches,[section]);
 }
});
test('reviewed short-form and original visual/edit sections traverse actual worker',async()=>{
 const original=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons).find(x=>x.number===105);
 const l=await lesson('writing-craft-lab',original.id);
 const short=original.sections.find(s=>/Short-form Story and Motion-comic Practice/i.test(s.heading));
 assert.ok(short,'short-form original exercise present');assert.deepEqual(l.sections.filter(x=>x.heading===short.heading),[short]);
 for(const [key,section] of [...Object.entries(PRODUCTION_CRAFT_LABS),...Object.entries(CINEMATIC_LOOK_LABS)]){
   const [topic,id]=key.split('/');const row=await lesson(topic,id);
   assert.deepEqual(row.sections.filter(s=>s.heading===section.heading),[section],key);
 }
});
test('counts and benchmarks preserved without real source reads',async()=>{
 const r=await rpc('tools/call',{name:'studio_list_lessons',arguments:{}});
 const data=r.structuredContent??JSON.parse(r.content[0].text);
 assert.equal(data.lessonCount,116);assert.equal(data.topics.length,17);
 assert.equal(OVERNIGHT_BENCHMARK_REPORTS.reduce((n,r)=>n+r.scoredDrafts,0),100);
 assert.equal(catalog.count,340);assert.equal(new Set(catalog.files.map(x=>x.blob)).size,339);
});

test('overnight mechanisms in five canonical existing-topic lessons and two integrated lessons',async()=>{
  assert.equal(Object.keys(OVERNIGHT_BENCHMARK_68_LABS).length,5);
  for(const [key,section] of Object.entries(OVERNIGHT_BENCHMARK_68_LABS)){
    const [topic,id]=key.split('/');
    const l=await lesson(topic,id);
    assert.deepEqual(l.sections.filter(s=>s.heading===section.heading),[section],key);
  }
  for(const number of [107,110]){
    const l=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons).find(x=>x.number===number);
    assert.ok(l);
    const served=await lesson(l.topic,l.id);
    for(const section of l.sections)assert.ok(served.sections.some(s=>JSON.stringify(s)===JSON.stringify(section)),section.heading);
  }
});
test('new dated archive holds all sixteen exact selectable reports, combined with prior 84',()=>{
  assert.equal(OVERNIGHT_BENCHMARK_REPORTS.length,7);
  const last=OVERNIGHT_BENCHMARK_REPORTS.at(-1);
  assert.equal(last.scoredDrafts,16);
  assert.equal(last.studies.length,16);
  assert.equal(new Set(last.studies.map(s=>s.title.toLowerCase())).size,16);
  assert.ok(html.includes('100 scored drafts across 7 dated studies')||html.includes('data-benchmark-filter'));
  for(const s of last.studies)assert.ok(html.includes(s.id),s.id);
});
test('all three additions in actual existing hosted lessons and native review, no project reads',async()=>{
 const wanted=[[104,'writing-craft-lab','reader-expectation-lab','Optional Reader Lab: The Art of the Second Viewing'],[106,'writing-craft-lab','scene-hinge-lab','Optional PicklePsyche: Character Dynamics']];
 for(const [number,topic,id,heading] of wanted){
  const r=await lesson(topic,id);assert.equal(r.number,number);
  assert.equal(r.sections.filter(s=>s.heading===heading).length,1);
 }
 const visual=await lesson('visual-storytelling','early-visual-development');
 const s=visual.sections.find(s=>s.heading==='Optional Cinematic Look Lab: Select, adapt and preserve');
 assert.equal(s.points.length,33);
 assert.equal(s.paragraphs.filter(x=>x.startsWith('PickleLens composition practice — ')).length,5);
 assert.ok(html.includes('Composition guides'));
 assert.ok(html.includes('pp-composition-stage'));
 assert.ok(html.includes("svg.removeAttribute('hidden')"));
 assert.ok(html.includes('getBoundingClientRect().width'));
});

test('Long Monologue Lab in actual hosted Learn #69 and #107, review-first, read-only',async()=>{
 const {LONG_MONOLOGUE_CASES,LONG_MONOLOGUE_LABS}=await load('runtime/integrated-learn-lessons.mjs');
 assert.equal(LONG_MONOLOGUE_CASES.length,5); assert.ok(LONG_MONOLOGUE_CASES.every(c=>c.timing===null && c.reviewSources[0].label.startsWith('Review the original')));
 for(const [topic,id] of [['dialogue','dialogue-speech-silence-action'],['writing-craft-lab','dialogue-breath-test-lab']]){ const l=await lesson(topic,id);assert.equal(l.sections.filter(x=>x.heading===LONG_MONOLOGUE_LABS['dialogue/dialogue-speech-silence-action'].heading).length,1); }
 assert.ok(html.includes('data-monologue-breakdown')&&html.includes('Review the original'));
});

test('Learn in Action in native panel and tools, no storage for shared questions',async()=>{
 assert.ok(html.includes('Find references')&&html.includes('studio_learn_in_action'));
 const tools=(await rpc('tools/list')).tools.filter(t=>t.name==='studio_learn_in_action');
 assert.equal(tools.length,1);assert.equal(tools[0].annotations.readOnlyHint,true);
 for(const stage of ['Design','Develop','Make','Edit','Share']){
  const r=await rpc('tools/call',{name:tools[0].name,arguments:{query:'dialogue',stage}});
  const {trace,groups}=r.structuredContent;
  assert.ok(trace.candidateRetrieved>0&&groups.lesson.length>0);
  for(const k of ['consulted','applied','reviewed'])assert.deepEqual(trace[k],[]);
  assert.doesNotMatch(JSON.stringify(r),/libfile_|owner-private|chatgpt.com\/library/i);
 }
});
test('Learn in Action signed account and exact bounded evidence only',async()=>{
 const sourceDocument=JSON.stringify({id:'lighthouse',revision:2,title:'Brass',sourceEvidence:{screenplay:{passages:[{id:'p1',text:'A buoy rings.',blockNumber:2,miniBlockNumber:3}]}}});
 const ppfSha256=(await import('node:crypto')).createHash('sha256').update(sourceDocument).digest('hex');
 const state={project:{id:'lighthouse',title:'Brass',sourceRevision:2,ppfSha256},revision:4,sourceDocument,
 timeline:{fps:24,tracks:{video:[],dialogue:[],action:[],foley:[],ambience:[],music:[]}}};
 const scope={projectId:'lighthouse',sourceRevision:2,expectedRevision:4,block:2,miniBlock:3,confirmed:true,ppfSha256};
 const host=createProductionNativeWorker({async fetch(req){
  assert.equal((await req.json()).params.name,'studio_get_state');
  return Response.json({result:{structuredContent:req.headers.get('oai-authenticated-user-id')==='fixture-a'?state:{project:null}}});
 }},html);
 async function run(uid,patch={}){
  const params={name:'studio_learn_in_action',arguments:{stage:'Make',query:'sound',scope:{...scope,...patch}}};
  const req=new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params})});
  return (await (await host.fetch(req,env)).json()).result;
 }
 const found=await run('fixture-a');
 assert.equal(found.structuredContent?.context?.passageCount,1,found.content[0].text.slice(0,90));
 assert.doesNotMatch(JSON.stringify(found),/A buoy rings/);
 for(const who of ['','fixture-b'])assert.equal((await run(who)).isError,true);
 for(const patch of [{confirmed:false},{block:3},{miniBlock:1},{expectedRevision:3},{sourceRevision:1},{ppfSha256:'0'.repeat(64)},{owner:'fixture-b'}])
  assert.equal((await run('fixture-a',patch)).isError,true);
});

test('339 hosted navigation retains original control routes with revised visible placement',async()=>{
 const {controlGroups,workspaceQuality,libraryVersion}=await load('runtime/native/control-shell.mjs');
 const {studioDesignGroups}=await load('runtime/native/studio-design-overlay.mjs');
 assert.deepEqual(controlGroups.map(([g])=>g),['','Production','Continuity','Delivery']);
 assert.deepEqual(controlGroups[0][1].map(x=>x[0]),['Audit','Agents','Graph']);
 assert.deepEqual(workspaceQuality.map(x=>x[0]),['Shots','Camera','Grade','AudioMix']);assert.equal(libraryVersion[0],'Versions');
 assert.deepEqual(studioDesignGroups.map(([g])=>g),['Create','Design','Assets','Edit','Quality Control','Share']);
 assert.deepEqual(studioDesignGroups[0][1],['Story','Structure','Treatment','Screenplay']);
 assert.deepEqual(studioDesignGroups[2][1],['ScratchVoices','Motion','Foley','Music','Posters']);
 assert.deepEqual(studioDesignGroups[5][1],['Bible','Pitch','Export']);
 assert.deepEqual(controlGroups.find(([g])=>g==='Delivery')[1].map(x=>x[0]),['Rights','Provenance','Captions','Credits']);
 assert.match(html,/data-pp-nav-group="Control"[^>]*><span>Oversight<small/);
 assert.match(html,/ir\(e==="Quality Control"\?"Control":e==="Create"\?"Screenplay":e\)/);
 assert.match(html,/Workspace \/ Control/); assert.match(html,/aria-label="Oversight"/);
 assert.deepEqual(studioDesignGroups[3][1],['Editor','Voices','ControlGrade']);
 assert.deepEqual(studioDesignGroups[4][1],['ControlShots','ControlCamera']);
 assert.ok(html.includes('Workspace / Edit'));
 assert.match(html,/ScratchVoices:'<circle cx="12" cy="7" r="3"/);
 for(const x of ['Shared beat map','Production Bible','Scene-linked cards are exact source scenes, not authored beats. Saved Outline notes remain below.','Saved treatment entries. Their individual source links are not recorded; never inferred.','viewing this reference does not save, approve, export or publish anything','Live Read','View all 16 reading lenses','Read current revision evidence','Unsaved local draft restored','What this view will show','not yet available','data-control-graph-host','studio_learn_in_action'])assert.ok(html.includes(x),x);
});

test('3.1.60 bounded private casting and approved-only Edit playback capability',async()=>{
 const tools=(await rpc('tools/list')).tools;
 assert.equal(tools.filter(x=>/voicecaster|list_voices|get_voice|voice_preview|voice_assign|assign_voice|extend_audio|generate_audio|sound.*(?:voice|stock)|stock.*voice/.test(x.name)).length,0);
 for(const x of ['Prepare Sound request','Attach audition','Approve voice','Open Casting','pp-design-tile','pp-section-review','Existing design image attached and independently verified.','Resume story','Ready for review','Portrait unavailable','decodeAudioData','Open shot planning'])assert.ok(html.includes(x),x);
 for(const n of ['studio_list_separate_design_references','studio_read_separate_design_reference','studio_attach_separate_design_reference','studio_read_separate_voice_audition','studio_attach_separate_voice_audition','studio_approve_separate_voice_audition'])assert.equal(tools.filter(x=>x.name===n).length,1);
 assert.ok(html.includes('createSamplingMessage')&&html.includes('No proposal generated.'));
});


test('#342 actual hosted read-only query returns one optional decision reference, not a lesson',async()=>{
 for(const [query,stage] of [['progressive disclosure','Design'],['loss aversion','Develop'],['active recall','Develop'],['reciprocity and persuasion','Develop'],['tactical empathy','Develop'],['earned credibility','Share'],['steelmanning competing beliefs','Develop']]){
  const r=await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query,stage}});
  const data=r.structuredContent; const refs=data.groups['optional-reference'];
  assert.equal(refs.length,1,query);assert.equal(refs[0].id,'optional-reference:behavioral-design-storytelling');
  assert.equal(refs[0].trace,'candidate-retrieved-not-applied');
  assert.ok(data.groups.lesson.length>0);assert.deepEqual(data.trace.consulted,[]);assert.deepEqual(data.trace.applied,[]);
 }
 const unrelated=await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query:'sound Foley ambience',stage:'Make'}});
 assert.equal(unrelated.structuredContent.groups['optional-reference'].length,0);
});

test('#343 exact newest study context traverses packaged signed-in host without project reads',async()=>{
 const report=OVERNIGHT_BENCHMARK_REPORTS.at(-1);
 assert.equal(report.id,'overnight-benchmark-2026-12-31');
 const {default:g}=await load('runtime/native/knowledge-data.mjs');
 const {SCREENPLAY_SCOREBOARD:scores}=await load('runtime/native/screenplay-scoreboard-data.mjs');
 assert.equal(scores.length,100);assert.equal(g.coverage.actual.study,100);assert.equal(g.coverage.studyIndividual,68);assert.equal(g.coverage.studySynthesisOnly,32);assert.equal(g.coverage.conceptCoverage.study,97);
 for(const row of report.studies){
  const r=await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query:row.title,stage:'Develop'}});
  const data=r.structuredContent;assert.ok(data.groups.study.some(s=>s.title===row.title),row.title);
  assert.deepEqual(data.trace.consulted,[]);assert.deepEqual(data.trace.applied,[]);
  assert.ok(scores.some(s=>s.title===row.title&&s.rtLink===null&&s.grossLink===null&&s.streamLink===null),row.title);
 }
});

test('#348 actual hosted Learn retrieves original optional editorial context without writes',async()=>{
 const {PRODUCTION_CRAFT_LABS,EDITORIAL_DECISIONS}=await load('runtime/integrated-learn-lessons.mjs');
 assert.equal(EDITORIAL_DECISIONS.length,20);
 assert.match(PRODUCTION_CRAFT_LABS['visual-storytelling/hold-or-cut'].paragraphs.join(' '),/Long-film resolution/);
 for(const query of ['eye trace','zero dead air','graphic easing','karaoke captions','promotional loop','physical push versus zoom','impact accent']){
  const data=(await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query,stage:'Edit'}})).structuredContent;
  assert.equal(data.groups['optional-reference'][0].id,'optional-reference:editorial-attention',query);
  assert.equal(data.groups['optional-reference'][0].source.sha256,'c8799a63edc4791433ecb3a81a63705499f84bd9c1fb9d8299caf71ee6171971');
  assert.equal(data.groups['optional-reference'][0].trace,'candidate-retrieved-not-applied');
  assert.deepEqual(data.trace.applied,[]);assert.deepEqual(data.trace.consulted,[]);
 }
});

test('#251 actual hosted discovery exposes only approved source operations, no synthetic fixture tools; panel cap retained',async()=>{
 const {tools}=await rpc('tools/list');
 for(const n of ['studio_preview_separate_production_source','studio_accept_separate_production_source','studio_read_separate_production_state','studio_stage_separate_opening_chunk','studio_register_separate_opening_image','studio_lock_separate_opening_image','studio_plan_separate_opening_still','studio_read_separate_opening_chunk','open_separate_opening_still']){const hits=tools.filter(t=>t.name===n);assert.equal(hits.length,1);assert.deepEqual(hits[0]._meta.ui.visibility,n==='open_separate_opening_still'?['app','model']:['app']);}
 for(const n of ['stage','register','read','lock','plan']){const alias=tools.find(t=>t.name.startsWith('studio_agent_'+n+'_separate_opening'));assert.ok(alias);assert.deepEqual(alias._meta.ui.visibility,['model']);for(const k of ['expectedTimelineRevision','expectedEngineRevision','block','miniBlock','shot'])assert.ok(alias.inputSchema.required.includes(k));assert.ok(!Object.hasOwn(alias.inputSchema.properties,'previous'));}
 assert.ok(!tools.some(t=>t.name.startsWith('qa251_')||t.name.startsWith('qa_accept_separate')));
 const bytes=Buffer.byteLength(html);assert.ok(bytes<=3400000,bytes);console.log('Assembled native UTF-8 bytes',bytes);
 assert.ok(html.includes('ppProductionPair')&&html.includes('Production PPF and FDX'));
});

test("353 exact sidebar projection, local reference and preserved Share routes",()=>{for(const s of ['pp-select-needed','Screenplay terminology','one shared beat map','data-pp-term-route="Screenplay"','F("#ppControlBody").append(share','"Library","Learn","Elara","Plugins","Reports"'])assert.ok(html.includes(s),s);});

test('#350 actual hosted fresh recall retrieves exact same optional reference, no new score or reader invocation',async()=>{for(const query of ['fresh read','independent recall','generic recognition','spaced revisit','pressured choice']){const r=(await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query,stage:'Develop'}})).structuredContent;assert.equal(r.groups['optional-reference'].length,1);assert.equal(r.groups['optional-reference'][0].source.sha256,'80274c4492cadab80a1151eeed693214631443bf01da046f40a6ce5fef6ecb77');assert.deepEqual(r.trace.consulted,[]);assert.deepEqual(r.trace.applied,[]);}assert.ok(html.includes('Only claim recall with verified independent context'));});

test('#325 optional board read retains exact original scope and existing report route',async()=>{const {tools}=await rpc('tools/list'),t=tools.find(x=>x.name==='studio_read_separate_production_state');assert.equal(t.annotations.readOnlyHint,true);assert.deepEqual(t.inputSchema.required,['originalPin','expectedScreenplayRevision','expectedScreenplaySha256']);assert.deepEqual(t.inputSchema.properties.projection.enum,['creative-board','production-board']);assert.equal(t.inputSchema.additionalProperties,false);for(const x of ['ppSourceBoard','Accepted screenplay review','Unmapped treatment row','Apply to unsaved screenplay draft','Current screenplay report','Direct native sampling unavailable'])assert.ok(html.includes(x),x);});

test("#325 naming only keeps original group and leaf route",()=>{for(const x of ['e==="Create"?"Screenplay":e','r==="Screenplay"?"Script":r','data-pp-term-route="Screenplay">Script'])assert.ok(html.includes(x),x);});

test("#251 scoped optional 25-shot selector and batch import, preserved first opening contract",async()=>{const {tools}=await rpc("tools/list");for(const n of ["open_separate_opening_still","studio_stage_separate_opening_chunk","studio_register_separate_opening_image","studio_lock_separate_opening_image","studio_plan_separate_opening_still","studio_read_separate_opening_chunk"]){const t=tools.find(x=>x.name===n);assert.equal(t.inputSchema.properties.shot.maximum,25);assert.ok(!t.inputSchema.required.includes("shot"));assert.deepEqual(t._meta.ui.visibility,n==="open_separate_opening_still"?["app","model"]:["app"]);}for(const x of ["ppOpening-shot","ppOpening-frames","Place still","S25","Batch import (up to 20)","Import Selection"])assert.ok(html.includes(x),x);});

test("#251 exact editorial duration range is consistently advertised",async()=>{const {tools}=await rpc("tools/list");const plan=tools.find(x=>x.name==="studio_plan_separate_opening_still");assert.deepEqual(plan.inputSchema.properties.durationFrames.enum,Array.from({length:18},(_,i)=>(i+3)*24));});

test("#251 capacity route discovery is exact and source-guarded",async()=>{const {tools}=await rpc("tools/list");for(const n of ["studio_preview_separate_capacity","studio_plan_separate_film_segments","studio_commit_separate_segment","studio_prepare_separate_film_join","studio_commit_separate_history"]){const found=tools.filter(x=>x.name===n);assert.equal(found.length,1,n);assert.deepEqual(found[0]._meta.ui.visibility,["app","model"],n);const writes=n.includes("commit");assert.equal(found[0].annotations.readOnlyHint,!writes,n);assert.equal(found[0].inputSchema.additionalProperties,false,n);if(writes)assert.ok(found[0].inputSchema.required.includes("confirmed"),n);}assert.ok(html.includes("Next unfinished shot"));});

test("#251 exact local motion registration, preview and restore routes",async()=>{const {tools}=await rpc("tools/list");for(const n of ["studio_stage_separate_motion_chunk","studio_register_separate_motion","studio_read_separate_motion_chunk","studio_approve_separate_motion","studio_place_separate_motion","studio_restore_separate_motion_still"]){const t=tools.find(x=>x.name===n);assert.ok(t);assert.equal(t.inputSchema.additionalProperties,false);assert.ok(t.inputSchema.required.includes("acceptedPin"));}assert.ok(html.includes("Local motion MP4")&&html.includes("Restore original still"));});

test("#251 exact source audio metadata and existing guarded routes",async()=>{const {tools}=await rpc("tools/list"),scope=tools.find(t=>t.name==="studio_read_separate_audio_scope");assert.ok(scope?.annotations.readOnlyHint);assert.equal(scope.inputSchema.additionalProperties,false);assert.ok(scope._meta.ui.visibility.includes("model"));for(const n of ["studio_stage_separate_audio_chunk","studio_commit_separate_audio","studio_read_separate_audio_chunk","studio_lock_separate_audio","studio_place_separate_audio"]){const t=tools.find(x=>x.name===n);assert.ok(t&&t.inputSchema.additionalProperties===false,n);assert.ok(t.inputSchema.required.includes("acceptedPin"),n);}assert.ok(html.includes("Source sound")&&html.includes("PCM WAV + FFmpeg decode receipt")&&html.includes("Place locked audio"));});
test('Original cinematic decision aliases and immutable source pointer are read-only on exact packaged host',async()=>{
 const queries=['withheld vantage','practical light reveals information','prop legibility','explanatory lettering','colored reel identification','unreadable denomination','deliberately direct dialogue',"receiver's consequential choice",'recorded-evidence continuity','listener hold versus speaker cut','motion intent versus result','isolated editorial passes','original look transfer','public announcement heard differently'];
 const refUrl=null; // This exact local source commit is not yet published.

 for(const query of queries){
  const {structuredContent:r}=await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query,stage:'Edit'}});
  const ref=r.groups['optional-reference'][0];
  assert.equal(ref?.id,'optional-reference:action-lines-to-cinematic-decisions',query);
  assert.equal(ref.source.url,refUrl);assert.equal(ref.source.sourceCommit,'43edd1154d21ab6ba933f2c0d17f72c9b9c000d0');
  assert.equal(ref.source.sha256,'4fede2d32c30cb1f309ae8365964831cf8c7210fa6e8d8192487effb0af4c84c');
  assert.equal(ref.trace,'candidate-retrieved-not-applied');
  for(const key of ['consulted','applied','reviewed']) assert.deepEqual(r.trace[key],[]);
 }
 for(const query of ['character motivation','sound Foley ambience','unrelated refrigerator part','reel motor']){
  const {structuredContent:r}=await rpc('tools/call',{name:'studio_learn_in_action',arguments:{query,stage:'Edit'}});
  assert.ok(!r.groups['optional-reference'].some(x=>x.id==='optional-reference:action-lines-to-cinematic-decisions'));
 }
});

test('locked placed still alternate routes are model-only, exact and guarded',async()=>{
 const {tools}=await rpc('tools/list');
 const routes=['studio_stage_separate_still_revision_chunk','studio_read_separate_still_revision_candidate','studio_commit_separate_still_revision','studio_read_separate_still_revision_history','studio_restore_separate_still_revision'];
 for(const name of routes){const actual=tools.filter(t=>t.name===name);assert.equal(actual.length,1,name);const t=actual[0];assert.deepEqual(t._meta.ui.visibility,['model']);assert.equal(t.inputSchema.additionalProperties,false);const required=t.inputSchema.required;for(const key of ['originalPin','acceptedPin','expectedScreenplayRevision','expectedScreenplaySha256','expectedEngineRevision','expectedTimelineRevision','block','miniBlock','shot','previous'])assert.ok(required.includes(key),name+' '+key);const read=name.startsWith('studio_read_');assert.equal(t.annotations.readOnlyHint,read);assert.equal(required.includes('confirmed'),!read);assert.equal(t.annotations.destructiveHint,false);assert.equal(t.annotations.openWorldHint,false);}
});
