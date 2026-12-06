import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const dist=resolve(process.env.STUDIO_REHEARSAL_DIST??'/tmp/pp-reader-studio-integration/dist');
const module=await import(pathToFileURL(resolve(dist,'server/index.js')));
const worker=module.default;
const origin='https://plotpickle.com';
const reader='/learn/screenplay-reader/the-second-chime/';
const sdkHeaders={'oai-authenticated-user-id':'local-test-reader','content-type':'application/json'};
const auth=path=>new Request(origin+path,{headers:sdkHeaders});
const rpc=async (method,params={})=>(await worker.fetch(new Request(origin+'/mcp',{method:'POST',headers:sdkHeaders,body:JSON.stringify({jsonrpc:'2.0',id:5,method,params})}),{})).json();
test('integrated Learn exposes the pilot without removing existing catalogue controls',async()=>{
  const response=await worker.fetch(auth('/studio?surface=learn'),{});
  const html=await response.text();
  assert.equal(response.status,200);
  assert(html.includes('Screenplay Reader pilot'),'Pilot entry missing from Studio shell');
  assert(html.includes('Find a screenplay'),'Existing title search missing');
  assert(html.includes('Browse all screenplays'),'Existing browse control missing');
  assert.equal((await worker.fetch(new Request(origin+reader),{})).status,302);
  assert.equal((await worker.fetch(auth(reader),{})).status,200);
  assert.equal((await worker.fetch(auth(reader+'the-second-chime.v1.pdf'),{})).headers.get('content-type'),'application/pdf');
  assert.equal((await worker.fetch(auth(reader+'random.pdf'),{})).status,404);
});
test('integrated MCP leaves existing production discovery intact and does not register a reader',async()=>{
  const tools=(await rpc('tools/list')).result.tools;
  assert(tools.some(t=>t.name==='studio_find_screenplay_references'));
  assert(tools.some(t=>t.name==='studio_get_version_checkpoint'));
  assert(!tools.some(t=>t.name==='studio_open_screenplay_reader'));
  const resources=(await rpc('resources/list')).result.resources;
  assert(!resources.some(r=>r.uri==='ui://plotpickle/screenplay-reader-v1.html'));
});
test('the Workspace only offers copy, and cannot accept a question POST',async()=>{
  const js=await (await worker.fetch(auth(reader+'questions.mjs'),{})).text();
  assert(js.includes('Copy all questions'));
  assert(!/sendFollowUpMessage|Send all to Elara/.test(js));
  assert.equal((await worker.fetch(new Request(origin+reader,{method:'POST',headers:sdkHeaders,body:'question'}),{})).status,405);
});
