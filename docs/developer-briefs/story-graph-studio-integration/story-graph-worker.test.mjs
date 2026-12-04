import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import studio from '../worker/studio/studio.mjs';

const projectId='qa-missing-key',sourceRevision=1;
const sourceDocument=JSON.stringify({format:'2.0-foundation',id:projectId,revision:sourceRevision,
 sourceEvidence:{screenplay:{passages:[
  {id:'test-1',type:'character',text:'IVO',sceneId:'fixture-scene-1',sceneNumber:1},
  {id:'test-2',type:'dialogue',text:'Private fixture passage not in results.',sceneId:'fixture-scene-1',sceneNumber:1}
 ]}}});
const ppfSha256=createHash('sha256').update(sourceDocument).digest('hex');
const getArgs={projectId,sourceRevision,ppfSha256,type:'character',label:'Ivo'};
const fixture={project:{id:projectId,sourceRevision,ppfSha256},shots:[],reviews:{},sourceDocument};
const readKey='studio/v1/qa-owner/third-bell.json';
const original=JSON.stringify(fixture);
const name='studio_read_story_graph';
function harness(state=fixture) {
 const keys=[];
 const BUCKET={get:async key=>{keys.push(key);return key===readKey?{json:async()=>structuredClone(state)}:null;},
  put:async()=>assert.fail('Graph must not write'),delete:async()=>assert.fail('Graph must not delete'),
  list:async()=>assert.fail('Graph must not enumerate projects')};
 async function rpc(method,params,owner='qa-owner') {
  const headers=owner?{'oai-authenticated-user-id':owner}:{};
  return studio.fetch(new Request('https://studio.test/mcp',{
    method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
  }),{BUCKET});
 }
 return {keys,rpc,call:(args=getArgs,owner)=>rpc('tools/call',{name,arguments:args},owner)};
}
test('MCP discovers a read-only graph tool and links exact signed-in source evidence',async()=>{
 const h=harness();
 const {result:list}=await (await h.rpc('tools/list',{})).json();
 assert.equal(list.tools.find(t=>t.name===name).annotations.readOnlyHint,true);
 const {result}=await (await h.call()).json();
 assert.equal(result.isError,undefined);
 const g=result.structuredContent;
 assert.equal(g.status,'evidenced');
 assert.deepEqual(g.links[0].passageIds,['test-1']);
 assert.deepEqual(g.scenes,[{sceneId:'fixture-scene-1',sceneNumber:1}]);
 assert.equal(g.source.sha256,ppfSha256);
 assert.equal(g.projectMutated,false);
 assert.equal(JSON.stringify(g).includes('Private fixture passage'),false);
 assert.deepEqual(h.keys,[readKey]);
 assert.equal(JSON.stringify(fixture),original);
});
test('absent and other-account callers cannot read the owner snapshot',async()=>{
 const h=harness();
 assert.equal((await h.call(getArgs,null)).status,401);
 assert.equal(h.keys.length,0);
 const {result}=await(await h.call(getArgs,'different-signed-in-qa')).json();
 assert.equal(result.isError,true);
 assert.match(JSON.stringify(result),/NO_AUTHORIZED_ACTIVE_SOURCE/);
 assert.doesNotMatch(JSON.stringify(result),/test-1|fixture-scene-1|IVO/);
 assert.deepEqual(h.keys,['studio/v1/different-signed-in-qa/third-bell.json']);
});
test('rejects wrong project, stale revision, altered bytes, and caller-supplied scope before lookup',async()=>{
 const h=harness();
 for (const [arg,code] of [
  [{principal:'qa-owner'},'INVALID_QUERY'],[{projectId:'other'},'NO_AUTHORIZED_ACTIVE_SOURCE'],
  [{sourceRevision:2},'STALE_SOURCE'],[{ppfSha256:'0'.repeat(64)},'STALE_SOURCE']
 ]) {
  const {result}=await(await h.call({...getArgs,...arg})).json();
  assert.equal(result.isError,true);assert.match(JSON.stringify(result),new RegExp(code));
 }
 assert.equal(h.keys.length,3);
 const {result}=await(await harness({...fixture,sourceDocument:sourceDocument+' '}).call()).json();
 assert.match(JSON.stringify(result),/STALE_SOURCE/);
});
test('unknown cue and absent thread stay unknown without invented facts',async()=>{
 const h=harness();
 for(const arg of [{label:'Unknown'},{type:'thread',label:'Missing key'}]) {
  const {result}=await(await h.call({...getArgs,...arg})).json();
  assert.equal(result.structuredContent.status,'unknown');
  assert.deepEqual(result.structuredContent.links,[]);
 }
});
