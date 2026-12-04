import assert from 'node:assert/strict';
import test from 'node:test';
import studio from '../worker/studio/studio.mjs';

const id = {topic:'audience-psychology',lessonId:'audience-information-gap'};
// Do not provide storage: any unintentional project lookup or write must fail.
async function call(name, args, authenticated=true) {
  return studio.fetch(new Request('https://plotpickle.com/mcp',{
    method:'POST',
    headers: authenticated ? {'oai-authenticated-user-id':'synthetic-audience-test'} : {},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})
  }), {});
}
async function result(name,args) {
  const response=await call(name,args);
  assert.equal(response.status,200);
  return (await response.json()).result;
}
test('signed-in exact preview uses existing read-only tool without project storage',async()=>{
  const r=(await result('studio_get_lesson',id)).structuredContent;
  assert.equal(r.published,false); assert.equal(r.status,'draft-preview');
  assert.equal(r.projectRead,false); assert.equal(r.projectWritten,false);
  assert.equal(r.title,'A Question Worth Following');
  assert.match(r.lessonMarkdown,/Loewenstein/);
  assert.match(r.reviewGuidanceMarkdown,/at most three findings/i);
});
test('preview is discoverable but excluded from published topic and lesson totals',async()=>{
  const r=(await result('studio_list_lessons',{})).structuredContent;
  assert.equal(r.topics.length,14); assert.equal(r.lessonCount,85);
  assert.equal(r.topics.some(t=>t.id===id.topic),false);
  assert.deepEqual(r.draftPreviews.map(x=>x.lessonId),[id.lessonId]);
});
test('rejects anonymous access and refuses unknown IDs or client project arguments',async()=>{
  assert.equal((await call('studio_get_lesson',id,false)).status,401);
  assert.equal((await result('studio_get_lesson',{...id,lessonId:'missing'})).isError,true);
  assert.equal((await result('studio_get_lesson',{...id,projectId:'not-authorized'})).isError,true);
});
test('existing published lesson keeps its original schema',async()=>{
 const r=(await result('studio_get_lesson',{topic:'foundations',lessonId:'pitch'})).structuredContent;
 assert.equal(r.schema,'plotpickle.lesson.v1'); assert.equal(r.lesson.title,'The Pitch');
});
