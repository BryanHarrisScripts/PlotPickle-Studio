// Offline clean-kit smoke test. Run after extracting the private kit in dist/trial.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import engine from '../dist/trial/runtime/studio.mjs';
import panel from '../dist/trial/runtime/native/native-panel.mjs';
import {augmentNativePanel} from '../dist/trial/runtime/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from '../dist/trial/runtime/native/integrated-learn-overlay.mjs';
import {createProductionNativeWorker} from '../dist/trial/runtime/native/production-native-worker.mjs';
import inventory from '../dist/trial/runtime/educational-screenplay-inventory.mjs';
import {searchScreenplayInventory} from '../dist/trial/runtime/find-educational-screenplay.mjs';
import repo from '../web-components/native-studio/native-panel.mjs';

assert.equal(panel,repo,'packaged and source panel differ');
const worker=createProductionNativeWorker(engine,augmentIntegratedLearnPanel(augmentNativePanel(panel)));
const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'}, {get(t,k){
  if (['D1','DB','BUCKET'].includes(k)) throw Error('unexpected storage');
  return t[k];
}});
async function rpc(method,params={}) {
  const req=new Request('https://fixture.invalid/mcp',{method:'POST',
    headers:{'content-type':'application/json','oai-authenticated-user-id':'preview-fixture'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  return (await (await worker.fetch(req,env)).json()).result;
}
const tools=(await rpc('tools/list')).tools;
const home=tools.find(t=>t.name==='open_studio_home');
assert.equal(home.title,'PlotPickle Studio 3.1.10');
assert.equal((await rpc('server/discover')).serverInfo.title,'PlotPickle Studio');
const uri=home._meta.ui.resourceUri;
const html=(await rpc('resources/read',{uri})).contents[0].text;
const projection=JSON.parse(html.split('Cs={...')[1].split(',curated:[')[0]);
assert.equal(projection.sourceRevision,inventory.revision);
const menu=html.slice(html.indexOf('function $o('),html.indexOf('var Rg;',html.indexOf('function $o(')));
const render=runInNewContext('('+menu+')',{Cs:{...projection,curated:[],directory:{}},he:s=>s,mr:(s,url)=>'<a href="'+url+'">'+s+'</a>'});
const rows=[];
for(let offset=0;offset<340;offset+=20){
  const page=searchScreenplayInventory(inventory,'',offset);
  const results=render('',offset);
  assert.ok(results.includes('The Second Chime'));
  assert.doesNotMatch(results, /<details><summary>File names/);
  assert.equal(results.includes('Next results'),page.nextOffset!==null);
  const paths=Array.from(results.matchAll(/data-study-path="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(paths,page.references.map(r=>r.path));
  for (const r of page.references){
    assert.ok(results.includes('https://plotpickle.com'+r.readerPath));
    rows.push([r.path,r.readerPath.split('/').at(-2),r.title]);
  }
}
assert.equal(rows.length,340);
assert.equal(new Set(rows.map(r=>r[1])).size,339);
for(const q of ['A Fantastic Woman','Film Stars Don’t Die in Liverpool',"Film Stars Don't Die in Liverpool",'Elsinore']){
  const result=render(q,0);
  const page=searchScreenplayInventory(inventory,q);
  assert.ok(page.matchCount);
  assert.deepEqual(Array.from(result.matchAll(/data-study-path="([^"]+)"/g),m=>m[1]),page.references.map(r=>r.path));
}
if(process.argv[2]) assert.deepEqual(rows,JSON.parse(readFileSync(process.argv[2],'utf8')));
console.log(uri,'17 pages, 340 files, 339 distinct. Ordered finder SHA256',
  createHash('sha256').update(JSON.stringify(rows)).digest('hex'));
writeFileSync(new URL('../dist/study.html',import.meta.url),html);
// The deployed worker must return the same original lesson sections as the native reader.
for (const [topic,lessonId,heading] of [
 ['writing-craft-lab','reader-expectation-lab','Optional case study: The Human Underdog'],
 ['writing-craft-lab','precision-inference-lab','Overnight Study III: six transferable practices'],
 ['writing-craft-lab','screen-evidence-lab','Optional PicklePsyche: Personality and Motivation'],
 ['character','characters-engine','Optional PicklePsyche: Personality and Motivation'],
 ['writing-craft-lab','dialogue-breath-test-lab','Optional OpenAI-first Sound planning and audition']
]){
 const result=await rpc('tools/call',{name:'studio_get_lesson',arguments:{topic,lessonId}});
 assert.equal(result.isError??false,false);
 assert.ok(JSON.stringify(result).includes(heading),topic+'/'+lessonId);
}
