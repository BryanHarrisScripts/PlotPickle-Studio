import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const candidate=path.resolve(process.env.PLOTPICKLE_CANDIDATE_WORKER||'../candidate');
const {default:worker}=await import(pathToFileURL(path.join(candidate,'studio.mjs')));
const env=new Proxy({}, {get(){throw Error('Unexpected project storage access');}});
const origin='https://preview.invalid';
const auth={'oai-authenticated-user-id':'fictional-screenplay-search-only'};
async function api(args, headers=auth){
 const response=await worker.fetch(new Request(origin+'/studio/api/studio_find_screenplay_references',{
  method:'POST',headers:{...headers,origin,'x-plotpickle-action':'studio-v1'},body:JSON.stringify(args)
 }),env);
 return {status:response.status,data:await response.json()};
}
test('browse every pinned title with no repeats or PDF ingestion',async()=>{
 const first=(await api({query:''})).data.repository;
 assert.equal(first.indexedFiles,200);
 assert.equal(first.matchCount,200);
 assert.equal(first.previousOffset,null);
 const paths=new Set();
 let p=first, pages=0;
 do {
  assert.equal(p.offset,pages*20);
  assert.equal(p.references.length,20);
  for(const x of p.references){
   assert(!paths.has(x.path));paths.add(x.path);
   const u=new URL(x.fileUrl);
   assert.equal(u.origin,'https://github.com');
   assert.equal(decodeURIComponent(u.pathname),'/BryanHarrisScripts/PlotPickle-Studio/blob/'+p.sourceRevision+'/'+x.path);
   assert.match(x.path,/^education\/screenplays\/.*\.pdf$/i);
   assert.equal(x.analysisPermission,'not-verified');
  }
  pages++;
  if(p.nextOffset===null)break;
  p=(await api({query:'',offset:p.nextOffset})).data.repository;
 }while(pages<11);
 assert.equal(pages,10);assert.equal(paths.size,200);assert.equal(p.previousOffset,160);
});
test('exact and partial titles; publisher link stays distinct; no-match is honest',async()=>{
 const {status,data}=await api({query:'American Fiction'});
 assert.equal(status,200);assert.equal(data.repository.references[0].title,'American Fiction');
 assert.equal(data.repository.references[0].match,'exact-filename-title');
 assert(data.references.some(x=>x.title==='American Fiction'&&new URL(x.url).hostname!=='github.com'));
 const partial=(await api({query:'amer fic'})).data.repository;
 assert(partial.references.some(x=>x.title==='American Fiction'));
 assert((await api({query:'poor thi'})).data.repository.references.some(x=>x.title==='Poor Things'));
 assert.equal((await api({query:'never-a-title-67381'})).data.repository.matchCount,0);
});
test('signed-in origin is required and bogus queries are rejected',async()=>{
 assert.equal((await api({query:''},{})).status,403);
 for(const args of [{query:'?'},{query:'x'.repeat(161)},{query:'',offset:-2},{query:'',offset:1.5},{query:'',projectId:'unexpected'}]){
  assert((await api(args)).status>=400);
 }
});
test('hosted Learn renders a visible search, browse, and paging controls',async()=>{
 const r=await worker.fetch(new Request(origin+'/studio',{headers:auth}),env);
 const html=await r.text();
 assert.equal(r.status,200);
 assert.match(html,/Find a screenplay/);
 assert.match(html,/renderLearn\(\)/);
 assert.match(html,/insertAdjacentHTML\('afterbegin',screenplayReferencePanel\(\)\)/);
 const q={value:''};const status={isConnected:true,querySelector:()=>null};
 let calls=[];
 const ctx=vm.createContext({$:(id)=>id==='screenplayReferenceQuery'?q:status,
  esc:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),
  button:(s,attr)=>'<button '+attr+'>'+s+'</button>',
  studyLinks:xs=>xs.map(x=>x.title+' · '+x.publisher).join('\n'),
  call:async(_,args)=>{calls.push(args);return (await api(args)).data;}
 });
 const fromHtml=html.slice(html.indexOf('let referenceRequest=0;'),html.indexOf("$('applicationPanel').addEventListener('keydown'",html.indexOf('let referenceRequest=0;')));
 vm.runInContext(fromHtml,ctx);
 assert.match(vm.runInContext('screenplayReferencePanel()',ctx),/Browse all screenplays/);
 await vm.runInContext("searchScreenplayReferences('browse')",ctx);
 assert.match(status.innerHTML,/Showing 1–20 of 200/);
 assert.match(status.innerHTML,/Open PDF on GitHub/);
 q.value='unsent edit';
 await vm.runInContext("searchScreenplayReferences('page',20)",ctx);
 assert.equal(calls[1].query,'');assert.equal(q.value,'');
 assert.match(status.innerHTML,/Showing 21–40 of 200/);
 assert.match(status.innerHTML,/Previous results/);
});
