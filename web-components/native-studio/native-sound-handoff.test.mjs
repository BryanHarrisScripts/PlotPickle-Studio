import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {buildSoundVoiceDraft,checkSoundVoiceDraft,stageSoundVoiceDraft,buildSeparateCastingDraft,readLegacyVoiceCast,buildLegacyVoiceDraft} from './native-sound-handoff.mjs';
import panel from './native-panel.mjs';import {augmentNativePanel} from './wardrobe-native-overlay.mjs';import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
const pass={id:'p1',blockNumber:1,miniBlockNumber:1,type:'dialogue',text:'Did you hear the bell?'},other={id:'p2',blockNumber:2,miniBlockNumber:1,type:'dialogue',text:'Not selected.'};
const sourceDocument=JSON.stringify({id:'fixture',revision:1,sourceEvidence:{screenplay:{passages:[pass,other]}}}),ppfSha256=createHash('sha256').update(sourceDocument).digest('hex');
const pin={title:'Fictional Bell',projectId:'fixture',sourceRevision:1,studioRevision:2,ppfSha256};const d={pin,pages:[],unpagedPassages:[{id:pass.id,text:pass.text,type:pass.type,block:1,mini:1},{id:other.id,text:other.text,type:other.type,block:2,mini:1}]};const scope={block:1,miniBlock:1};const state={revision:2,project:{id:'fixture',sourceRevision:1,ppfSha256},sourceDocument,writeStatus:{status:'interrupted-write'}};
const draft=()=>buildSoundVoiceDraft(d,scope,'Voices');
test('scratch and final, exact scope and native ChatGPT-only draft, never generation',()=>{for(const view of ['ScratchVoices','Voices'])for(const mode of ['narration','dialogue']){const x=buildSoundVoiceDraft(d,scope,view,mode);assert.ok(x);assert.equal(x.records.length,1);assert.match(x.text,/Did you hear the bell\?/);assert.doesNotMatch(x.text,/Not selected/);assert.match(x.text,/native ChatGPT Sound on the existing plan ONLY/);assert.match(x.text,/Do not generate or save/);assert.match(x.text,/changed\/uncertain word stays unapproved/);assert.match(x.text,/no Caden, Caden II, Pocket TTS/);assert.match(x.text,/do not invent or paraphrase/);assert.equal(x.mode,mode)}});
test('no blank, unscoped, oversized, duplicate or incorrect-source draft',()=>{for(const s of [{block:1,miniBlock:null},{block:25,miniBlock:1},{block:3,miniBlock:1}])assert.equal(buildSoundVoiceDraft(d,s,'Voices'),null);assert.equal(buildSoundVoiceDraft(d,scope,'Music'),null);assert.equal(buildSoundVoiceDraft({...d,unpagedPassages:[d.unpagedPassages[0],d.unpagedPassages[0]]},scope,'Voices'),null);assert.equal(buildSoundVoiceDraft({...d,unpagedPassages:[{...d.unpagedPassages[0],text:'x'.repeat(12001)}]},scope,'Voices'),null);assert.equal(buildSoundVoiceDraft({...d,pin:{...pin,ppfSha256:'bad'}},scope,'Voices'),null)});
test('one guarded read-only stage, refuses stale state, changed bytes or changed scope',async()=>{let read=0,staged=0;const host={callServerTool:async x=>{read++;assert.deepEqual(x,{name:'studio_get_state',arguments:{}});return {structuredContent:state}}};const send=async(h,m,confirmed)=>{staged++;assert.equal(h,host);assert.equal(confirmed,true);assert.equal(m._meta['openai/message'].send,false);assert.equal(m.content[0].text,draft().text);return 'draft-staged'};assert.equal(await stageSoundVoiceDraft(host,draft(),{stage:send}),'confirmation-required');assert.equal(read,0);assert.equal(await stageSoundVoiceDraft(host,draft(),{confirmed:true,stage:send}),'draft-staged');assert.equal(read,1);assert.equal(staged,1);const stale={callServerTool:async()=>({structuredContent:{...state,revision:3}})};assert.equal(await stageSoundVoiceDraft(stale,draft(),{confirmed:true,stage:send}),'stale');const wrong={callServerTool:async()=>({structuredContent:{...state,sourceDocument:'{}'}})};assert.equal(await checkSoundVoiceDraft(wrong,draft()),'stale');const wrongScope={...draft(),scope:{block:2,miniBlock:1}};assert.equal(await checkSoundVoiceDraft(host,wrongScope),'stale');assert.equal(await checkSoundVoiceDraft(undefined,draft()),'unavailable');let current=true;assert.equal(await checkSoundVoiceDraft({callServerTool:async()=>{current=false;return {structuredContent:state}}},draft(),{stillCurrent:()=>current}),'stale');assert.equal(staged,1)});
test('actual integrated native UI includes both voice routes, retains original audio import and never sends',()=>{const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));assert.match(html,/ChatGPT Sound — /);assert.match(html,/data-pp-voice-mode/);assert.match(html,/data-pp-voice-stage/);assert.match(html,/\[\x27ScratchVoices\x27,\x27Voices\x27\]/);assert.match(html,/Existing narration/);assert.match(html,/Existing dialogue/);assert.match(html,/Choose an existing MP3 or PCM WAV from Sound or your existing accessible recordings/);assert.doesNotMatch(html,/Caden II.*table read.{0,100}No registered Caden II/);assert.match(html,/data-pp-voice-confirm/);const scripts=[...html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g)].map(x=>x[1]);for(const script of scripts)new Function(script);});

test('#323 stock casting fallback uses exact verified scope in Scratch and Final without generation or simulated provider',async()=>{
 for(const view of ['ScratchVoices','Voices']){
  const x=buildSoundVoiceDraft(d,scope,view,'casting');assert.ok(x);
  assert.match(x.text,/list_voices\(source=voicecaster\)/);assert.match(x.text,/include_preview=true/);assert.match(x.text,/no independently verified assignment persistence route/);assert.match(x.text,/Do not generate/);assert.doesNotMatch(x.text,/Not selected/);
  let reads=0;const host={callServerTool:async req=>{assert.equal(req.name,'studio_get_state');reads++;return {structuredContent:state}}};
  assert.equal(await stageSoundVoiceDraft(host,x,{confirmed:true,stage:async(h,msg)=>{assert.equal(h,host);assert.equal(msg._meta['openai/message'].send,false);return 'draft-staged';}}),'draft-staged');assert.equal(reads,1);
 }
 assert.equal(buildSoundVoiceDraft(d,{block:3,miniBlock:1},'Voices','casting'),null);
});
test('#323 separate roles are selected by exact saved IDs; no cross-story or inferred provider identity',()=>{
 const profiles=[{id:'role-a',name:'Fictional Alma',voice:'Measured and warm'},{id:'role-b',name:'Fictional Bo',voice:'Quick, dry delivery'}];
 const separate={story:{projectId:'fixture-a',title:'Fictional Test',ppfSha256:'a'.repeat(64),sourceRevision:1},creative:{revision:3,sections:{Characters:{revision:2,contentSha256:'b'.repeat(64),content:{profiles}}}}};
 const a=buildSeparateCastingDraft(separate,'role-a','ScratchVoices'),b=buildSeparateCastingDraft(separate,'role-b','Voices'),final=buildSeparateCastingDraft(separate,'role-a','Voices');
 assert.deepEqual(a.role,final.role);assert.deepEqual(a.pin,final.pin);assert.notDeepEqual(a.role,b.role);assert.doesNotMatch(a.text,/Fictional Bo/);assert.doesNotMatch(b.text,/Fictional Alma/);
 assert.match(a.text,/never use the legacy active story/);assert.match(a.text,/no verified assignment store/);assert.match(a.text,/No generation/);
 assert.equal(buildSeparateCastingDraft(separate,'missing','Voices'),null);
 const other=structuredClone(separate);other.story.projectId='other';assert.notDeepEqual(buildSeparateCastingDraft(other,'role-a','Voices').pin,a.pin);
 const stale=structuredClone(separate);stale.creative.sections.Characters.content.profiles.push(profiles[0]);assert.equal(buildSeparateCastingDraft(stale,'role-a','Voices'),null);
});
test('#323 production native resource renders fallback text and both controls, without provider API route',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 assert.match(html,/Native stock catalogue search, official preview playback and exact-ID assignment storage are not exposed/);
 assert.match(html,/Stock casting/);assert.match(html,/Choose saved character/);assert.match(html,/Copy request to @Sound/);assert.match(html,/buildSeparateCastingDraft/);
 assert.doesNotMatch(html,/name:\s*['"](?:list_voices|get_voice|extend_audio)['"]/);
});

test('#330 original voice brief uses all nine exact saved section contexts and distinguishes other cast, missing inputs and original dialogue',()=>{
 const keys=['Story','Structure','Bible','Treatment','Screenplay','Lookbook','Characters','Wardrobe','World'];
 const r=(content,status='draft')=>({revision:1,contentSha256:'b'.repeat(64),content,status});
 const roles=[{id:'alma',name:'Alma',voice:'Warm, measured.'},{id:'bo',name:'Bo',voice:'Clipped and sharp.'}];
 const sections=Object.fromEntries(keys.map(k=>[k,r({text:k+' exact notes',evidenceIds:['p3']})]));sections.Characters=r({profiles:roles,evidenceIds:['p3']});sections.Wardrobe=r({looks:[{characterId:'alma',description:'Blue coat'},{characterId:'bo',description:'Other coat'}],evidenceIds:['p3']});sections.World=r(null,'incomplete');
 const ps=[{id:'p1',type:'character',text:'ALMA'},{id:'p2',type:'dialogue',text:'I heard it.'},{id:'p3',type:'action',text:'Clock stops.'},{id:'p4',type:'character',text:'BO'},{id:'p5',type:'dialogue',text:'What now?'}];const sourceText=JSON.stringify({id:'fixture-a',revision:1,sourceEvidence:{screenplay:{passages:ps}}});
 const d={story:{projectId:'fixture-a',title:'Fictional',ppfSha256:createHash('sha256').update(sourceText).digest('hex'),sourceRevision:1},creative:{revision:3,sections},sourceText,workspace:{pages:[],unpagedPassages:ps}};
 const a=buildSeparateCastingDraft(d,'alma','ScratchVoices',{mode:'original',direction:'Quiet',brief:'Measured diction',line:'I heard it.'}),b=buildSeparateCastingDraft(d,'bo','Voices',{mode:'original',direction:'Sharp'});
 assert.deepEqual(a.context.map(x=>x.section),keys);assert.equal(a.context.at(-1).missing,true);assert.match(a.text,/I heard it/);assert.doesNotMatch(a.text,/What now\?/);assert.doesNotMatch(a.text,/Other coat/);assert.match(b.text,/What now\?/);assert.doesNotMatch(b.text,/Blue coat/);assert.match(a.text,/BEFORE generation/);assert.match(a.text,/private JSON receipt/);
 assert.equal(buildSeparateCastingDraft(d,'wrong','Voices',{mode:'original'}),null);
});
test('#330 legacy original casting reads exact PPF and actual speaker cue, never fabricates assignment',async()=>{
 const ps=[{id:'c1',type:'character',text:'ALMA'},{id:'d1',type:'dialogue',text:'I heard it.'},{id:'c2',type:'character',text:'BO'},{id:'d2',type:'dialogue',text:'What now?'}];
 const sourceDocument=JSON.stringify({id:'fixture',title:'Fictional',revision:1,sourceEvidence:{screenplay:{passages:ps}}}),ppfSha256=createHash('sha256').update(sourceDocument).digest('hex'),snapshot={pin:{projectId:'fixture',ppfSha256,sourceRevision:1,studioRevision:2}};
 const host={callServerTool:async()=>({structuredContent:{revision:2,project:{id:'fixture',ppfSha256,sourceRevision:1},sourceDocument}})},cast=await readLegacyVoiceCast(host,snapshot);
 assert.deepEqual(cast.roles.map(r=>r.name),['ALMA','BO']);const a=buildLegacyVoiceDraft(cast,'c1','ScratchVoices','Natural');assert.match(a.text,/I heard it/);assert.doesNotMatch(a.text,/What now/);assert.equal(await checkSoundVoiceDraft(host,a),'verified');assert.equal(buildLegacyVoiceDraft(cast,'missing','Voices'),null);
});
