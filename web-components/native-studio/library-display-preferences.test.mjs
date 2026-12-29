import test from 'node:test';
import assert from 'node:assert/strict';
import {renderStoryCatalogue} from './story-intake.mjs';
import {mergeKnownStories} from './story-catalog.mjs';
import {libraryDisplayTools,handleLibraryDisplay,createLibraryDisplayController,exactCatalogueIds} from './library-display-preferences.mjs';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {Script} from 'node:vm';
const hash=c=>c.repeat(64);
const original=[
 {title:'Fictional Harbour latest',catalogId:'saved-latest',projectId:'harbour',sourceRevision:4,ppfSha256:hash('a'),active:true,registeredShots:7,verifiedImages:3},
 {title:'Fictional Harbour older',catalogId:'saved-old',projectId:'harbour',sourceRevision:2,ppfSha256:hash('b'),active:false,registeredShots:2,verifiedImages:2},
 {title:'Fictional Orchard archive',catalogId:'saved-archive',projectId:'orchard',sourceRevision:1,ppfSha256:hash('c'),active:false,registeredShots:3,verifiedImages:3}
];
const reference=(entryId,title,projectId,revision,sha256,path)=>({entryId,title,projectId,source:{kind:'ppf',revision,sha256,path,libraryFileId:'libfile_fixture'+entryId.replace(/-/g,'')}});
const registry={observedAt:'2026-01-01',entries:[
 reference('ref-latest','Fictional Harbour latest','harbour',4,hash('a'),'/PlotPickle/Stories/Fictional/Latest.ppf'),
 reference('ref-old-plot','Fictional Harbour older','harbour',2,hash('b'),'/PlotPickle/Stories/Fictional/Older.ppf'),
 reference('ref-old-personal','Fictional Harbour older','harbour',2,hash('b'),'/My Projects/Older.ppf'),
 reference('ref-archive-plot','Fictional Orchard archive','orchard',1,hash('c'),'/PlotPickle/Stories/Fictional/Archive.ppf'),
 reference('ref-archive-personal','Fictional Orchard archive','orchard',1,hash('c'),'/My Projects/Archive.ppf'),
 reference('ref-duplicate','Fictional summary duplicate','duplicate',0,hash('d'),'/My Projects/Duplicate.ppf'),
 reference('ref-draft','Fictional Meadow source only','meadow',0,hash('e'),'/My Projects/Meadow.ppf')
]};
const catalogue={projects:original,availableStories:mergeKnownStories(original,registry)};
const at=(kind,id,alias='',location=null,visibility='visible')=>({kind,id,alias,location,visibility});
const prefs=[at('studio','saved-old','Fictional Old Draft','chatgpt'),at('studio','saved-archive','',null,'archived'),at('source-reference','ref-duplicate','',null,'hidden'),at('source-reference','ref-draft','Fictional Meadow','plotpickle')];
const html=(filter,manage=false)=>renderStoryCatalogue(catalogue,original,null,{filter,manage,ready:true,preferences:prefs});
test('compact three-way filter is directly below Refresh; default library excludes explicit other-group, archive and hidden',()=>{
 const s=html('plotpickle');
 assert.match(s,/Refresh stories<\/button><div class="pp-library-filters"/);
 assert.match(s,/data-pp-library-filter="plotpickle" aria-pressed="true">PlotPickle Space/);
 for(const v of ['All','My ChatGPT Stories','Fictional Harbour latest','Fictional Meadow','Needs import'])assert.ok(s.includes(v),v);
 for(const v of ['Fictional Old Draft','Fictional Orchard archive','Fictional summary duplicate','data-prod-id="saved-old"','data-prod-id="saved-archive"'])assert.ok(!s.includes(v),v);
 assert.match(s,/data-prod-id="saved-latest"/);
 assert.match(s,/Review exact PPF/);
 assert.doesNotMatch(s,/data-prod-id="ref-draft"/);
});
test('saved explicit group overrides attached reference locations; hidden/archive cards never resurrect',()=>{
 const personal=html('chatgpt'),all=html('all');
 for(const s of [personal,all]){
  assert.match(s,/Fictional Old Draft/);assert.match(s,/data-prod-id="saved-old"/);assert.match(s,/Display classification only/);
  assert.doesNotMatch(s,/Fictional Orchard archive|Fictional summary duplicate/);
 }
 assert.doesNotMatch(personal,/Fictional Harbour latest|Fictional Meadow/);
 assert.match(all,/Fictional Meadow/);
 assert.deepEqual(catalogue.projects,original);
});
test('manage is independent of visibility and shows exact typed identities and reversible controls',()=>{
 const m=html('plotpickle',true);
 for(const id of ['saved-old','saved-archive','ref-duplicate','ref-draft','ref-archive-personal'])assert.ok(m.includes('data-pp-pref-id="'+id+'"'),id);
 assert.match(m,/value="archived" selected/);assert.match(m,/value="hidden" selected/);assert.match(m,/Restore defaults/);
 assert.doesNotMatch(m,/data-prod-catalog="resume"|data-prod-catalog="open"|data-pp-review-source/);
 assert.match(renderStoryCatalogue(catalogue,original,null,{filter:'plotpickle',ready:false,error:'Try again'}),/Try again/);
 assert.doesNotMatch(renderStoryCatalogue(catalogue,original,null,{filter:'plotpickle',ready:false,error:'Try again'}),/Fictional Harbour/);
});
function bucket(){
 const db=new Map();let count=0;return {
 db, get:async k=>{const v=db.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.value)}},
 put:async(k,value,options)=>{const old=db.get(k),c=options?.onlyIf;
  if(c?.etagMatches!==undefined&&old?.etag!==c.etagMatches||c?.etagDoesNotMatch==='*'&&old)return null;
  db.set(k,{etag:String(++count),value});return{etag:String(count)};
 }
 };
}
const read=libraryDisplayTools[0].name,write=libraryDisplayTools[1].name;
const callOriginal=async name=>{assert.equal(name,'studio_list_projects');return structuredClone(catalogue)};
const actions=(store,uid='fixture-owner')=>({name,args})=>handleLibraryDisplay({name,args,uid,bucket:store,callOriginal});
test('private actor-scoped persistence, CAS revision, independent readback and reversible restore',async()=>{
 const store=bucket(),own=actions(store),other=actions(store,'fixture-other');
 assert.equal((await own({name:read,args:{}})).preferenceRevision,0);
 const args={...prefs[0],confirmed:true,expectedRevision:0};
 const res=await own({name:write,args});
 assert.equal(res.readbackVerified,true);assert.equal(res.preferenceRevision,1);assert.deepEqual(res.preferences,[prefs[0]]);
 assert.deepEqual((await other({name:read,args:{}})).preferences,[]);
 await assert.rejects(own({name:write,args}),/changed/);
 const restored=await own({name:write,args:{...at('studio','saved-old'),confirmed:true,expectedRevision:1}});
 assert.deepEqual(restored.preferences,[]);assert.equal(restored.preferenceRevision,2);
 assert.equal(store.db.size,1);assert.ok([...store.db.keys()][0].startsWith('studio-library-display/v1/fixture-owner/'));
 for(const k of ['originalCatalogueModified','nativePpfModified','mediaModified'])assert.equal(restored[k],false);
});
test('only real exact account IDs and matching kind accepted; no forged owner or hidden operation',async()=>{
 const store=bucket(),own=actions(store),base={...prefs[0],confirmed:true,expectedRevision:0};
 for(const patch of [{id:'not-in-catalogue'},{kind:'source-reference'},{confirmed:false},{visibility:'delete'},{location:'move'},{uid:'other'},{alias:'evil\nheader'}]){
  await assert.rejects(own({name:write,args:{...base,...patch}}));
 }
 assert.equal(store.db.size,0);
 const ids=exactCatalogueIds(catalogue);assert.ok(ids.has(JSON.stringify(['source-reference','ref-archive-personal'])));
 let calls=0;
 await assert.rejects(handleLibraryDisplay({name:write,args:base,uid:'fixture-owner',bucket:store,callOriginal:async()=>++calls===1?catalogue:{projects:[],availableStories:[]}}),/Exact entry changed/);
 assert.equal(store.db.size,0);
});
test('conditional concurrent updates conflict rather than overwrite existing private metadata',async()=>{
 const store=bucket(),own=actions(store);
 const results=await Promise.allSettled([prefs[0],prefs[1]].map(p=>own({name:write,args:{...p,confirmed:true,expectedRevision:0}})));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected').length,1);
 assert.equal((await own({name:read,args:{}})).preferences.length,1);
});
test('panel controller defaults to PlotPickle, account peek is async and filter clicks do not call server',async()=>{
 const calls=[],renders=[],listeners={};
 const root={addEventListener:(key,fn)=>listeners[key]=fn,querySelector:()=>({focus(){},textContent:''})};
 const model={preferenceRevision:0,preferences:[],originalCatalogueModified:false,nativePpfModified:false,mediaModified:false};
 const ctrl=createLibraryDisplayController({host:()=>({callServerTool:async q=>{calls.push(q);return {structuredContent:model}}}),render:p=>renders.push(p)});
 assert.equal(ctrl.options(catalogue,'Library').filter,'plotpickle');
 ctrl.mount(root,'Library',catalogue);await new Promise(r=>setImmediate(r));
 assert.equal(calls.length,1);assert.equal(calls[0].name,read);
 assert.equal(ctrl.options(catalogue,'Library').ready,true);
 const button={dataset:{ppLibraryFilter:'chatgpt'},hasAttribute:()=>false};
 await listeners.click({target:{closest:()=>button},preventDefault(){}});
 assert.equal(ctrl.options(catalogue,'Library').filter,'chatgpt');assert.equal(calls.length,1);
 ctrl.mount(root,'Home',null);
 assert.equal(ctrl.options(catalogue,'Library').ready,false);
});


test('actual integrated source panel compiles and keeps routes',()=>{
 const integrated=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 for(const m of integrated.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 for(const marker of ['__ppLibrary.options(e,Re)','__ppLibrary.mount(t,e,Ae?.catalogue)','studio_native_update_library_preference','data-pp-library-filter'])assert.ok(integrated.includes(marker),marker);
 assert.match(integrated,/Dh=Object\.freeze\(\[\["Develop".*?\["Design"/);
});

test('five default visible cards with exact older revision in personal group and hidden historical sources across every list',()=>{
 const extras=['Cloud','River','Lantern'].map((title,i)=>({title:'Fictional '+title,catalogId:'saved-extra-'+i,projectId:'extra-'+i,sourceRevision:i,ppfSha256:hash(String(i+1)),active:false,registeredShots:0,verifiedImages:0}));
 const saved=[...original,...extras];
 const historical=reference('ref-historical','Fictional historical reference','historical',3,hash('f'),'/PlotPickle/Stories/Old/Historical.ppf');
 const entries=[...registry.entries,historical];
 const combined={projects:saved,availableStories:mergeKnownStories(saved,{entries,observedAt:registry.observedAt})};
 const preferences=[...prefs,at('source-reference','ref-historical','',null,'hidden')];
 const render=(filter,manage=false)=>renderStoryCatalogue(combined,saved,null,{filter,manage,ready:true,preferences});
 const def=render('plotpickle');
 assert.equal((def.match(/<article/g)||[]).length,5);
 for(const title of ['Fictional Harbour latest','Fictional Meadow','Fictional Cloud','Fictional River','Fictional Lantern'])assert.match(def,new RegExp(title));
 const personal=render('chatgpt');
 assert.match(personal,/Fictional Old Draft/);assert.match(personal,/PPF revision 2 \(rev002\)/);
 for(const filter of ['plotpickle','chatgpt','all'])assert.doesNotMatch(render(filter),/Fictional historical reference|Fictional summary duplicate|Fictional Orchard archive/);
 assert.match(render('plotpickle',true),/ref-historical/);
 const restored=renderStoryCatalogue(combined,saved,null,{filter:'plotpickle',ready:true,preferences:preferences.filter(p=>p.id!=='ref-historical')});
 assert.match(restored,/Fictional historical reference/);
 assert.equal((restored.match(/<article/g)||[]).length,6);
});
