/* Disposable acceptance runner. No hosted requests, credentials, or real story media. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const [mode, workerFile, directory] = process.argv.slice(2);
assert(['fresh','run','reopen'].includes(mode) && path.isAbsolute(workerFile ?? '') && path.isAbsolute(directory ?? ''), 'Usage: node run.mjs fresh|run|reopen ABS_LOCAL_STUDIO_WORKER ABS_DISPOSABLE_DIR');
const root = fs.realpathSync(path.dirname(workerFile));
const { STUDIO_RELEASE } = await import(pathToFileURL(path.join(root,'release.mjs')));
assert.equal(STUDIO_RELEASE, '2.0.97');
const { default: worker } = await import(pathToFileURL(path.join(root,path.basename(workerFile))));
const renderer = path.resolve(import.meta.dirname,'../../../skills/plotpickle-editor/scripts/render-studio-draft.mjs');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const run = (command, args, options={}) => {
  const r=spawnSync(command,args,{maxBuffer:32*1024*1024,...options});
  assert.equal(r.status,0,r.error?.message ?? r.stderr?.toString());return r.stdout;
};
const ff = (...args) => run('ffmpeg',['-hide_banner','-loglevel','error','-xerror','-nostdin','-y',...args]);
const decode = file => ff('-i',file,'-f','null','-');
const probe = file => JSON.parse(run('ffprobe',['-v','error','-show_streams','-count_frames','-of','json',file]));
const laneNames=['video','dialogue','action','foley','ambience','music'];
const audio=[
  {lane:'dialogue',shot:2,seconds:4,startFrame:216,durationFrames:96,gainDb:0,label:'TEMP synthetic dialogue: The lamp went out. Take the key.',filter:"flite=text='The lamp went out. Take the key.':voice=slt,apad"},
  {lane:'foley',shot:2,seconds:1,startFrame:312,durationFrames:24,gainDb:-9,label:'TEMP synthetic key clink',filter:'sine=f=2200:r=48000:d=1,afade=t=out:st=0:d=0.25'},
  {lane:'ambience',shot:1,seconds:24,startFrame:0,durationFrames:576,gainDb:-21,label:'TEMP synthetic room tone',filter:'anoisesrc=color=pink:a=0.35:r=48000:s=197:d=24'},
  {lane:'music',shot:3,seconds:6,startFrame:432,durationFrames:144,gainDb:-17,label:'TEMP synthetic music bed',filter:'sine=f=165:r=48000:d=6,afade=t=in:st=0:d=0.7,afade=t=out:st=4.5:d=1.5'}
];
const story={id:'fictional-agentic-rough-cut-v1',title:'QA ONLY — The Lamp and the Key',revision:1,passages:[
  {id:'p-lamp',shot:1,text:'A quiet landing. A desk lamp glows.'},
  {id:'p-line',shot:2,text:'Mara says, “The lamp went out. Take the key.” A key lands on the desk.'},
  {id:'p-exit',shot:3,text:'The hall beyond the desk is dark.'}
]};
const sourceDocument=JSON.stringify(story), pin=sha(sourceDocument);
const actor='synthetic-rough-cut-fixture-v1', guard='another-synthetic-account';
const bucketKey=a=>'studio/v1/'+a+'/third-bell.json';
const db=path.join(directory,'private-fixture-bucket.json');
const sourceFile=path.join(directory,'fictional-source.json');
const output=path.join(directory,'The-Lamp-and-the-Key-24s.mp4');
const audioFile=lane=>path.join(directory,lane+'.wav');
const videoFile=i=>path.join(directory,'picture-'+i+'.mp4');
const digestFile=file=>sha(fs.readFileSync(file));
function saveDb(data) {
  const tmp=db+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify(data),{mode:0o600});
  fs.renameSync(tmp,db);
}
if(mode==='fresh'){
  fs.mkdirSync(directory,{mode:0o700});
  const labels=['01  THE LANDING','02  THE KEY','03  THE HALL'];
  const colors=['0x223b55','0x414a40','0x502b40'];
  for(let i=0;i<3;i++){
    ff('-f','lavfi','-i','color=c='+colors[i]+':s=640x360:r=24:d=8','-vf',
       'drawbox=x=28:y=28:w=584:h=304:color=white@0.2:t=2,drawtext=text='+labels[i]+':fontcolor=white:fontsize=32:x=(w-tw)/2:y=(h-th)/2',
       '-an','-c:v','libx264','-threads','2','-pix_fmt','yuv420p',videoFile(i));
  }
  for(const a of audio)ff('-f','lavfi','-i',a.filter,'-t',String(a.seconds),'-ar','48000','-ac','1','-c:a','pcm_s16le',audioFile(a.lane));
  fs.writeFileSync(sourceFile,sourceDocument,{mode:0o600});
  const clips=story.passages.map((p,i)=>({id:'picture-'+i,label:['Landing','Key','Hall'][i],kind:'video',sourceShot:{shot:p.shot},sourceInFrame:0,sourceFrames:192,startFrame:i*216,durationFrames:192,sha256:digestFile(videoFile(i)),motionVerified:true,enabled:true}));
  const state={revision:1,project:{id:story.id,title:story.title,sourceRevision:1,ppfSha256:pin},sourceDocument,
    shots:story.passages.map(p=>({shot:p.shot,artifactId:p.id,passageIds:[p.id],script:p.text,mediaVerified:false})),
    assets:[],audioAssets:[],reviews:{},history:[],audit:[],sourceClips:structuredClone(clips),
    timeline:{revision:1,sourceRevision:1,ppfSha256:pin,fps:24,width:640,height:360,totalFrames:624,
      tracks:Object.fromEntries(laneNames.map(l=>[l,l==='video'?clips:[]])),renderStatus:'stale'}};
  saveDb({[bucketKey(actor)]:{etag:'seed',value:JSON.stringify(state)},[bucketKey(guard)]:{etag:'guard',value:'{"sentinel":"do not touch"}'}});
  process.stdout.write('Synthetic fixtures created. Picture registration is seeded, not a product import.\n');
  process.exit(0);
}
assert.equal(digestFile(sourceFile),pin);
const BUCKET={
  async get(key){const item=read(db)[key];return item&&{etag:item.etag,json:async()=>JSON.parse(item.value)};},
  async put(key,storage,opt={}){
    const saved=read(db), current=saved[key];
    if(opt.onlyIf?.etagMatches&&current?.etag!==opt.onlyIf.etagMatches)return null;
    if(opt.onlyIf?.etagDoesNotMatch==='*'&&current)return null;
    const etag=randomUUID();
    saved[key]={etag,value:String(storage)};
    saveDb(saved);return {etag};
  },
  async delete(key){const saved=read(db);delete saved[key];saveDb(saved);}
};
const calls=[];
async function call(name,args={},reject){
  // This identity is a synthetic ingress header, only in a local Request object.
  const request=new Request('https://synthetic-studio.invalid/mcp',{method:'POST',headers:{'oai-authenticated-user-id':actor},
    body:JSON.stringify({jsonrpc:'2.0',id:calls.length+1,method:'tools/call',params:{name,arguments:args}})});
  const response=await worker.fetch(request,{BUCKET});assert.equal(response.status,200);
  const reply=(await response.json()).result; assert(reply,'Missing tool result for '+name);
  calls.push({name,ok:!reply.isError});
  if(reject){assert(reply.isError);assert.match(reply.content[0].text,reject);return;}
  assert(!reply.isError,reply.content?.[0]?.text);return reply.structuredContent;
}
async function state(){
  const r=await call('studio_get_state');
  assert.equal(r.project.id,story.id);assert.equal(r.project.sourceRevision,1);assert.equal(r.project.ppfSha256,pin);
  assert.equal(sha(r.sourceDocument),pin);return r;
}
const before=await state();
const guardBefore=read(db)[bucketKey(guard)].value;
const assetDigests=Array.from({length:3},(_,i)=>digestFile(videoFile(i)));
for(const [i,h] of assetDigests.entries()){assert.equal(before.timeline.tracks.video[i].sha256,h);decode(videoFile(i));}
const negatives=[];
async function action(args,reject){
  const result=await call('studio_apply_action',{expectedRevision:(await state()).revision,ppfSha256:pin,...args},reject);
  if(!reject)assert(result.receipt.readbackVerified);
}
function audioBytes(data){return Buffer.from(data.dataUrl.split(',')[1],'base64');}
async function reopen(){
  const saved=await call('studio_get_render'), bytes=audioBytes(saved);
  assert.equal(sha(bytes),saved.sha256);
  assert.equal(digestFile(output),saved.sha256);
  assert.equal(saved.approval,'editorial-draft-only');
  return {sha256:saved.sha256,bytes:bytes.length};
}
let rendered=false;
if(mode==='run'){
  // Fail closed if a plan belongs to another revision or source; leave content unchanged.
  await action({operation:'edit-clip',lane:'video',clipId:'picture-1',startFrame:192,ppfSha256:'0'.repeat(64)},/source project changed/i);
  await action({operation:'edit-clip',lane:'video',clipId:'picture-1',startFrame:192,expectedRevision:0},/revision conflict/i);
  negatives.push('wrong source pin','stale Studio revision');
  for(const i of [1,2]){
    const startFrame=i*192;
    if((await state()).timeline.tracks.video[i].startFrame!==startFrame)
      await action({operation:'edit-clip',lane:'video',clipId:'picture-'+i,startFrame});
  }
  const marker={lane:'action',label:'QA marker: lamp goes out',startFrame:192,durationFrames:1};
  if(!(await state()).timeline.tracks.action.some(x=>x.label===marker.label)){
    await action({operation:'add-cue',...marker});
  }
  for(const a of audio){
    const file=audioFile(a.lane);decode(file);const meta=probe(file).streams[0],bytes=fs.readFileSync(file),sha256=sha(bytes);
    assert.equal(meta.codec_name,'pcm_s16le');assert.equal(meta.sample_rate,'48000');assert.equal(meta.channels,1);
    const s=await state();
    let asset=s.audioAssets?.find(x=>x.sha256===sha256&&x.shot===a.shot);
    if(!asset){
      const args={expectedRevision:s.revision,ppfSha256:pin,shot:a.shot,label:a.label,mime:'audio/wav',
        sha256,base64:bytes.toString('base64'),decodeEvidence:{decoder:'ffmpeg',fullDecode:true,mediaSha256:sha256,sampleRate:48000,channels:1,samples:Number(meta.duration_ts)}};
      if(a.lane==='dialogue'){
        await call('studio_import_audio',{...args,sha256:'0'.repeat(64)},/audio hash mismatch/i);
        negatives.push('wrong audio hash');
      }
      const r=await call('studio_import_audio',args);assert(r.receipt.audioBytesReadbackVerified);assert.equal(r.receipt.locked,false);asset=r.asset;
    }
    const attach={operation:'attach-audio',audioAssetId:asset.id,mediaSha256:sha256,lane:a.lane,label:a.label,
      startFrame:a.startFrame,durationFrames:a.durationFrames,sourceInFrame:0,gainDb:a.gainDb};
    const original=await call('studio_get_audio',{audioAssetId:asset.id});assert(audioBytes(original).equals(bytes));
    if(!original.locked){
      if(a.lane==='dialogue'){
        await action(attach,/lock this exact audio candidate/i);negatives.push('unlocked audio rejected');
      }
      // Simulated creator action in the sealed fictional fixture only. Never call this for real media.
      await action({operation:'lock-audio',audioAssetId:asset.id,mediaSha256:sha256});
      assert((await call('studio_get_audio',{audioAssetId:asset.id})).locked);
    }
    if(!(await state()).timeline.tracks[a.lane].some(x=>x.audioAssetId===asset.id&&x.startFrame===a.startFrame&&x.durationFrames===a.durationFrames)){
      await action(attach);
      if(a.lane==='foley'&&process.env.QA_INTERRUPT_AFTER_FOLEY==='1'){
        console.log('Intentional stop after saving Foley. Rerun without the flag to resume.');
        process.exit(75);
      }
      await action(attach,/already attached/i);negatives.push(a.lane+' duplicate placement rejected');
    }
  }
  const prepared=await call('studio_prepare_render');
  assert.equal(prepared.plan.totalFrames,576);
  assert.equal(prepared.plan.audio,'verified-audio-mix-48k');
  assert(prepared.plan.tracks.video.every((c,i)=>c.startFrame===i*192&&c.durationFrames===192));
  if((await state()).timeline.renderStatus!=='current'){
    const inputs=prepared.plan.tracks.video.map(c=>({clipId:c.id,path:videoFile(Number(c.id.slice(-1)))}));
    const audioInputs=audio.map(a=>({audioAssetId:prepared.plan.tracks[a.lane][0].audioAssetId,path:audioFile(a.lane)}));
    const receipt=JSON.parse(run(process.execPath,[renderer],{input:JSON.stringify({prepared,inputs,audioInputs,output})}));
    assert.equal(receipt.decodeEvidence.audioSources.length,4);
    const attach={expectedRevision:(await state()).revision,ppfSha256:pin,fingerprint:prepared.fingerprint,sha256:receipt.sha256,
      base64:fs.readFileSync(output).toString('base64'),decodeEvidence:receipt.decodeEvidence};
    await call('studio_attach_render',{...attach,fingerprint:'0'.repeat(64)},/source or timeline changed/i);
    negatives.push('wrong render plan rejected');
    const saved=await call('studio_attach_render',attach);
    assert(saved.receipt.renderBytesReadbackVerified);assert.equal(saved.receipt.nativePpfModified,false);rendered=true;
  }
}
const clip=await reopen(), final=await state();
assert.equal(final.audioAssets.length,4);assert.equal(final.timeline.tracks.action.length,1);
for(const a of audio)assert.equal(final.timeline.tracks[a.lane].length,1);
assert.equal(sha(final.sourceDocument),pin);assert.equal(digestFile(sourceFile),pin);
assert.deepEqual(Array.from({length:3},(_,i)=>digestFile(videoFile(i))),assetDigests);
assert.equal(read(db)[bucketKey(guard)].value,guardBefore);decode(output);
const streams=probe(output).streams;
assert.equal(Number(streams.find(s=>s.codec_type==='video').nb_read_frames),576);
assert.equal(streams.find(s=>s.codec_type==='audio').sample_rate,'48000');
assert.equal(streams.find(s=>s.codec_type==='audio').channels,2);
const level=(start,len)=>{
  const pcm=ff('-ss',String(start),'-i',output,'-t',String(len),'-map','0:a:0','-ac','1','-f','s16le','-');
  let sum=0;for(let i=0;i<pcm.length;i+=2)sum+=pcm.readInt16LE(i)**2;
  return Math.sqrt(sum/(pcm.length/2));
};
const room=level(1,1),speech=level(9.5,1.5),foley=level(13,0.2),music=level(19,1);
assert(room>0&&speech>room*2&&foley>room*2&&music>room*1.3,'Missing expected audio signal');
console.log(JSON.stringify({mode,studioRelease:STUDIO_RELEASE,scope:'isolated worker with fixture-only registered picture; no hosted writes',
  beforeRevision:before.revision,afterRevision:final.revision,rendered,seconds:24,frames:576,
  tracks:Object.fromEntries(laneNames.map(l=>[l,final.timeline.tracks[l].length])),audioWindowRms:{room,speech,foley,music},
  independentRenderReadback:clip,savedSourceAndOtherAccountUnchanged:true,negatives,calls},null,2));
