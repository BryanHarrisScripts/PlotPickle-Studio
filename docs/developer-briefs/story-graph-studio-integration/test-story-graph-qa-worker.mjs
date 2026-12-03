import assert from 'node:assert/strict';
import {test} from 'node:test';
import worker from './story-graph-qa-worker.mjs';
const rpc=(method,params,principal='qa')=>worker.fetch(new Request('https://qa.test/mcp',{
 method:'POST',headers:principal?{'oai-authenticated-user-id':principal}:{},
 body:JSON.stringify({id:1,jsonrpc:'2.0',method,params})
}));
const call=(name,args)=>rpc('tools/call',{name,arguments:args});
test('QA exposes only two read-only tools; live Studio operations are absent',async()=>{
 const {result}=await(await rpc('tools/list',{})).json();
 assert.deepEqual(result.tools.map(t=>t.name),['studio_graph_qa_fixture','studio_read_story_graph']);
 assert.ok(result.tools.every(t=>t.annotations.readOnlyHint));
 assert.equal((await(await call('studio_import_project',{})).json()).result.isError,true);
 assert.equal((await rpc('tools/list',{},null)).status,401);
});
test('Chat fixture returns candidate payoff, exact citations and a separate reported claim',async()=>{
 const {result:f}=await(await call('studio_graph_qa_fixture',{})).json();
 const args=f.structuredContent.query;
 const query=async a=>(await(await call('studio_read_story_graph',{...args,...a})).json()).result;
 const t=(await query({})).structuredContent;
 assert.equal(t.match.payoff,'candidate');
 assert.deepEqual(t.scenes.map(x=>x.sceneNumber),[1,2]);
 assert.deepEqual(t.related.map(x=>x.node.label),['DEE']);
 assert.ok(t.links.some(l=>l.type==='payoff'&&l.passageIds.includes('p-05')));
 const d=(await query({type:'character',label:'Dee'})).structuredContent;
 assert.ok(d.links.some(l=>l.type==='accusation'&&l.status==='reported-claim'&&l.passageIds.includes('p-03')));
 assert.equal(JSON.stringify(d).includes('Dee stole the key.'),false);
 assert.equal((await query({sourceRevision:2})).isError,true);
 assert.equal((await query({projectId:'any-real-story'})).isError,true);
});
