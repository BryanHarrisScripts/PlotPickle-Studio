import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=process.env.PLOTPICKLE_STORAGE_30MIN_KIT;
if(!root)throw Error('Set PLOTPICKLE_STORAGE_30MIN_KIT to staged isolated 30-minute fixture');
const load=p=>import(pathToFileURL(resolve(root,p)).href);
const {default:app}=await load('runtime/studio.mjs');
const sha=x=>createHash('sha256').update(x).digest('hex');
function chunk(tag,data){const type=Buffer.from(tag),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);let c=0xffffffff;for(const b of Buffer.concat([type,data])){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1;}crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([n,type,data,crc]);}
function png(color){const h=Buffer.alloc(13);h.writeUInt32BE(2);h.writeUInt32BE(1,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(Buffer.from([0,color,10,5,color,10,5]))),chunk('IEND',Buffer.alloc(0))]);}
function bucket(){
 let rev=1,quota=false;const rows=new Map(),writes=[];
 return {rows,writes,pause:v=>quota=v,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async head(k){return rows.get(k)&&{etag:rows.get(k).etag}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){if(quota&&k.includes('/receipts/'))throw Error('Fictional quota failure');const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+rev++;rows.set(k,{text,etag});writes.push(k);return {etag}},async delete(k){rows.delete(k)}}};
}
const source=JSON.stringify({id:'fictional-30minute',title:'Fictional 30-minute fixture',revision:0,assetRegistry:{assets:[],extensions:{}},sourceEvidence:{screenplay:{passages:Array.from({length:4},(_,b)=>Array.from({length:4},(_,m)=>({id:'p'+(b+1)+'-'+(m+1),type:'action',text:'A fictional light changes.',blockNumber:b+1,miniBlockNumber:m+1}))).flat()}}});
const pin={projectId:'fictional-30minute',sourceRevision:0,ppfSha256:sha(source)};
test('30-minute source-backed synthetic timeline, 388 registrations/387 distinct placements, interrupted batch and bounded chapter plans',async()=>{
 const b=bucket(),env={BUCKET:b.BUCKET};
 async function call(name,args={},uid='synthetic-30min-owner'){
  const r=await app.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env);
  return (await r.json()).result;
 }
 async function ok(name,args,uid){const r=await call(name,args,uid);assert.ok(!r.isError&&r.structuredContent,JSON.stringify(r).slice(0,500));return r.structuredContent}
 async function fail(name,args,uid){const r=await call(name,args,uid);assert.equal(r.isError,true,JSON.stringify(r).slice(0,500));return r}
 await ok('studio_save_source_only_project',{...pin,sourceText:source,expectedRevision:0,confirmed:true});
 const imgs=[png(20),png(40),png(60)];const assets=Array.from({length:388},(_,i)=>{
  const block=Math.floor(i/100)+1,miniBlock=Math.floor(i%100/25)+1,shot=i%25+1,bytes=imgs[i%3];
  return {engineShot:i+1,bytes,row:{block,miniBlock,shot,passageIds:['p'+block+'-'+miniBlock],sha256:sha(bytes),bytes:bytes.length,mime:'image/png',label:'Fictional shot '+(i+1),libraryFileId:'synthetic-fixture-'+(i%3)}};
 });
 let rev=1;
 for(let offset=0;offset<assets.length;offset+=113){
  const seq=assets.slice(offset,offset+113),args={...pin,expectedRevision:rev,rows:seq.map(a=>a.row)};
  const p=await ok('studio_preview_image_batch',args),ref={...pin,expectedRevision:rev,batchId:p.batchId};
  await ok('studio_begin_image_batch',{...args,batchId:p.batchId,confirmed:true});
  for(let i=0;i<seq.length;i+=4){
   const items=seq.slice(i,i+4).map((a,j)=>({index:i+j,base64:offset===0&&i===0?a.bytes.toString('base64'):''}));
   if(offset===0&&i===4){
    b.pause(true);await fail('studio_stage_image_batch',{...ref,items});b.pause(false);
    const before=await ok('studio_get_state');assert.equal(before.revision,rev);assert.equal(before.shots.length,0);
    await fail('studio_commit_image_batch',ref);
   }
   await ok('studio_stage_image_batch',{...ref,items});
  }
  const end=await ok('studio_commit_image_batch',ref);rev++;assert.equal((await ok('studio_get_state')).revision,rev);
 }
 const staged=await ok('studio_get_state');assert.equal(staged.shots.length,388);assert.equal(Object.values(staged.reviews).filter(x=>x.locked).length,0);
 assert.equal([...b.rows.keys()].filter(x=>x.includes('/media/')).length,3);
 const duration=i=>i<243?112:111;
 await ok('studio_apply_action',{expectedRevision:rev++,ppfSha256:pin.ppfSha256,kind:'image',shot:1,mediaSha256:assets[0].row.sha256,operation:'approve-lock',reason:''});
 await ok('studio_assemble_block_picture',{...pin,expectedRevision:rev++,block:1,confirmed:true,clips:[{engineShot:1,sha256:assets[0].row.sha256,durationFrames:duration(0)}]});
 for(let offset=1;offset<387;offset+=113){
  const seq=assets.slice(offset,Math.min(offset+113,387)),s=await ok('studio_get_state');
  const args={...pin,expectedRevision:s.revision,expectedTimelineRevision:s.timeline.revision,block:seq[0].row.block,clips:seq.map((x,i)=>({engineShot:x.engineShot,sha256:x.row.sha256,durationFrames:duration(offset+i)})),audio:[]};
  const p=await ok('studio_preview_cloud_scene_pass',args),commit={...args,fingerprint:p.fingerprint,confirmed:true};
  await ok('studio_commit_cloud_scene_pass',commit);
  const reopened=await ok('studio_get_state');assert.equal(reopened.timeline.tracks.video.length,Math.min(offset+113,387));
  assert.equal((await ok('studio_commit_cloud_scene_pass',commit)).receipt.alreadyCommitted,true);
 }
 const final=await ok('studio_get_state');assert.equal(final.timeline.totalFrames,43200);assert.equal(final.timeline.tracks.video.length,387);assert.equal(final.sourceDocument,source);assert.equal(Object.values(final.reviews).filter(x=>x.locked).length,387);
 await fail('studio_preview_cloud_scene_pass',{...pin,expectedRevision:final.revision,expectedTimelineRevision:final.timeline.revision,block:4,clips:[{engineShot:388,sha256:assets[387].row.sha256,durationFrames:1}],audio:[]});
 assert.deepEqual(await ok('studio_get_state'),final);
 const p=await ok('studio_prepare_render');assert.equal(p.plan.totalFrames,43200);
 const request={...pin,expectedTimelineRevision:final.timeline.revision,fingerprint:p.fingerprint};
 const plan=await ok('studio_plan_film_segment',{...request,seconds:75});
 assert.equal(plan.segments.length,24);assert.equal(plan.segments.reduce((a,s)=>a+s.frames,0),43200);
 assert.ok(plan.segments.every(s=>s.plan.tracks.video.every(c=>c.sourceInFrame===0)));
 const short=await ok('studio_plan_film_segment',{...request,seconds:6});
 assert.equal(short.segments.length,300);assert.equal(short.segments.reduce((a,s)=>a+s.frames,0),43200);
 assert.ok(short.segments.every(s=>s.plan.tracks.video.every(c=>c.sourceInFrame===0)));
 assert.equal(short.complete,false);assert.equal(short.joinedExportVerified,false);
 console.log(JSON.stringify({registered:388,placed:387,locked:387,uniqueOriginals:3,totalFrames:43200,75:24,6:300,nativeRenderPlanVerified:true,actualNativeRender:false,storageWrites:b.writes.length}));
});
