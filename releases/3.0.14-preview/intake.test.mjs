import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import core from './runtime/studio.mjs';
import {previewPicture,describePlacement} from './runtime/native/story-intake.mjs';
import {indexScreenplay,proposeSourceLink} from './runtime/native/screenplay-source.mjs';
import panel from './runtime/native/native-panel.mjs';
import {augmentNativePanel} from './runtime/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './runtime/native/integrated-learn-overlay.mjs';
import {createProductionNativeWorker} from './runtime/native/production-native-worker.mjs';

const integrated=augmentIntegratedLearnPanel(augmentNativePanel(panel));
const app=createProductionNativeWorker(core,integrated);
const hash=v=>createHash('sha256').update(v).digest('hex');
const source={
  id:'fictional-ferry',title:'The Spare Ferry',revision:3,assetRegistry:{assets:[]},
  sourceEvidence:{screenplay:{passages:[
    {id:'wharf',text:'EXT. SOUNDING WHARF – DAWN',sceneId:'dock',type:'scene-heading',blockNumber:2,miniBlockNumber:3},
    {id:'turn',text:'A paper ticket circles the drain.',sceneId:'dock',type:'action',blockNumber:2,miniBlockNumber:4},
    {id:'bell',text:'It always rings twice.',sceneId:'dock',type:'dialogue',blockNumber:3,miniBlockNumber:1},
    {id:'cabin',text:'INT. FERRY CABIN – DAY',sceneId:'cabin',type:'scene-heading',blockNumber:3,miniBlockNumber:1}
  ]}}
};
const sourceText=JSON.stringify(source);
const pin={expectedRevision:8,currentPpfSha256:hash('unrelated original')};
const original={revision:8,project:{id:'another-fixture',title:'Orange Semaphore',
  ppfSha256:pin.currentPpfSha256},sourceDocument:'unrelated original',shots:[],reviews:{}};
const file={file_id:'file_fictional01',download_url:'https://fixture.oaiusercontent.com/sample'};
const verified={...pin,importPpfSha256:hash(sourceText),sourceFile:file};
const request={expectedRevision:8,sourceText};

function fixture({identity='reader-a',doc=sourceText,changeAt=0,initial=original}={}) {
  const audit={reads:[],writes:0,fetches:0,locks:[],released:0};
  const keyOfLock='studio-controls/v1/'+identity+'/write-lock.json';
  let held=null;
  const env={BUCKET:{
    async get(key) {
      if (key===keyOfLock) return held;
      audit.reads.push(key);
      if (!initial) return null;
      const next=structuredClone(initial);
      if (audit.reads.length===changeAt) next.project.ppfSha256=hash('changed');
      return {json:async()=>next,etag:'synthetic'};
    },
    async put(key,value,options){
      if(key===keyOfLock && !held && options?.onlyIf?.etagDoesNotMatch==='*') {
        audit.locks.push(JSON.parse(value).operation);
        held={etag:'only-test-lock'};
        return held;
      }
      audit.writes++; throw Error('Unexpected write');
    },
    async delete(key){
      if (key===keyOfLock && held) { held=null; audit.released++; return; }
      audit.writes++; throw Error('Unexpected delete');
    }
  }, PLOTPICKLE_FILE_FETCH:async(url,options)=>{
    audit.fetches++;
    assert.equal(url,file.download_url);
    assert.equal(options.credentials,'omit');
    return new Response(doc);
  }};
  async function rpc(method,params={}) {
    const headers={'content-type':'application/json'};
    if (identity) headers['oai-authenticated-user-id']=identity;
    const response=await app.fetch(new Request('https://fixture.invalid/mcp',{
      method:'POST',headers,body:JSON.stringify({id:1,jsonrpc:'2.0',method,params})}),env);
    const body=await response.json();
    return body;
  }
  const call=(name,args)=>rpc('tools/call',{name,arguments:args});
  function intact(expectedLocks=[]) {
    assert.deepEqual(audit.locks,expectedLocks);
    assert.equal(audit.released,expectedLocks.length);
    assert.equal(held,null);
    assert.equal(audit.writes,0);
    for (const key of audit.reads) assert.equal(key,'studio/v1/'+identity+'/third-bell.json');
    assert.equal(original.project.ppfSha256,pin.currentPpfSha256);
  }
  return {rpc,call,audit,intact};
}
function read(body) {
  assert.ok(body.result?.structuredContent && !body.result.isError,JSON.stringify(body).slice(0,440));
  return body.result.structuredContent;
}
function rejected(body) {
  assert.ok(body.error || body.result?.isError || body.error_description,JSON.stringify(body).slice(0,320));
  assert.ok(!body.result?.structuredContent?.readyForImport);
  assert.doesNotMatch(JSON.stringify(body),/Unexpected write|Unexpected delete|storage is busy/);
}
function draft(body,unverified=0,bytes=sourceText) {
  const result=read(body);
  assert.equal(result.status,'draft-only');
  assert.equal(result.readOnly,true);
  assert.equal(result.readyForImport,false);
  assert.equal(result.shotMappingVerified,false);
  assert.equal(result.nativePpfModified,false);
  assert.equal(result.unverifiedFileCount,unverified);
  assert.equal(result.selectedSource.sha256,hash(bytes));
  assert.equal(result.selectedSource.title,source.title);
  assert.equal(result.passageCount,4);
  assert.deepEqual(result.firstScene.passages.map(p=>p.id),['wharf','turn','bell']);
  assert.deepEqual(result.firstScene.passages.map(p=>p.coordinate),[
    {block:2,miniBlock:3},{block:2,miniBlock:4},{block:3,miniBlock:1}]);
  for (const k of ['validation','receipt','state','catalogId','loadable','approved']) assert.equal(k in result,false);
  assert.doesNotMatch(JSON.stringify(body),/Orange Semaphore|unrelated original|paper ticket|base64/);
}

test('MCP lists separate read and write prerequisites and optional REEL notes',async()=>{
  const f=fixture();
  const tools=(await f.rpc('tools/list')).result.tools;
  const tool=n=>tools.find(t=>t.name===n);
  for (const suffix of ['','_files']) {
    const key=suffix?'imageBundleFile':'files';
    const check=tool('studio_validate_project'+suffix), load=tool('studio_import_project'+suffix);
    assert.equal(check.annotations.readOnlyHint,true);
    assert.equal(load.annotations.readOnlyHint,false);
    assert.ok(!check.inputSchema.required.includes(key));
    assert.ok(load.inputSchema.required.includes(key));
    if(!suffix) {
      assert.equal(check.inputSchema.properties.files.minItems,0);
      assert.equal(load.inputSchema.properties.files.minItems,1);
    }
  }
  assert.deepEqual(tool('open_studio_surface').inputSchema.properties.resume.required,['title']);
  assert.equal(f.audit.reads.length,0);
  f.intact();
});

test('REEL carries the chat decision without opening any story or asking for a premise',async()=>{
  const f=fixture();
  const resume={title:source.title,lastDecision:'Keep the ferry whistle offscreen.',next:'Read the cabin scene.'};
  const route=read(await f.call('open_studio_surface',{surface:'reel',resume}));
  assert.equal(route.page,'Elara');
  assert.equal(route.releaseTarget,'3.0.14');
  assert.deepEqual(route.resume,resume);
  assert.equal(f.audit.reads.length,0);
  rejected(await f.call('open_studio_surface',{surface:'grid',resume}));
  rejected(await f.call('open_studio_surface',{surface:'reel',resume:{...resume,confirmed:true}}));
  f.intact();
});

test('plain screenplay PPF, empty selection and an unbound picture stay review-only',async()=>{
  const f=fixture();
  for (const files of [undefined,[],[{name:'proposal.png',base64:'unverified'}]]) {
    draft(await f.call('studio_validate_project',{...request,files}),files?.length||0);
    rejected(await f.call('studio_import_project',{...request,files}));
  }
  const bare=JSON.stringify({...source,assetRegistry:undefined});
  draft(await f.call('studio_validate_project',{...request,sourceText:bare}),0,bare);
  assert.equal(f.audit.fetches,0);
  f.intact(Array(3).fill('studio_import_project'));
});

test('selected Library file can be validated alone, including UTF-8 BOM, without weakening import',async()=>{
  for (const doc of [sourceText,'\uFEFF'+sourceText]) {
    const f=fixture({doc});
    const args={...verified,importPpfSha256:hash(doc)};
    draft(await f.call('studio_validate_project_files',args),0,doc);
    assert.equal(f.audit.fetches,1);
    rejected(await f.call('studio_import_project_files',args));
    rejected(await f.call('studio_validate_project_files',{...args,importPpfSha256:hash('wrong')}));
    rejected(await f.call('studio_validate_project_files',{...args,imageBundleFile:null}));
    f.intact(['studio_import_project_files']);
  }
});

test('source validation rejects stale, malformed and unscoped input without writes',async()=>{
  const f=fixture();
  for(const extra of [{expectedRevision:7},{userId:'reader-b'},{sourceText:'{}'},{files:null},
    {files:[{name:'x'}]},{files:[{name:'x',base64:'abc',approved:true}]},
    {sourceText:JSON.stringify({...source,sourceEvidence:{screenplay:{passages:[]}}})}]) {
    rejected(await f.call('studio_validate_project',{...request,...extra}));
  }
  for (const extra of [{currentPpfSha256:null},{expectedRevision:7},{sourceFile:{...file,download_url:'https://untrusted.invalid/f'}}]) {
    rejected(await f.call('studio_validate_project_files',{...verified,...extra}));
  }
  assert.equal(f.audit.fetches,0);
  f.intact();
  for(const at of [2,3]) {
    const race=fixture({changeAt:at});
    rejected(await race.call('studio_validate_project_files',verified));
    race.intact();
  }
  const moved=fixture({changeAt:2});
  rejected(await moved.call('studio_validate_project',request));
  moved.intact();
});

test('each synthetic account reads its own workspace only and sign-out blocks validation',async()=>{
  for(const identity of ['reader-a','reader-b']) {
    const f=fixture({identity,initial:null});
    draft(await f.call('studio_validate_project',{expectedRevision:0,sourceText}));
    assert.equal(f.audit.reads.length,2);
    f.intact();
  }
  const anon=fixture({identity:null});
  for (const [name,args] of [['studio_validate_project',request],['studio_validate_project_files',verified]]) {
    const result=await anon.call(name,args);
    assert.ok(!result.result?.structuredContent);
  }
  assert.equal(anon.audit.reads.length+anon.audit.fetches,0);
  anon.intact();
});

test('the packaged reader flags a filename conflict without choosing a destination',()=>{
  for (const fn of [previewPicture,describePlacement]) assert.ok(integrated.includes(fn.toString()));
  const group=indexScreenplay(source.sourceEvidence.screenplay.passages)[0];
  const link=proposeSourceLink(group,1,hash(sourceText),hash('fictional picture'));
  const view=describePlacement(group,1,'B02-MB03-S01.png',link);
  assert.equal(view.warning,true);
  assert.match(view.message,/B02 MB03.*action.*B02 MB04.*unassigned/);
  assert.equal(link.proposedDestination,null);
  assert.equal(link.status,'proposal-only');
});
