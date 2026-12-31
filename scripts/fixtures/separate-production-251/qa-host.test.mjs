import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {resolve,join} from 'node:path';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {pathToFileURL} from 'node:url';
import {createPrivateSeparateProductionQaWorker,privateProductionBucket} from '../../../web-components/native-studio/separate-production-qa-host.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const enginePath=process.env.PLOTPICKLE_251_ENGINE;
assert.ok(enginePath,'Set PLOTPICKLE_251_ENGINE to exact local verified 3.1.35 engine path');
const load=p=>import(pathToFileURL(resolve(enginePath,'..',p)));
const {default:engine}=await import(pathToFileURL(resolve(enginePath)));
const {default:nativePanel}=await load('native/native-panel.mjs');
const {augmentNativePanel}=await load('native/wardrobe-native-overlay.mjs');
const {augmentIntegratedLearnPanel}=await load('native/integrated-learn-overlay.mjs');
const {createProductionNativeWorker}=await load('native/production-native-worker.mjs');
const worker=createProductionNativeWorker(engine,augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)));
const uid='fictional-owner';
const fixture=(id,revision,text)=>JSON.stringify({id,title:'Fictional '+id,revision,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:[{id:'p1',type:'scene-heading',text:'INT. FICTIONAL ROOM - DAY',blockNumber:1,miniBlockNumber:1},{id:'p2',type:'action',text,blockNumber:1,miniBlockNumber:1}]}},structure:{blocks:[{number:1,title:'Fictional block',miniBlocks:[{number:1,title:'Fictional scene'}]}]}});
const pin=sourceText=>({projectId:JSON.parse(sourceText).id,sourceRevision:JSON.parse(sourceText).revision,ppfSha256:sha(sourceText)});
function storage(){
 let n=0;const rows=new Map(),writes=[];const injected={failReady:false,beforeStateWrite:null};
 const bucket={
  async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},
  async put(k,text,opt={}){if(injected.beforeStateWrite&&k.startsWith('studio-separate-production-qa/v1/')&&k.endsWith('/third-bell.json')){const hook=injected.beforeStateWrite;injected.beforeStateWrite=null;await hook();}const old=rows.get(k),guard=opt.onlyIf;if(injected.failReady&&k.endsWith('/binding.json')&&JSON.parse(text).state==='ready')return null;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+(++n);rows.set(k,{etag,text});writes.push({op:'put',k});return {etag}},
  async delete(k){rows.delete(k);writes.push({op:'delete',k})},
  async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}}
 };
 return {bucket,rows,writes,injected};
}
const rpc=async(bucket,name,args={},user=uid)=>{
 const r=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),{BUCKET:bucket});
 const body=await r.json(),result=body?.result;
 if(result?.isError||!result?.structuredContent)throw Error(result?.content?.[0]?.text??'Fixture RPC failed');
 return result.structuredContent;
};
function chunk(tag,data){const type=Buffer.from(tag),size=Buffer.alloc(4),crc=Buffer.alloc(4);size.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([size,type,data,crc]);}
function image(){const h=Buffer.alloc(13);h.writeUInt32BE(2);h.writeUInt32BE(1,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(Buffer.from([0,20,10,5,20,10,5]))),chunk('IEND',Buffer.alloc(0))]);}

// Actual canonical Python importer, not a hand-authored PPF source projection.
// Only synthetic text is used; temporary files are removed after conversion.
const fountainHeader=['Title: Fictional fictional-film','Credit: Written by','Author: Fictional Writer','Draft date: 31 December 2026','Notes: Synthetic title-page notes are retained in approved Fountain, never screenplay body.'].join('\n');
const longAction='A fictional lantern glows & a shade tilts <gently>.\n'+('The lantern reveals an ordinary wooden frame. '.repeat(21)).trim();
const approvedFountain=fountainHeader+'\n\nFADE IN:\n\nINT. FICTIONAL ROOM - DAY\n\n'+longAction+'\n\nKEEPER\n(quietly)\nIt shines.\n\nCUT TO BLACK.';
const typed=[['Transition','FADE IN:'],['Scene Heading','INT. FICTIONAL ROOM - DAY'],['Action',longAction],['Character','KEEPER'],['Parenthetical','(quietly)'],['Dialogue','It shines.'],['Transition','CUT TO BLACK.']];
const titles=['Fictional fictional-film','Written by','Fictional Writer','Draft 03 - approved screenplay candidate','December 31, 2026'];
const exporter=`import xml.etree.ElementTree as ET,json,sys
data=json.loads(sys.argv[1])
root=ET.Element("FinalDraft",DocumentType="Script",Template="No",Version="1")
body=ET.SubElement(root,"Content")
for kind,text in data["typed"]:
 p=ET.SubElement(body,"Paragraph",Type=kind); ET.SubElement(p,"Text").text=text
title=ET.SubElement(ET.SubElement(root,"TitlePage"),"Content")
for text in data["titles"]:
 p=ET.SubElement(title,"Paragraph",Type="General",Alignment="Center"); ET.SubElement(p,"Text").text=text
ET.indent(root,space="  ")
ET.ElementTree(root).write(sys.argv[2],encoding="UTF-8",xml_declaration=True)
`;
const python=(args)=>{const windows=process.platform==='win32',command=process.env.PLOTPICKLE_PYTHON??(windows?'py':'python3'),prefix=!process.env.PLOTPICKLE_PYTHON&&windows?['-3.14']:[];const r=spawnSync(command,[...prefix,...args],{encoding:'utf8',maxBuffer:2*1024*1024});assert.equal(r.status,0,r.stderr||String(r.error));return r.stdout;};
const canonicalFixture=(()=>{
 const dir=mkdtempSync(join(tmpdir(),'pp251-fictional-fdx-'));
 try{
  const source=join(dir,'fixture.fdx'),out=join(dir,'imported');
  python(['-c',exporter,JSON.stringify({typed,titles}),source]);
  const workflow=fileURLToPath(new URL('../../../skills/read-plotpickle-project/scripts/story-workflow.py',import.meta.url));
  python([workflow,'import-fdx','--file',source,'--title',titles[0],'--out',out]);
  const ppf=JSON.parse(readFileSync(join(out,'project.ppf.json'),'utf8'));
  ppf.id='fictional-film';ppf.revision=1;
  const fdxText=readFileSync(source,'utf8');
  assert.equal(ppf.assetRegistry.extensions.storyWorkflow.sourceDocument.sha256,sha(fdxText));
  assert.equal(ppf.assetRegistry.extensions.storyWorkflow.sourceDocument.paragraphs.length,typed.length);
  assert.ok(ppf.sourceEvidence.screenplay.passages.length>typed.length,'long original paragraph split by canonical importer');
  return {sourceText:JSON.stringify(ppf),fdxText};
 }finally{rmSync(dir,{recursive:true,force:true});}
})();

const qaOrigin='https://fixture.invalid',qaProjectId='fictional-film';
const proofPrefix='studio-separate-production-qa/v1/'+uid+'/'+sha(qaProjectId)+'/';
const host=createPrivateSeparateProductionQaWorker(worker,{qaOwnerId:uid,qaProjectId,qaOrigin});
async function qa(storage,name,args,{user=uid,enabled=true,url=qaOrigin+'/mcp'}={}){
 const r=await host.fetch(new Request(url,{method:'POST',headers:{'content-type':'application/json',...(user?{'oai-authenticated-user-id':user}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),{BUCKET:storage.bucket,...(enabled?{PLOTPICKLE_SEPARATE_PRODUCTION_QA:'1'}:{})});
 const body=await r.json(),result=body.result;
 if(result?.isError||!result?.structuredContent)throw Error(result?.content?.[0]?.text??'QA host rejected');
 return result.structuredContent;
}
async function prepare(){
 const st=storage(),{bucket,rows,writes}=st;
 const legacy=fixture('fictional-legacy',0,'An old lantern stays untouched.');
 const original=fixture(qaProjectId,0,'A fictional lantern is dark.');
 const accepted=canonicalFixture.sourceText,acceptedFdxText=canonicalFixture.fdxText;
 const other=fixture('fictional-other',0,'A separate lantern remains untouched.');
 await rpc(bucket,'studio_save_source_only_project',{...pin(legacy),sourceText:legacy,expectedRevision:0,confirmed:true});
 await bucket.put('studio-controls/v1/'+uid+'/write-lock.json',JSON.stringify({id:'stale-legacy',at:'2020-01-01T00:00:00Z',operation:'studio_save_source_only_project'}));
 await rpc(bucket,'studio_save_separate_story_intake',{...pin(original),sourceText:original,confirmed:true});
 await rpc(bucket,'studio_save_separate_story_intake',{...pin(other),sourceText:other,confirmed:true});
 const originalPin=pin(original),acceptedPin=pin(accepted);
 let record=await rpc(bucket,'studio_read_separate_story_intake',originalPin);
 const content={text:approvedFountain,evidenceIds:['p1','p2']};
 const op=(operation)=>({...originalPin,section:'Screenplay',operation,operationId:randomUUID(),expectedWorkspaceRevision:record.creative.revision,expectedSectionRevision:record.creative.sections.Screenplay.revision,contentJson:operation==='stage'?JSON.stringify(content):null,contentSha256:operation==='stage'?null:record.creative.sections.Screenplay.contentSha256,reason:null,confirmed:true});
 record=await rpc(bucket,'studio_edit_separate_story_section',op('stage'));
 record=await rpc(bucket,'studio_edit_separate_story_section',op('approve'));
 const originalRows=[...rows].map(([k,v])=>[k,JSON.stringify(v)]),writeStart=writes.length;
 const accept={originalPin,acceptedPin,acceptedSourceText:accepted,acceptedFdxText,expectedWorkspaceRevision:record.creative.revision,confirmed:true};
 const call=(engineTool,engineArguments={},over={})=>qa(st,'qa_call_separate_production',{acceptedPin,expectedScreenplayRevision:record.creative.sections.Screenplay.revision,expectedScreenplaySha256:record.creative.sections.Screenplay.contentSha256,engineTool,engineArguments},over);
 const preserved=()=>{for(const [k,v] of originalRows)assert.equal(JSON.stringify(rows.get(k)),v,k);assert.ok(writes.slice(writeStart).every(w=>w.k.startsWith(proofPrefix)));};
 return {st,legacy,accepted,original,other,originalPin,acceptedPin,accept,call,record,preserved};
}
test('private Worker authentication, explicit production binding, conditional replay, one synthetic original and 24fps lane; no legacy fallback',async()=>{
 const r=await prepare(),{st,accepted,legacy,original,other,originalPin,acceptedPin,accept,call,preserved}=r;
 const n=st.writes.length;
 for(const option of [{user:null},{user:'fictional-other-owner'},{enabled:false},{url:'https://other.invalid/mcp'}])await assert.rejects(qa(st,'qa_accept_separate_production',accept,option),/authentication/);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,confirmed:false}),/acceptance required/);
 const {acceptedFdxText:omittedFdx,...withoutFdx}=accept;
 await assert.rejects(qa(st,'qa_accept_separate_production',withoutFdx),/acceptance required/);
 const wrongHash=JSON.parse(accepted);wrongHash.assetRegistry.extensions.storyWorkflow.sourceDocument.sha256='0'.repeat(64);const wrongHashText=JSON.stringify(wrongHash);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(wrongHashText),acceptedSourceText:wrongHashText}),/FDX source evidence/);
 const changed=JSON.parse(accepted);changed.sourceEvidence.screenplay.passages[0].text='Unapproved invented scene.';const changedText=JSON.stringify(changed);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(changedText),acceptedSourceText:changedText}),/paragraph|mapping|passage/i);
 const reordered=JSON.parse(accepted);[reordered.assetRegistry.extensions.storyWorkflow.sourceDocument.paragraphs[0],reordered.assetRegistry.extensions.storyWorkflow.sourceDocument.paragraphs[1]]=[reordered.assetRegistry.extensions.storyWorkflow.sourceDocument.paragraphs[1],reordered.assetRegistry.extensions.storyWorkflow.sourceDocument.paragraphs[0]];const reorderedText=JSON.stringify(reordered);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(reorderedText),acceptedSourceText:reorderedText}),/paragraph|mapping|passage/i);
 const wrongType=JSON.parse(accepted);wrongType.sourceEvidence.screenplay.passages[0].type='action';const wrongTypeText=JSON.stringify(wrongType);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(wrongTypeText),acceptedSourceText:wrongTypeText}),/paragraph|mapping|passage/i);
 const wrongPart=JSON.parse(accepted);wrongPart.assetRegistry.extensions.storyWorkflow.paragraphMapping.find(x=>x.part===2).part=3;const wrongPartText=JSON.stringify(wrongPart);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(wrongPartText),acceptedSourceText:wrongPartText}),/paragraph|mapping|passage/i);
 const missing=JSON.parse(accepted);missing.sourceEvidence.screenplay.passages.pop();missing.sourceEvidence.screenplay.storedPassageCount--;missing.sourceEvidence.screenplay.totalPassageCount--;const missingText=JSON.stringify(missing);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(missingText),acceptedSourceText:missingText}),/paragraph|mapping|passage/i);
 const extra=accept.acceptedFdxText.replace('<Paragraph Type="Transition">','<Paragraph Type="Action"><Text>Unapproved extra text</Text></Paragraph><Paragraph Type="Transition">');
 const claimed=JSON.parse(accepted);claimed.assetRegistry.extensions.storyWorkflow.sourceDocument.sha256=sha(extra);const claimedText=JSON.stringify(claimed);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(claimedText),acceptedSourceText:claimedText,acceptedFdxText:extra}),/FDX body paragraphs differ/);
 const typedFdx=accept.acceptedFdxText.replace('<Paragraph Type="Transition">','<Paragraph Type="Action">');
 const typedClaim=JSON.parse(accepted);typedClaim.assetRegistry.extensions.storyWorkflow.sourceDocument.sha256=sha(typedFdx);const typedClaimText=JSON.stringify(typedClaim);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedPin:pin(typedClaimText),acceptedSourceText:typedClaimText,acceptedFdxText:typedFdx}),/FDX body paragraphs differ/);
 const wrongDate=accept.acceptedFdxText.replace('December 31, 2026','December 30, 2026');
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,acceptedFdxText:wrongDate}),/title page metadata/);
 await assert.rejects(qa(st,'qa_accept_separate_production',{...accept,originalPin:pin(other)}),/acceptance required/);
 await assert.rejects(call('studio_get_state'),/ready QA/);
 assert.equal(st.writes.length,n);
 const opened=await qa(st,'qa_accept_separate_production',accept);assert.equal(opened.alreadyAccepted,false);assert.equal(opened.productionApproved,false);assert.equal(opened.representation.approvedTextSha256,sha(approvedFountain));assert.equal(opened.representation.fdxSha256,sha(canonicalFixture.fdxText));assert.equal(opened.representation.bodyParagraphCount,typed.length);assert.equal(opened.representation.titlePageLines,5);
 const afterAccept=st.writes.length;assert.equal((await qa(st,'qa_accept_separate_production',accept)).alreadyAccepted,true);assert.equal(st.writes.length,afterAccept);
 let state=await call('studio_get_state');assert.equal(state.sourceDocument,accepted);assert.equal(state.timeline.fps,24);assert.equal(state.shots.length,0);
 await assert.rejects(qa(st,'qa_call_separate_production',{acceptedPin:{...acceptedPin,sourceRevision:0},expectedScreenplayRevision:r.record.creative.sections.Screenplay.revision,expectedScreenplaySha256:r.record.creative.sections.Screenplay.contentSha256,engineTool:'studio_get_state',engineArguments:{}}),/ready QA/);
 await assert.rejects(call('studio_prepare_image_job'),/unauthorized/);
 const bytes=image(),sha256=sha(bytes),scene=JSON.parse(accepted).sourceEvidence.screenplay.passages.find(x=>x.type==='scene-heading'),block=scene.blockNumber,miniBlock=scene.miniBlockNumber,engineShot=(block-1)*100+(miniBlock-1)*25+1;
 const args={...acceptedPin,expectedRevision:state.revision,block,miniBlock,shot:1,passageIds:[scene.id],sha256,mime:'image/png',base64:bytes.toString('base64'),label:'Fictional original',confirmed:true};
 await assert.rejects(call('studio_register_first_image_draft',{...args,confirmed:false}),/confirmation required/);
 const concurrent=await Promise.allSettled([call('studio_register_first_image_draft',args),call('studio_register_first_image_draft',args)]);
 const succeeded=concurrent.filter(x=>x.status==='fulfilled');assert.equal(succeeded.length,1);assert.equal(concurrent.filter(x=>x.status==='rejected').length,1);
 const img=succeeded[0].value;assert.equal(img.record.sha256,sha256);
 state=await call('studio_get_state');assert.equal(state.shots.length,1);assert.equal(state.shots[0].humanApprovalVerified,false);assert.notEqual(state.shots[0].locked,true);assert.equal(state.timeline.tracks.video.length,0);
 const afterImage=st.writes.length;
 await assert.rejects(call('studio_register_first_image_draft',args),/current revision/);
 await assert.rejects(call('studio_register_first_image_draft',{...args,expectedRevision:state.revision}),/already registered/);
 assert.equal(st.writes.length,afterImage);
 const assembly={...acceptedPin,expectedRevision:state.revision,block,clips:[{engineShot,sha256,durationFrames:72}],confirmed:true};
 const preflight=await call('studio_check_block_picture',{...acceptedPin,expectedRevision:state.revision,block});
 assert.ok(preflight.candidates.some(c=>c.engineShot===engineShot&&c.eligible===false));
 await assert.rejects(call('studio_assemble_block_picture',assembly));assert.equal((await call('studio_get_state')).timeline.tracks.video.length,0);
 await call('studio_native_set_image_lock',{...acceptedPin,block,miniBlock,shot:1,expectedRevision:state.revision,mediaSha256:sha256,operation:'approve-lock',reason:'',confirmed:true});
 state=await call('studio_get_state');await call('studio_assemble_block_picture',{...assembly,expectedRevision:state.revision});
 // Every request reopens the persisted binding + existing engine state independently.
 state=await call('studio_get_state');assert.equal(state.timeline.totalFrames,72);assert.equal(state.timeline.tracks.video.length,1);assert.equal(state.timeline.tracks.video[0].sha256,sha256);assert.equal(state.timeline.tracks.video[0].durationFrames,72);assert.ok(!state.timeline.render);
 const originalBytes=await call('studio_read_first_image_draft',{...acceptedPin,expectedRevision:state.revision,id:img.record.id});
 assert.equal(originalBytes.readbackVerified,true);assert.equal(originalBytes.dataUrl,'data:image/png;base64,'+bytes.toString('base64'));
 const plan=await call('studio_prepare_render');assert.equal(plan.plan.fps,24);assert.equal(plan.plan.totalFrames,72);assert.equal(plan.plan.ppfSha256,acceptedPin.ppfSha256);assert.equal(plan.plan.tracks.video[0].sha256,sha256);
 preserved();
 assert.equal((await rpc(st.bucket,'studio_get_state')).sourceDocument,legacy);
 assert.equal((await rpc(st.bucket,'studio_read_separate_story_intake',originalPin)).sourceText,original);
 assert.equal((await rpc(st.bucket,'studio_read_separate_story_intake',pin(other))).sourceText,other);
 const scoped=await privateProductionBucket(st.bucket,uid,qaProjectId);
 assert.throws(()=>scoped.get('studio/v1/fictional-other-owner/third-bell.json'),/Unexpected engine storage/);
 await assert.rejects(scoped.list({prefix:''}),/Unscoped/);
 const next=await rpc(st.bucket,'studio_read_separate_story_intake',originalPin);
 await rpc(st.bucket,'studio_edit_separate_story_section',{...originalPin,section:'Screenplay',operation:'needs-work',operationId:randomUUID(),expectedWorkspaceRevision:next.creative.revision,expectedSectionRevision:next.creative.sections.Screenplay.revision,contentJson:null,contentSha256:next.creative.sections.Screenplay.contentSha256,reason:'Fictional later revision',confirmed:true});
 const stale=st.writes.length;await assert.rejects(call('studio_get_state'),/stale/);assert.equal(st.writes.length,stale);
});
test('conditional finalization conflict leaves pending QA state; no implicit retry, further writes or legacy changes',async()=>{
 const r=await prepare();r.st.injected.failReady=true;
 await assert.rejects(qa(r.st,'qa_accept_separate_production',r.accept),/finalization changed/);
 const binding=JSON.parse(r.st.rows.get(proofPrefix+'binding.json').text);assert.equal(binding.state,'pending');
 const count=r.st.writes.length;
 await assert.rejects(qa(r.st,'qa_accept_separate_production',r.accept),/initialization unresolved/);
 await assert.rejects(r.call('studio_get_state'),/ready QA/);
 assert.equal(r.st.writes.length,count);r.preserved();
});
test('concurrent acceptance CAS permits one import and requires exact ready replay',async()=>{
 const r=await prepare();
 const outcomes=await Promise.allSettled([qa(r.st,'qa_accept_separate_production',r.accept),qa(r.st,'qa_accept_separate_production',r.accept)]);
 assert.equal(outcomes.filter(x=>x.status==='fulfilled'&&!x.value.alreadyAccepted).length,1);
 const ready=JSON.parse(r.st.rows.get(proofPrefix+'binding.json').text);assert.equal(ready.state,'ready');
 assert.equal(r.st.writes.filter(x=>x.k===proofPrefix+'binding.json').length,2,'one pending and one matching ready write');
 const count=r.st.writes.length;assert.equal((await qa(r.st,'qa_accept_separate_production',r.accept)).alreadyAccepted,true);assert.equal(r.st.writes.length,count);
 r.preserved();
});

test('namespace list forwards bounded R2 cursor/options and never exposes keys outside configured prefix',async()=>{
 const prefix=proofPrefix+'engine/',request={prefix:'studio/v1/'+uid+'/',cursor:'opaque-fixture-cursor',limit:1};
 let observed;
 const bucket={async list(options){observed=options;return {objects:[{key:prefix+request.prefix+'fixture.json'}],truncated:true,cursor:'next-fixture'};}};
 const scoped=await privateProductionBucket(bucket,uid,qaProjectId),result=await scoped.list(request);
 assert.deepEqual(observed,{...request,prefix:prefix+request.prefix});
 assert.deepEqual(result,{objects:[{key:request.prefix+'fixture.json'}],truncated:true,cursor:'next-fixture'});
 bucket.list=async()=>({objects:[{key:'studio/v1/'+uid+'/legacy.json'}]});
 await assert.rejects(scoped.list(request),/Unexpected engine list result/);
});

test('creative revision race during isolated engine write fails closed, does not claim success or mutate legacy',async()=>{
 const r=await prepare(),{st,accept,acceptedPin,originalPin,call}=r;
 await qa(st,'qa_accept_separate_production',accept);
 const state=await call('studio_get_state'),bytes=image(),sha256=sha(bytes),scene=JSON.parse(r.accepted).sourceEvidence.screenplay.passages.find(x=>x.type==='scene-heading');
 const oldOutside=[...st.rows].filter(([k])=>!k.startsWith(proofPrefix)&&!k.startsWith('studio-isolated-intake/v1/'+uid+'/'+sha(originalPin.projectId))).map(([k,v])=>[k,JSON.stringify(v)]);
 st.injected.beforeStateWrite=async()=>{
  const next=await rpc(st.bucket,'studio_read_separate_story_intake',originalPin);
  await rpc(st.bucket,'studio_edit_separate_story_section',{...originalPin,section:'Screenplay',operation:'needs-work',operationId:randomUUID(),expectedWorkspaceRevision:next.creative.revision,expectedSectionRevision:next.creative.sections.Screenplay.revision,contentJson:null,contentSha256:next.creative.sections.Screenplay.contentSha256,reason:'Fictional concurrent change',confirmed:true});
 };
 const imageArgs={...acceptedPin,expectedRevision:state.revision,block:scene.blockNumber,miniBlock:scene.miniBlockNumber,shot:1,passageIds:[scene.id],sha256,mime:'image/png',base64:bytes.toString('base64'),label:'Fictional concurrent original',confirmed:true};
 await assert.rejects(call('studio_register_first_image_draft',imageArgs),/workspace|stale/);
 // R2 has no cross-record atomic transaction. The old accepted isolated engine
 // can have committed before the creative record changed. No successful result
 // is exposed, later calls fail closed, and no legacy/other story data changes.
 for(const [k,v] of oldOutside)assert.equal(JSON.stringify(st.rows.get(k)),v,k);
 const stateKey=[...st.rows.keys()].find(k=>k.startsWith(proofPrefix)&&k.endsWith('/third-bell.json'));
 assert.equal(JSON.parse(st.rows.get(stateKey).text).shots.length,1,'isolated old-source write is not rolled back across records');
 const n=st.writes.length;await assert.rejects(call('studio_get_state'),/stale/);assert.equal(st.writes.length,n);
});

test('unrelated World note approval changes workspace revision, not immutable accepted screenplay identity or readback',async()=>{
 const r=await prepare(),{st,accept,call,originalPin,accepted}=r;
 const first=await qa(st,'qa_accept_separate_production',accept);
 let w=await rpc(st.bucket,'studio_read_separate_story_intake',originalPin);
 const screenplay=w.creative.sections.Screenplay;
 const oldOther=[...st.rows].filter(([k])=>!k.startsWith(proofPrefix)&&!k.startsWith('studio-isolated-intake/v1/'+uid+'/'+sha(originalPin.projectId))).map(([k,v])=>[k,JSON.stringify(v)]);
 const op=(operation)=>({...originalPin,section:'World',operation,operationId:randomUUID(),expectedWorkspaceRevision:w.creative.revision,expectedSectionRevision:w.creative.sections.World.revision,contentJson:operation==='stage'?JSON.stringify({text:'Fictional approved room design, screenplay unchanged.',evidenceIds:['p1']}):null,contentSha256:operation==='stage'?null:w.creative.sections.World.contentSha256,reason:null,confirmed:true});
 w=await rpc(st.bucket,'studio_edit_separate_story_section',op('stage'));
 w=await rpc(st.bucket,'studio_edit_separate_story_section',op('approve'));
 assert.equal(w.creative.revision,accept.expectedWorkspaceRevision+2);
 assert.deepEqual(w.creative.sections.Screenplay,screenplay);
 const n=st.writes.length;
 const state=await call('studio_get_state');assert.equal(state.sourceDocument,accepted);
 // Exact acceptance replay with original or newer workspace revision is a read.
 for(const rev of [accept.expectedWorkspaceRevision,w.creative.revision]){
  const replay=await qa(st,'qa_accept_separate_production',{...accept,expectedWorkspaceRevision:rev});
  assert.equal(replay.alreadyAccepted,true);assert.equal(replay.acceptedWorkspaceRevision,first.acceptedWorkspaceRevision);assert.equal(replay.screenplayRevision,screenplay.revision);
 }
 assert.equal(st.writes.length,n);for(const [k,v] of oldOther)assert.equal(JSON.stringify(st.rows.get(k)),v,k);
});
