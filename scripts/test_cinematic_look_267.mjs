import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {CINEMATIC_LOOK_RECIPES,CINEMATIC_LOOK_LABS,PRODUCTION_CRAFT_LABS,OVERNIGHT_BENCHMARK_REPORTS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {prepareLookRecipeDraft,lookRecipePreview,lookRecipePicker} from '../web-components/native-studio/studio-design-overlay.mjs';
import {withProductionCraftSection,augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
import {bookLinks} from '../web-components/native-studio/storymap.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(read('skills/plotpickle-creative/data/cinematic-look-recipes.v1.json'));
const visual=JSON.parse(read('skills/plotpickle-creative/data/learn/visual-storytelling.json'));
const lesson=visual.lessons.find(x=>x.number===17);
const id='visual-storytelling/'+lesson.id;
const rows=CINEMATIC_LOOK_RECIPES,section=CINEMATIC_LOOK_LABS[id];
const clean=()=>({palette:'',lighting:'',camera:'',notes:'',references:[]});
const sha=x=>createHash('sha256').update(x).digest('hex');
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

test('One canonical original 13-recipe catalogue and Learn projection, all fields accessible, lesson counts retained',()=>{
 assert.deepEqual(rows,data.recipes);assert.equal(rows.length,13);assert.equal(new Set(rows.map(x=>x.id)).size,13);
 const fields=['intent','palette','lighting','optics','environment','performance','continuity','motion','handoff','exercise','pitfall'];
 for(const f of fields){assert.equal(new Set(rows.map(x=>x[f])).size,13,f);for(const x of rows)assert.ok(x[f].trim());}
 assert.equal(section.heading,'Optional Cinematic Look Lab: Select, adapt and preserve');
 assert.deepEqual(section,lesson.sections.at(-1));assert.equal(section.points.slice(0,13).length,13);assert.equal(section.points.slice(0,23).length,23);assert.equal(section.points.length,33);
 for(const r of rows){const line=section.points.find(x=>x.includes('['+r.id+']'));assert.ok(line,r.id);for(const f of fields)assert.ok(line.includes(r[f]),r.id+' '+f);}
 const previous={...lesson,sections:lesson.sections.slice(0,-1)};
 assert.deepEqual(withProductionCraftSection(previous),lesson);
 assert.deepEqual(withProductionCraftSection(lesson),lesson);
 const cache={...previous};delete cache.topic;
 const expected={...lesson};delete expected.topic;
 assert.deepEqual(withProductionCraftSection(cache,{...PRODUCTION_CRAFT_LABS,...CINEMATIC_LOOK_LABS},'visual-storytelling'),expected);
 assert.equal(Object.keys(PRODUCTION_CRAFT_LABS).length,3);assert.equal(OVERNIGHT_BENCHMARK_REPORTS.slice(0,6).reduce((a,b)=>a+b.scoredDrafts,0),84);
 const idx=JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json'));
 assert.equal(idx.lessonCount,116);assert.equal(idx.topicCount,17);assert.equal(idx.sourceCount,162);assert.equal(bookLinks.length,24);
 assert.ok(bookLinks.slice(12,18).some(x=>x.lesson===lesson.id));
});
test('All 13 selectors preview actual complete recipe and draft fills only empty fields',()=>{
 const picker=lookRecipePicker(rows,esc);assert.match(picker,/Optional cinematic look recipes/);assert.match(picker,/Use as editable draft/);assert.match(picker,/data-pp-look="apply" disabled/);assert.match(picker,/for="ppLookRecipe"/);
 for(const row of rows){
  assert.ok(picker.includes('value="'+row.id+'"'));
  const rendered=lookRecipePreview(row,esc);for(const field of Object.keys(row))assert.ok(rendered.includes(esc(row[field])),row.id+' '+field);
  const val=clean(),out=prepareLookRecipeDraft(val,row.id);
  assert.equal(out.values.palette,row.palette);assert.equal(out.values.lighting,row.lighting);assert.equal(out.values.camera,row.optics);
  assert.match(out.values.notes,new RegExp('\\[PP-LOOK:'+row.id+'\\]'));assert.ok(out.values.notes.includes(row.motion));assert.ok(out.values.notes.includes(row.continuity));assert.ok(out.values.notes.includes(row.handoff));
  assert.equal(out.changed,true);assert.deepEqual(val,clean(),'input unchanged');assert.equal(out.values.notes.length<=3000,true);
  const second=prepareLookRecipeDraft(out.values,row.id);assert.equal(second.changed,false);assert.deepEqual(second.values,out.values);
 }
});
test('Existing visual author choices, notes and references survive; unknown, competing or over-limit selection fails closed',()=>{
 const r=rows[0],before={palette:'Exact author palette',lighting:'',camera:'Keep approved axis',notes:'Original notes',references:[{id:'reference:fixture',sha256:'a'.repeat(64)}]};
 const frozen=structuredClone(before);const v=prepareLookRecipeDraft(before,r.id);
 assert.equal(v.values.palette,before.palette);assert.equal(v.values.camera,before.camera);assert.equal(v.values.lighting,r.lighting);
 assert.ok(v.values.notes.startsWith(before.notes+'\n\n'));assert.deepEqual(v.values.references,before.references);assert.deepEqual(before,frozen);
 assert.deepEqual(v.preserved,['palette','camera','notes','references']);
 assert.throws(()=>prepareLookRecipeDraft(v.values,rows[1].id),/Another recipe/);
 assert.throws(()=>prepareLookRecipeDraft({...v.values,notes:v.values.notes+'\n[PP-LOOK:'+r.id+']'},r.id),/Another recipe/);
 assert.throws(()=>prepareLookRecipeDraft(before,'missing'),/known/);
 assert.throws(()=>prepareLookRecipeDraft({...before,notes:'a'.repeat(3000)},r.id),/limit/);
 assert.throws(()=>prepareLookRecipeDraft({...before,camera:null},r.id),/Exact Lookbook/);
 assert.equal(lookRecipePreview({...r,title:'<script>evil</script>'},esc).includes('<script>'),false);
});
test('Exact native overlay compiles, selection uses read-only preview and local draft; creator controls unchanged',()=>{
 const rendered=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 for(const m of rendered.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 for(const row of rows)assert.ok(rendered.includes(row.id));
 assert.match(rendered,/__ppLookRows/);assert.match(rendered,/Optional cinematic look recipes/);
 assert.match(rendered,/data-pp-look="apply"/);assert.match(rendered,/api\.view\(\)!=='Lookbook'/);
 assert.match(rendered,/draft\[section\]=result\.values;notice='Unsaved cinematic look draft/);
 assert.match(rendered,/if\(!button\.isConnected\|\|!\$\('\[data-design-confirm\]'\)\?\.checked/);
 for(const name of ['plotpickle-elara','plotpickle-creative','plotpickle-design','plotpickle-cinematographer','plotpickle-director','plotpickle-continuity','plotpickle-animation-motion-v1','plotpickle-image-production'])assert.match(read('skills/'+name+'/SKILL.md'),/cinematic-look-lab\.md/);
 const ref=read('skills/plotpickle-creative/references/cinematic-look-lab.md');assert.match(ref,/studio_native_read_story_design/);assert.match(ref,/Explicit creator shot-level override/);assert.match(ref,/OpenAI-first/);
});
const root=new URL('../dist/trial/runtime/',import.meta.url);
assert.ok(existsSync(root),'Stage independently verified 3.1.7 baseline and candidate overlays with sync_hosted_cinematic_look_recipes.py');
const {default:engine}=await import(new URL('studio.mjs',root));
const {default:hostPanel}=await import(new URL('native/native-panel.mjs',root));
const {augmentNativePanel:wardrobe}=await import(new URL('native/wardrobe-native-overlay.mjs',root));
const {augmentIntegratedLearnPanel:augment}=await import(new URL('native/integrated-learn-overlay.mjs',root));
const {createProductionNativeWorker}=await import(new URL('native/production-native-worker.mjs',root));
const worker=createProductionNativeWorker(engine,augment(wardrobe(hostPanel)));
function rpc(env,uid='look-fixture'){
 return async (name,args={})=>{
  const r=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env);
  return (await r.json()).result;
 };
}
test('Actual private baseline worker exposes canonical Learn #17 and preserves catalogue/lesson counts without storage',async()=>{
 const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'},{get(t,k){if(['D1','DB','BUCKET'].includes(k))throw Error('Unexpected storage');return t[k]}});
 const run=rpc(env);
 const ok=async(n,a)=>{const r=await run(n,a);assert.ok(!r.isError,n);return r.structuredContent};
 const payload=await ok('studio_get_lesson',{topic:'visual-storytelling',lessonId:lesson.id});
 assert.equal(payload.projectWritten,false);assert.deepEqual(payload.lesson.sections.at(-1),section);
 const catalog=await ok('studio_list_lessons');assert.equal(catalog.lessonCount,116);assert.equal(catalog.topics.length,17);
 const finder=await ok('studio_find_screenplay_references',{query:'Toy Story 5 (2026)'});assert.equal(finder.repository.indexedFiles,340);
 const html=augment(wardrobe(hostPanel)),i=html.indexOf('function mP('),j=html.indexOf('var F=',i);
 assert.ok(i>=0&&j>i);
 const render=new Function('he','ge','Xo','Ht','ab','mr',html.slice(i,j)+';return mP')(
 esc,x=>'<p>'+esc(x)+'</p>',xs=>'<ul>'+(xs??[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>',(a,b)=>'<section><h3>'+esc(a)+'</h3>'+b+'</section>',()=>'<section>A/B fixture</section>',(t,u)=>esc(t));
 const output=render(payload.lesson);
 assert.ok(output.includes(section.heading));for(const row of rows)assert.ok(output.includes(row.id),row.id);
});
function memoryBucket(){
 let n=1;const rows=new Map(),writes=[];
 const BUCKET={async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},
  async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},
  async put(k,text,opt={}){const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+n++;rows.set(k,{text,etag});writes.push(k);return {etag}},
  async delete(k){rows.delete(k)}};
 return {rows,writes,BUCKET};
}
test('Real existing Story Design route persists only explicit lookbook consent, reopens exact marker, rejects stale or unrelated account',async()=>{
 const {BUCKET,writes}=memoryBucket(),run=rpc({BUCKET}),other=rpc({BUCKET},'look-other');
 const ok=async(name,args)=>{const r=await run(name,args);assert.ok(!r.isError,JSON.stringify(r));return r.structuredContent};
 const fail=async(run,name,args)=>{const r=await run(name,args);assert.equal(r.isError,true,JSON.stringify(r));};
 const source=JSON.stringify({id:'fictional-look',title:'Fictional Look Study',revision:0,foundations:{logline:'Fictional source only'},assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'action',text:'A desk lamp glows.',blockNumber:1,miniBlockNumber:2}]}}});
 const pin=n=>({projectId:'fictional-look',sourceRevision:0,ppfSha256:sha(source),expectedRevision:n});
 await ok('studio_save_source_only_project',{...pin(0),sourceText:source,confirmed:true});
 const initial=await ok('studio_native_read_story_design',{...pin(1),includeReferences:true});
 const original=await ok('studio_get_state',{});
 const n=writes.length,proposal=prepareLookRecipeDraft(initial.lookbook,rows[0].id);
 assert.equal(writes.length,n);assert.equal((await ok('studio_native_read_story_design',pin(1))).stored,false);
 await fail(run,'studio_native_save_story_design',{...pin(1),section:'lookbook',values:proposal.values,confirmed:false});
 const saved=await ok('studio_native_save_story_design',{...pin(1),section:'lookbook',values:proposal.values,confirmed:true});
 assert.equal(saved.receipt.readbackVerified,true);assert.equal(saved.source.studioRevision,2);
 const reopen=await ok('studio_native_read_story_design',{...pin(2),includeReferences:true});
 assert.deepEqual(reopen.lookbook,proposal.values);assert.deepEqual(reopen.story,initial.story);assert.equal(reopen.nativePpfModified,false);
 const final=await ok('studio_get_state',{});
 assert.equal(final.sourceDocument,source);assert.deepEqual(final.timeline,original.timeline);assert.deepEqual(final.reviews,original.reviews);assert.deepEqual(final.shots,original.shots);
 await fail(run,'studio_native_read_story_design',pin(1));await fail(other,'studio_native_read_story_design',pin(2));
});
