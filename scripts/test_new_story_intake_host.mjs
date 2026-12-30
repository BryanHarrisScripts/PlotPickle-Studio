import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.env.PLOTPICKLE_QA_ROOT||'dist/trial');
const load=p=>import(pathToFileURL(resolve(root,p)));
const {default:engine}=await load('runtime/studio.mjs');
const {default:panel}=await load('runtime/native/native-panel.mjs');
const {augmentNativePanel}=await load('runtime/native/wardrobe-native-overlay.mjs');
const {augmentIntegratedLearnPanel}=await load('runtime/native/integrated-learn-overlay.mjs');
const {createProductionNativeWorker}=await load('runtime/native/production-native-worker.mjs');
const worker=createProductionNativeWorker(engine,augmentIntegratedLearnPanel(augmentNativePanel(panel)));
const sha=x=>createHash('sha256').update(x).digest('hex');
const fixture=(id,title,revision=0)=>JSON.stringify({id,title,revision,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'scene-heading',text:'INT. ROOM - DAY',blockNumber:1,miniBlockNumber:1},{id:'p2',type:'action',text:'A lantern glows.',blockNumber:1,miniBlockNumber:2}]}}});
function bucket(){
 let n=1;const rows=new Map(),writes=[];
 return {rows,writes,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;
 const etag='etag-'+n++;rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k);writes.push('delete:'+k)}}};
}
const args=text=>({sourceText:text,confirmed:true,projectId:JSON.parse(text).id,sourceRevision:JSON.parse(text).revision,ppfSha256:sha(text)});
async function rpc(env,method,params={},uid='fictional-owner',origin){
 const response=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json',...(uid?{'oai-authenticated-user-id':uid}:{}),...(origin?{origin}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),env);
 const body=await response.json();return {status:response.status,body,result:body.result?.structuredContent,error:body.result?.content?.[0]?.text};
}
const call=(env,name,arguments_={},uid,origin)=>rpc(env,'tools/call',{name,arguments:arguments_},uid,origin);
const ok=r=>{assert.ok(r.result,JSON.stringify(r));return r.result};
const err=r=>{assert.ok(!r.result&&r.body.result?.isError,JSON.stringify(r));return r.error};
test('actual original engine keeps prior saved source and interrupted writer fence, independent draft still saves and reopens',async()=>{
 const {BUCKET,rows,writes}=bucket(),env={BUCKET};const prior=fixture('legacy-fixture','Old Lantern',1),draft=fixture('separate-fixture','New Lantern');
 ok(await call(env,'studio_save_source_only_project',{...args(prior),expectedRevision:0}));
 await BUCKET.put('studio-controls/v1/fictional-owner/write-lock.json',JSON.stringify({id:'stale-legacy',at:'2020-01-01T00:00:00.000Z',operation:'studio_save_source_only_project'}));
 const before=[...rows.entries()].map(([k,v])=>[k,{...v}]),writeStart=writes.length;
 const legacy=ok(await call(env,'studio_get_state'));assert.equal(legacy.writeStatus.status,'interrupted-write');
 assert.match(err(await call(env,'studio_save_source_only_project',{...args(draft),expectedRevision:legacy.revision})),/busy|interrupted write/i);
 const s=ok(await call(env,'studio_save_separate_story_intake',args(draft)));
 assert.equal(s.readbackVerified,true);assert.equal(s.activeProjectSwitched,false);
 const pin=(({projectId,sourceRevision,ppfSha256})=>({projectId,sourceRevision,ppfSha256}))(args(draft));
 assert.equal(ok(await call(env,'studio_list_separate_story_intakes')).stories.length,1);
 const selected=ok(await call(env,'studio_read_separate_story_intake',pin));
 assert.equal(selected.sourceText,draft);assert.equal(selected.workspace.unpagedPassages.length,2);
 assert.equal(ok(await call(env,'studio_get_state')).sourceDocument,prior);
 assert.equal(ok(await call(env,'studio_get_state')).writeStatus.status,'interrupted-write');
 assert.equal(ok(await call(env,'studio_list_projects')).projects.length,1);
 assert.equal(ok(await call(env,'studio_save_separate_story_intake',args(draft))).alreadySaved,true);
 assert.equal(ok(await call(env,'studio_list_separate_story_intakes',{},'other-owner')).stories.length,0);
 assert.match(err(await call(env,'studio_read_separate_story_intake',pin,'other-owner')),/not found/);
 for(const [k,v] of before)assert.deepEqual(rows.get(k),v);
 assert.deepEqual(writes.slice(writeStart).map(k=>k.startsWith('studio-isolated-intake/')),[true]);
});
test('native tools registered and template has single separate source path with explicit review-only wording',async()=>{
 const {BUCKET}=bucket(),env={BUCKET};
 const r=await rpc(env,'tools/list');const all=r.body.result.tools;
 for(const name of ['studio_list_separate_story_intakes','studio_read_separate_story_intake','studio_save_separate_story_intake','studio_edit_separate_story_section','studio_discard_separate_story_intake'])assert.equal(all.filter(x=>x.name===name).length,1);
 assert.equal(all.find(x=>x.name==='studio_save_separate_story_intake').inputSchema.properties.confirmed.const,true);
 const uri=all.find(x=>x.name==='open_studio_home')._meta.ui.resourceUri;
 const html=(await rpc(env,'resources/read',{uri})).body.result.contents[0].text;
 for(const str of ['Save separate new story','Open separate story','Refresh separate stories','Save draft for review','Approve exact saved revision','Selected separate story'])assert.ok(html.includes(str),str);
});

test('actual MCP worker edits and approves exact separate content under historical interrupted guard',async()=>{
 const {BUCKET,rows,writes}=bucket(),env={BUCKET};const prior=fixture('legacy-creative','Old Lantern',1),draft=fixture('new-creative','New Lantern');
 ok(await call(env,'studio_save_source_only_project',{...args(prior),expectedRevision:0}));
 await BUCKET.put('studio-controls/v1/fictional-owner/write-lock.json',JSON.stringify({id:'stale-legacy',at:'2020-01-01T00:00:00.000Z',operation:'studio_save_source_only_project'}));
 const before=[...rows.entries()].map(([k,v])=>[k,{...v}]),writeStart=writes.length;
 let state=ok(await call(env,'studio_save_separate_story_intake',args(draft)));
 const p=(({projectId,sourceRevision,ppfSha256})=>({projectId,sourceRevision,ppfSha256}))(args(draft));
 const op=(section,operation,content=null,reason=null)=>({...p,section,operation,operationId:crypto.randomUUID(),expectedWorkspaceRevision:state.creative.revision,expectedSectionRevision:state.creative.sections[section].revision,contentJson:operation==='stage'?JSON.stringify(content):null,contentSha256:operation==='stage'?null:state.creative.sections[section].contentSha256,reason,confirmed:true});
 const table={rows:[{locator:'Scene 1',change:'Make the lantern choice consequential.'}],evidenceIds:['p1','p2']};
 const staged=op('Treatment','stage',table);
 state=ok(await call(env,'studio_edit_separate_story_section',staged));assert.equal(state.creative.sections.Treatment.status,'draft');assert.equal(state.creative.sections.Treatment.approved,null);assert.equal(state.receipt.readbackVerified,true);
 assert.deepEqual(ok(await call(env,'studio_read_separate_story_intake',p)).creative.sections.Treatment.content,table);
 state=ok(await call(env,'studio_edit_separate_story_section',op('Treatment','approve')));assert.equal(state.creative.sections.Treatment.status,'approved');
 const profiles={profiles:[{id:'keeper',name:'Keeper',age:'54',description:'Keeper of the lantern.',backstory:'Returned after a storm.',relationships:'Friend of the ferryman.',motivation:'Keep the light visible.',voice:'Practical'}],evidenceIds:['p2']};
 state=ok(await call(env,'studio_edit_separate_story_section',op('Characters','stage',profiles)));
 state=ok(await call(env,'studio_edit_separate_story_section',op('Characters','approve')));
 state=ok(await call(env,'studio_edit_separate_story_section',op('Wardrobe','stage',{looks:[{characterId:'keeper',description:'Wool coat',variants:'Night',props:'Key'}],evidenceIds:['p2']})));
 const after=ok(await call(env,'studio_get_state'));assert.equal(after.sourceDocument,prior);assert.equal(after.writeStatus.status,'interrupted-write');assert.equal(state.sourceText,draft);
 assert.equal(ok(await call(env,'studio_list_projects')).projects.length,1);assert.equal(ok(await call(env,'studio_list_separate_story_intakes')).stories.length,1);
 assert.match(err(await call(env,'studio_edit_separate_story_section',op('Wardrobe','approve'), 'other-owner')),/not found/);
 for(const [k,v] of before)assert.deepEqual(rows.get(k),v);
 assert.ok(writes.slice(writeStart).every(k=>k.startsWith('studio-isolated-intake/')));
});
