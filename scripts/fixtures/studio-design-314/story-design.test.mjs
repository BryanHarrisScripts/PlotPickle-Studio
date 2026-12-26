import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import app from './runtime/studio.mjs';
import nativePanel from './runtime/native/native-panel.mjs';
import {createProductionNativeWorker} from './runtime/native/production-native-worker.mjs';
import {augmentNativePanel} from './runtime/native/wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './runtime/native/integrated-learn-overlay.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const fixture=(id,title,revision=0)=>JSON.stringify({id,title,revision,foundations:{logline:'Explicit source logline'},assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'action',text:'A desk lamp glows.',blockNumber:1,miniBlockNumber:2}]}}});
function bucket(){
 let n=1;const rows=new Map(),writes=[];
 return {rows,writes,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){const old=rows.get(k),guard=opt.onlyIf;
 if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;
 const etag='etag-'+n++;rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k)}}};
}
const worker=createProductionNativeWorker(app,augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)));
const src=fixture('fictional-design','Fictional Study'),other=fixture('fictional-other','Other Fictional Study');
const pin=(s,expectedRevision)=>({projectId:JSON.parse(s).id,sourceRevision:JSON.parse(s).revision,ppfSha256:sha(s),expectedRevision});
const art=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGMQ4WIV4WIFAAEaAEcQ++koAAAAAElFTkSuQmCC','base64');
test('exact Story and Lookbook save, same Pitch values, account/source isolate, no automatic source changes or generation',async()=>{
 const {BUCKET,rows,writes}=bucket();
 const rpc=async(name,arguments_={},uid='fictional-owner')=>{const response=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:arguments_}})}),{BUCKET});return (await response.json()).result;};
 const ok=async(n,a,u)=>{const r=await rpc(n,a,u);assert.ok(r?.structuredContent&&!r.isError,JSON.stringify(r));return r.structuredContent;};
 const fail=async(n,a,u)=>{const r=await rpc(n,a,u);assert.ok(r?.isError,JSON.stringify(r));};
 const read=async(s,v,includeReferences=false,u)=>ok('studio_native_read_story_design',{...pin(s,v),includeReferences},u);
 const save=async(s,v,section,values,confirmed=true,u)=>ok('studio_native_save_story_design',{...pin(s,v),section,values,confirmed},u);
 const first=await ok('studio_save_source_only_project',{...pin(src,0),sourceText:src,confirmed:true});
 const initial=await read(src,1);
 assert.equal(initial.story.title,'Fictional Study');assert.equal(initial.story.logline,'Explicit source logline');
 assert.equal(initial.story.hook,'');assert.equal(initial.stored,false);assert.equal(initial.referenceInventory,null);
 const story={title:'Studio Presentation',logline:'An exact creator statement.',hook:'Unusual light',tone:'Quiet suspense',comps:'None chosen',targetAudience:'Short film viewers',whyNow:'A present concern'};
 let count=writes.length;
 await fail('studio_native_save_story_design',{...pin(src,1),section:'story',values:story,confirmed:false});assert.equal(writes.length,count+1); // lock acquisition and release only
 const saved=await save(src,1,'story',story);assert.equal(saved.source.title,'Fictional Study');assert.equal(saved.source.studioRevision,2);assert.deepEqual(saved.story,story);assert.equal(saved.receipt.nativePpfModified,false);
 const pitch=await read(src,2);assert.deepEqual(pitch.story,story);assert.equal(pitch.source.sourceRevision,0);
 const raw=await ok('studio_get_state',{});assert.equal(raw.sourceDocument,src);assert.deepEqual(raw.timeline,first.state.timeline);
 await fail('studio_native_read_story_design',pin(src,1));
 await fail('studio_native_read_story_design',pin(src,2),'fictional-other-account');
 const one=await ok('studio_register_first_image_draft',{...pin(src,2),block:1,miniBlock:2,shot:1,passageIds:['p1'],sha256:sha(art),mime:'image/png',base64:art.toString('base64'),label:'Synthetic original',confirmed:true});
 const current=await read(src,3,true);assert.equal(current.eligibleReferences.length,1);assert.equal(current.eligibleReferences[0].id,'shot:26');assert.equal(current.eligibleReferences[0].sha256,sha(art));
 assert.equal(current.eligibleReferences[0].creatorApproved,false);
 const lookbook={palette:'Amber and grey',lighting:'Soft desk lamp',camera:'Static medium shot',notes:'Fictional reference only',references:[{id:'shot:26',sha256:sha(art)}]};
 await fail('studio_native_save_story_design',{...pin(src,3),section:'lookbook',values:{...lookbook,references:[{id:'shot:26',sha256:'f'.repeat(64)}]},confirmed:true});
 const looked=await save(src,3,'lookbook',lookbook);
 assert.deepEqual(looked.lookbook,lookbook);assert.deepEqual(looked.story,story);assert.equal(looked.source.studioRevision,4);
 const reopened=await read(src,4,true);assert.deepEqual(reopened.lookbook,lookbook);assert.equal(reopened.staleReferences.length,0);
 const final=await ok('studio_get_state');assert.equal(final.sourceDocument,src);assert.deepEqual(final.timeline,raw.timeline);assert.deepEqual(final.reviews,raw.reviews);assert.equal(final.shots[0].sha256,sha(art));
 // Same account switching project preserves exact old design in catalogue; another account cannot load it.
 const otherSaved=await ok('studio_save_source_only_project',{...pin(other,4),sourceText:other,confirmed:true});
 const otherRead=await read(other,5);assert.equal(otherRead.story.title,'Other Fictional Study');assert.equal(otherRead.stored,false);
 const back=await ok('studio_save_source_only_project',{...pin(src,5),sourceText:src,confirmed:true});
 assert.deepEqual((await read(src,6,true)).story,story);assert.deepEqual((await read(src,6,true)).lookbook,lookbook);
 const account2=await ok('studio_save_source_only_project',{...pin(src,0),sourceText:src,confirmed:true},'fictional-other-account');
 assert.equal((await read(src,1,true,'fictional-other-account')).stored,false);
 // Tampering original stored media should make the selected reference stale, never eligible.
 const key=[...rows.keys()].find(k=>k.includes('fictional-owner/media/'+sha(art)));
 const stored=JSON.parse(rows.get(key).text);stored.dataUrl='data:image/png;base64,AAAA';rows.get(key).text=JSON.stringify(stored);
 const stale=await read(src,6,true);assert.equal(stale.eligibleReferences.length,0);assert.equal(stale.staleReferences.length,1);assert.equal(stale.unavailableReferences.length,1);
 await fail('studio_native_save_story_design',{...pin(src,6),section:'lookbook',values:lookbook,confirmed:true});
});

