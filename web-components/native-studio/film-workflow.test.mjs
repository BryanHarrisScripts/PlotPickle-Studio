import test from 'node:test';
import assert from 'node:assert/strict';
import {Script,runInNewContext} from 'node:vm';
import panel from './native-panel.mjs';
const pin={projectId:'fictional',ppfSha256:'a'.repeat(64),sourceRevision:0,studioRevision:9};
const source={projectId:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:0,block:1,studioRevision:9};
test('native audio import passes globally unique engine shot and immutable source pin, accepts MB02 26/27',async()=>{
 const a=panel.indexOf('function gb(e)'),b=panel.indexOf('function bb(e)',a),calls=[];
 const sha='b'.repeat(64),asset={id:'audio',projectId:pin.projectId,ppfSha256:pin.ppfSha256,sha256:sha,mime:'audio/wav',bytes:3,shot:26};
 const host={callServerTool:async q=>{calls.push(q);return q.name==='studio_import_audio'?{structuredContent:{receipt:{readbackVerified:true,nativePpfModified:false,locked:false},asset:{...asset,shot:q.arguments.shot}}}:{structuredContent:{readbackVerified:true,asset:{...asset},dataUrl:'data:audio/wav;base64,AQID'}}}};
 const adapter=runInNewContext('('+panel.slice(a,b)+')',{Uint8Array,atob,fb:async()=>sha,Mh:()=>null})(host);
 for(const shot of [26,27]){
  await adapter.importAudio(pin,{storageVerified:true,engineShot:shot},{sha256:sha,shot:1,expectedRevision:1,ppfSha256:'wrong'},{confirmed:true});
  assert.equal(calls.at(-2).arguments.shot,shot);assert.equal(calls.at(-2).arguments.expectedRevision,9);assert.equal(calls.at(-2).arguments.ppfSha256,pin.ppfSha256);
 }
 for(const shot of [0,2401,26.5])await assert.rejects(adapter.importAudio(pin,{storageVerified:true,engineShot:shot},{sha256:sha},{confirmed:true}),/exact source shot/);
 assert.equal(calls.length,4);
});
test('native append client requires explicit confirmation, correct selected eligible next still and readback',async()=>{
 const a=panel.indexOf('function hb(e)'),b=panel.indexOf('function pb(e',a),calls=[];
 const host={callServerTool:async q=>{calls.push(q);return {structuredContent:{source:{...source,studioRevision:10},receipt:{readbackVerified:true,nativePpfModified:false,approvalsPreserved:true,existingMediaPreserved:true,editorialDraftOnly:true,priorPictureFramesPreserved:162,appendedFrames:72},timeline:{tracks:{video:[{}, {}, {}]}}}}}};
 const adapter=runInNewContext('('+panel.slice(a,b)+')')(host);
 const check={source,existingPicturePreserved:true,canAppend:true,timelineRevision:3,existingPictureFrames:162,candidates:[{engineShot:28,sha256:'c'.repeat(64),appendEligible:true}]};
 const clips=[{engineShot:28,sha256:'c'.repeat(64),durationFrames:72}];
 await assert.rejects(adapter.append(pin,1,check,clips,{confirmed:false}),/explicit/i);
 await assert.rejects(adapter.append(pin,1,check,[{...clips[0],engineShot:26}],{confirmed:true}),/explicit/i);
 await adapter.append(pin,1,check,clips,{confirmed:true});assert.equal(calls.length,1);assert.equal(calls[0].name,'studio_append_block_picture');assert.equal(calls[0].arguments.expectedTimelineRevision,3);
});
test('panel is executable, current saved render status does not assert no attachment or narration and monitor is contained',()=>{
 new Script(panel.match(/<script type="module">([\s\S]*?)<\/script>/)[1]);
 for(const x of ['Verified current editorial render attached','No current render attached to this timeline revision','audio track present; narration not inferred','#editorSavedDraftPreview{height:auto','Append selected approved stills','confirmAppendPicture','Attach working-copy image'])assert.ok(panel.includes(x),x);
 assert.ok(!panel.includes('Original engine prepared a 72-frame plan. No render or attachment has been made.'));
});
test('render readiness distinguishes current attachment from stale prior render and only shows Load for current',()=>{
 const a=panel.indexOf('F6=(e,w)=>'),b=panel.indexOf(';function iP',a);
 const readiness=runInNewContext('('+panel.slice(a+'F6='.length,b)+')',{Ie:(title,body)=>title+body,le:x=>x,Te:x=>x});
 const ui={originalEngine:{renderReadiness:{status:'ready',frames:162,fps:24}}};
 const current=readiness(ui,{timeline:{revision:2,renderStatus:'current',attachedRender:{timelineRevision:2,frames:162,fps:24}}});
 assert.match(current,/Verified current editorial render attached/);assert.match(current,/Load saved render/);assert.doesNotMatch(current,/No current render/);
 const stale=readiness(ui,{timeline:{revision:3,renderStatus:'stale',attachedRender:{timelineRevision:2,frames:162,fps:24}}});
 assert.match(stale,/Previous render is stale/);assert.doesNotMatch(stale,/Load saved render|Verified current editorial render attached/);
});
test('append UI counts only later selectable originals and hides append when no later eligible still exists',()=>{
 const a=panel.indexOf('function pb(e,t,r)'),b=panel.indexOf('function Mh(',a);
 const view=runInNewContext('('+panel.slice(a,b)+')',{za:x=>String(x??'')});
 const ws={pin:{studioRevision:9},clips:{video:[]},shots:[]},selected={block:1};
 const existing=[{engineShot:26,miniBlock:2,shot:1,label:'Used',eligible:true,appendEligible:false},{engineShot:27,miniBlock:2,shot:2,label:'Next',eligible:true,appendEligible:true}];
 const html=view(ws,selected,{blockPictureCheck:{source:{block:1,studioRevision:9},candidates:existing,existingPicturePreserved:true,canAppend:true}});
 assert.match(html,/1 append-eligible/);assert.match(html,/1 already placed or unavailable/);assert.match(html,/Append selected approved stills/);
 const none=view(ws,selected,{blockPictureCheck:{source:{block:1,studioRevision:9},candidates:existing.map(x=>({...x,appendEligible:false})),existingPicturePreserved:true,canAppend:true}});
 assert.match(none,/0 append-eligible/);assert.doesNotMatch(none,/Append selected approved stills/);
});
