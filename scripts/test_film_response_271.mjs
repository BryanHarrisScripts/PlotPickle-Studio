import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {FILM_RESPONSE_RECIPES as responses,CINEMATIC_LOOK_RECIPES as looks,CINEMATIC_LOOK_LABS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {prepareFilmResponseDraft,filmResponsePreview,filmResponsePicker,prepareLookRecipeDraft} from '../web-components/native-studio/studio-design-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
const canon=JSON.parse(readFileSync(new URL('../skills/plotpickle-creative/data/cinematic-look-recipes.v1.json',import.meta.url)));
const lesson=JSON.parse(readFileSync(new URL('../skills/plotpickle-creative/data/learn/visual-storytelling.json',import.meta.url))).lessons.find(x=>x.number===17);
const sha=s=>createHash('sha256').update(s).digest('hex');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=()=>({palette:'Existing author palette',lighting:'Existing light',camera:'Existing angle',notes:'Original note',references:[{id:'fixture-ref',sha256:'a'.repeat(64)}]});
test('canonical 10 responses are independent; existing 13 recipe identities and all fields preserved in Learn #17',()=>{
 assert.deepEqual(responses,canon.filmResponses);assert.equal(responses.length,10);assert.equal(new Set(responses.map(r=>r.id)).size,10);assert.deepEqual(looks,canon.recipes);assert.equal(looks.length,13);
 const section=CINEMATIC_LOOK_LABS['visual-storytelling/'+lesson.id];assert.deepEqual(section,lesson.sections.at(-1));assert.equal(section.points.slice(0,23).length,23);assert.equal(section.points.length,33);
 for(const [i,r] of responses.entries())for(const val of Object.values(r))assert.ok(section.points[13+i].includes(val),r.id);
});
test('response preview escapes all content and every item is selectable; persisted label shown without applying any field',()=>{
 const html=filmResponsePicker(responses,esc,clean());assert.match(html,/Optional film response and finish/);assert.match(html,/data-pp-response="apply" disabled/);
 for(const r of responses){assert.ok(html.includes('value="'+r.id+'"'));const p=filmResponsePreview(r,esc);for(const val of Object.values(r))assert.ok(p.includes(esc(val)),r.id)}
 assert.ok(!filmResponsePreview({...responses[0],title:'<script>bad</script>'},esc).includes('<script>'));
 const v=prepareFilmResponseDraft(clean(),responses[0].id).values;
 assert.match(filmResponsePicker(responses,esc,v),new RegExp('value="'+responses[0].id+'" selected'));
});
test('each response adds only one editable note; existing recipe, fields and original reference hashes unchanged',()=>{
 const initial=prepareLookRecipeDraft(clean(),looks[0].id).values;
 const snapshot=structuredClone(initial);
 for(const r of responses){const out=prepareFilmResponseDraft(initial,r.id);assert.equal(out.changed,true);assert.ok(out.values.notes.startsWith(initial.notes+'\n\n'));assert.ok(out.values.notes.includes('[PP-LOOK:'+looks[0].id+']'));assert.equal(out.values.notes.split('[PP-RESPONSE:').length-1,1);
  for(const k of ['palette','lighting','camera','references'])assert.deepEqual(out.values[k],initial[k],k);
  assert.deepEqual(initial,snapshot);const second=prepareFilmResponseDraft(out.values,r.id);assert.equal(second.changed,false);assert.deepEqual(second.values,out.values)}
});
test('unknown, competing, repeated, malformed or oversized response fails closed, fields preserved',()=>{
 const v=prepareFilmResponseDraft(clean(),responses[0].id).values;
 assert.throws(()=>prepareFilmResponseDraft(v,responses[1].id),/Another or ambiguous/);
 assert.throws(()=>prepareFilmResponseDraft({...v,notes:v.notes+'\n[PP-RESPONSE:x]'},responses[0].id),/Another or ambiguous/);
 assert.throws(()=>prepareFilmResponseDraft({...v,notes:'[PP-RESPONSE:oops'},responses[0].id),/Another or ambiguous/);
 assert.throws(()=>prepareFilmResponseDraft({...clean(),notes:'a'.repeat(3000)},responses[0].id),/limit/);
 assert.throws(()=>prepareFilmResponseDraft(clean(),'unknown'),/known/);
 assert.throws(()=>prepareFilmResponseDraft({...clean(),references:null},responses[0].id),/Exact Lookbook/);
});
test('exact panel compiles; response remains local, source guarded, and ordinary Save consent still mandatory',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 assert.match(html,/__ppResponseRows/);assert.match(html,/Optional film response and finish/);assert.match(html,/Unsaved film response draft/);assert.match(html,/!responseUse\.isConnected\|\|key\(current\(\)\)!==key\(d\)\|\|api\.view\(\)!=='Lookbook'\|\|!record\|\|!validRead/);assert.match(html,/if\(!button\.isConnected\|\|!\$\('\[data-design-confirm\]'\)\?\.checked/);
 for(const r of responses)assert.ok(html.includes(r.id));
});
const root=new URL('../dist/trial/runtime/',import.meta.url);
const {default:engine}=await import(new URL('studio.mjs',root));
const {default:hostPanel}=await import(new URL('native/native-panel.mjs',root));
const {augmentNativePanel:wardrobe}=await import(new URL('native/wardrobe-native-overlay.mjs',root));
const {augmentIntegratedLearnPanel:augment}=await import(new URL('native/integrated-learn-overlay.mjs',root));
const {createProductionNativeWorker}=await import(new URL('native/production-native-worker.mjs',root));
const worker=createProductionNativeWorker(engine,augment(wardrobe(hostPanel)));
function memoryBucket(){
 let n=1;const rows=new Map(),writes=[];return {writes,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){const old=rows.get(k),g=opt.onlyIf;if((g?.etagDoesNotMatch==='*'&&old)||(g?.etagMatches&&old?.etag!==g.etagMatches))return null;const etag='etag-'+n++;rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k)}}}
}
function rpc(env,uid='response-fixture'){return async (name,args={})=>(await (await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env)).json()).result}
test('host Learn #17 returns exact canonical section and preserves catalogue, topics and lesson counts without writes',async()=>{
 const run=rpc(new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'},{get(t,k){if(['D1','DB','BUCKET'].includes(k))throw Error('Unexpected storage');return t[k]}}));
 const result=await run('studio_get_lesson',{topic:'visual-storytelling',lessonId:lesson.id});assert.ok(!result.isError);assert.equal(result.structuredContent.projectWritten,false);assert.deepEqual(result.structuredContent.lesson.sections.at(-1),lesson.sections.at(-1));
 const catalogue=(await run('studio_list_lessons')).structuredContent;assert.equal(catalogue.lessonCount,116);assert.equal(catalogue.topics.length,17);
 assert.equal((await run('studio_find_screenplay_references',{query:'Toy Story 5 (2026)'})).structuredContent.repository.indexedFiles,340);
});
test('fictional actual host roundtrip: preview no writes, explicit exact Save only, stale and other account rejection',async()=>{
 const {BUCKET,writes}=memoryBucket(),run=rpc({BUCKET}),other=rpc({BUCKET},'response-other');
 const ok=async(n,a)=>{const r=await run(n,a);assert.ok(!r.isError,JSON.stringify(r));return r.structuredContent};
 const fail=async(run,n,a)=>assert.equal((await run(n,a)).isError,true);
 const source=JSON.stringify({id:'fictional-response',title:'Fictional response study',revision:0,foundations:{logline:'Fictional source only'},assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'action',text:'A desk lamp glows.',blockNumber:1,miniBlockNumber:2}]}}});
 const pin=n=>({projectId:'fictional-response',sourceRevision:0,ppfSha256:sha(source),expectedRevision:n});
 await ok('studio_save_source_only_project',{...pin(0),sourceText:source,confirmed:true});
 const initial=await ok('studio_native_read_story_design',{...pin(1),includeReferences:true});
 const original=await ok('studio_get_state',{});const n=writes.length;
 const recipe=prepareLookRecipeDraft(initial.lookbook,looks[0].id).values,proposal=prepareFilmResponseDraft(recipe,responses[0].id).values;
 assert.equal(writes.length,n);assert.equal((await ok('studio_native_read_story_design',pin(1))).stored,false);
 await fail(run,'studio_native_save_story_design',{...pin(1),section:'lookbook',values:proposal,confirmed:false});assert.ok(writes.slice(n).every(k=>k.endsWith('/write-lock.json')),'only existing guard lock may be touched');assert.equal((await ok('studio_native_read_story_design',pin(1))).stored,false);
 const saved=await ok('studio_native_save_story_design',{...pin(1),section:'lookbook',values:proposal,confirmed:true});assert.equal(saved.receipt.readbackVerified,true);
 const reopened=await ok('studio_native_read_story_design',{...pin(2),includeReferences:true});assert.deepEqual(reopened.lookbook,proposal);assert.deepEqual(reopened.story,initial.story);assert.equal(reopened.nativePpfModified,false);
 const final=await ok('studio_get_state',{});assert.equal(final.sourceDocument,source);assert.deepEqual(final.timeline,original.timeline);assert.deepEqual(final.shots,original.shots);assert.deepEqual(final.reviews,original.reviews);
 await fail(run,'studio_native_read_story_design',pin(1));await fail(other,'studio_native_read_story_design',pin(2));
});
