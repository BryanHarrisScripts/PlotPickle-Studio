import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

const renderer=fileURLToPath(new URL('./skills-overlay/skills/plotpickle-editor/scripts/render-studio-draft.mjs',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const command=(cmd,args,opts={})=>{
 const r=spawnSync(cmd,args,{maxBuffer:32*1024*1024,...opts});
 assert.equal(r.status,0,r.stderr?.toString()||String(r.error));return r.stdout;
};
const probe=f=>JSON.parse(command('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',f]));
const fixtures=t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'plotpickle-fictional-still-render-'));
 t.after(()=>{for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir);});
 const pngs=['red','blue'].map(color=>{
  const f=path.join(dir,color+'.png');command('ffmpeg',['-v','error','-f','lavfi','-i','color='+color+':s=64x64:d=0.04','-frames:v','1','-threads','1',f]);return f;
 });
 const wave=path.join(dir,'test-signal.wav');
 // Deterministic technical sine-wave test signal, not speech or music.
 const samples=48000,header=Buffer.alloc(44+samples*2);header.write('RIFF',0);header.writeUInt32LE(header.length-8,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(48000,24);header.writeUInt32LE(96000,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(samples*2,40);
 for(let i=0;i<samples;i++)header.writeInt16LE(Math.round(9000*Math.sin(i*2*Math.PI*400/48000)),44+i*2);
 fs.writeFileSync(wave,header);
 const clips=pngs.map((f,i)=>({id:'block-picture-1-'+(26+i),label:'Fictional colour '+i,kind:'image',imageVerified:true,workingCopyApproved:true,sha256:sha(fs.readFileSync(f)),mime:'image/png',sourceShot:{block:1,miniBlock:2,shot:26+i,localShot:1+i},startFrame:i===0?0:72,durationFrames:i===0?72:90,sourceInFrame:0,sourceFrames:518400,enabled:true}));
 const audioHash=sha(header),plan={schema:'plotpickle.render-plan.v1',projectId:'fictional-colour-study',ppfSha256:sha('fictional source'),sourceRevision:0,timelineRevision:4,fps:24,width:64,height:64,totalFrames:162,tracks:{video:clips,dialogue:[{id:'fictional-pcm',audioAssetId:'pcm',sha256:audioHash,startFrame:42,durationFrames:24,sourceInFrame:0,gainDb:0}],action:[],foley:[],ambience:[],music:[]},audio:'verified-audio-mix-48k',approval:'editorial-draft-only',audioAssets:[{id:'pcm',sha256:audioHash,mime:'audio/wav',sampleRate:48000,channels:1,samples}]};
 const request=(output='output.mp4')=>({prepared:{plan:structuredClone(plan),fingerprint:sha(JSON.stringify(plan)),studioRevision:8,nativePpfModified:false},inputs:clips.map((c,i)=>({clipId:c.id,path:pngs[i]})),audioInputs:[{audioAssetId:'pcm',path:wave}],output:path.join(dir,output)});
 return {dir,pngs,wave,plan,request};
};
const render=(req,expect=true,refingerprint=true)=>{
 if(refingerprint)req.prepared.fingerprint=sha(JSON.stringify(req.prepared.plan));
 const r=spawnSync(process.execPath,[renderer],{input:JSON.stringify(req),encoding:'utf8',maxBuffer:8*1024*1024});
 if(expect){assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
 assert.notEqual(r.status,0,'unexpected render success');assert.equal(fs.existsSync(req.output+'.receipt.json'),false);return r.stderr;
};
test('source-pinned two-still render holds 72+90 frames and places PCM at frame 42 exactly within AAC tolerance',t=>{
 const {request,plan,pngs,wave}=fixtures(t),req=request(),receipt=render(req);
 assert.equal(receipt.approval,'editorial-draft-only');assert.equal(receipt.nativePpfModified,false);assert.equal(receipt.providerJobSubmitted,false);
 assert.deepEqual(receipt.plan,plan);assert.equal(receipt.fingerprint,sha(JSON.stringify(plan)));assert.equal(receipt.sha256,sha(fs.readFileSync(req.output)));
 assert.deepEqual(receipt.sourceEvidence.map(x=>[x.frames,x.heldFrames,x.fullDecode,x.holdFps,x.approvalBasis]),[[1,72,true,24,'verified-working-copy'],[1,90,true,24,'verified-working-copy']]);
 assert.equal(receipt.decodeEvidence.frames,162);assert.equal(receipt.decodeEvidence.mixedAudio,true);
 const streams=probe(req.output).streams,v=streams.find(x=>x.codec_type==='video'),a=streams.find(x=>x.codec_type==='audio');
 assert.equal(v.codec_name,'h264');assert.equal(Number(v.nb_read_frames),162);assert.equal(v.avg_frame_rate,'24/1');assert.equal(a.codec_name,'aac');assert.equal(Number(a.sample_rate),48000);
 const raw=command('ffmpeg',['-v','error','-i',req.output,'-map','0:v','-f','rawvideo','-pix_fmt','rgb24','-']);
 const pixel=n=>raw.subarray(n*64*64*3+((32*64+32)*3),n*64*64*3+((32*64+32)*3)+3);
 for(const n of [0,35,71])assert.ok(pixel(n)[0]>220&&pixel(n)[2]<30,'red at '+n);
 for(const n of [72,100,161])assert.ok(pixel(n)[2]>220&&pixel(n)[0]<30,'blue at '+n);
 const pcm=command('ffmpeg',['-v','error','-i',req.output,'-map','0:a','-ac','1','-f','s16le','-']);
 const levels=Array.from({length:pcm.length/2},(_,i)=>Math.abs(pcm.readInt16LE(i*2)));
 const first=levels.findIndex(x=>x>900),last=levels.findLastIndex(x=>x>900),peak=levels.reduce((x,y)=>Math.max(x,y),0);
 assert.ok(Math.abs(first-42*2000)<1024,'first audible sample '+first);
 assert.ok(Math.abs(last-66*2000)<1024,'last audible sample '+last);
 assert.ok(peak>3000&&peak<32767,'peak '+peak);t.diagnostic('PCM decoded audible samples: '+first+'..'+last+'; peak '+peak+'/32767');
 assert.equal(sha(fs.readFileSync(pngs[0])),plan.tracks.video[0].sha256);assert.equal(sha(fs.readFileSync(pngs[1])),plan.tracks.video[1].sha256);assert.equal(sha(fs.readFileSync(wave)),plan.audioAssets[0].sha256);
});
test('reject unapproved, substituted, unpinned, overlapping or nonzero source-in stills',t=>{
 const {request,pngs,dir}=fixtures(t);
 const cases=[
  ['unapproved',r=>r.prepared.plan.tracks.video[0].workingCopyApproved=false],
  ['unverified',r=>r.prepared.plan.tracks.video[0].imageVerified=false],
  ['wrong-scope',r=>r.prepared.plan.tracks.video[0].sourceShot.shot=25],
  ['wrong-bytes',r=>r.inputs[0].path=pngs[1]],
  ['source-in',r=>r.prepared.plan.tracks.video[0].sourceInFrame=1],
  ['overlap',r=>r.prepared.plan.tracks.video[1].startFrame=71],
  ['too-long',r=>r.prepared.plan.tracks.video[0].durationFrames=7201],
  ['not-png',r=>r.prepared.plan.tracks.video[0].mime='image/webp'],
  ['fractional',r=>r.prepared.plan.tracks.video[0].durationFrames=71.5],
  ['missing-frame',r=>r.prepared.plan.tracks.video[0].durationFrames=0],
  ['not-editorial',r=>r.prepared.plan.approval='final-film'],
  ['missing-source',r=>r.prepared.plan.ppfSha256='bad'],
  ['duplicate-input',r=>r.inputs.push({...r.inputs[0]})],
 ];
 for(const [name,mutation] of cases){const r=request(name+'.mp4');mutation(r);render(r,false);assert.equal(fs.existsSync(r.output),false,name);}
 const changed=request('changed-plan.mp4');changed.prepared.plan.tracks.video[0].durationFrames=71;assert.match(render(changed,false,false),/changed render plan/);
 const bad=request('not-an-image.mp4');bad.inputs[0].path=bad.audioInputs[0].path;bad.prepared.plan.tracks.video[0].sha256=sha(fs.readFileSync(bad.inputs[0].path));assert.match(render(bad,false),/original PNG/);
 const truncated=path.join(dir,'truncated.png');fs.writeFileSync(truncated,fs.readFileSync(pngs[0]).subarray(0,42));
 const damaged=request('damaged.mp4');damaged.inputs[0].path=truncated;damaged.prepared.plan.tracks.video[0].sha256=sha(fs.readFileSync(truncated));render(damaged,false);
 const animated=path.join(dir,'animated.png');command('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=s=64x64:r=24','-frames:v','2','-threads','1','-f','apng',animated]);
 const multi=request('multi.mp4');multi.inputs[0].path=animated;multi.prepared.plan.tracks.video[0].sha256=sha(fs.readFileSync(animated));assert.match(render(multi,false),/one PNG frame/);
 const existing=request('existing.mp4');fs.writeFileSync(existing.output,'retain existing bytes');assert.match(render(existing,false),/new source-pinned editorial still output/);assert.equal(fs.readFileSync(existing.output,'utf8'),'retain existing bytes');

});
test('motion path continues to use genuine twenty-four-fps decoded source frames and trim',t=>{
 const {dir,request}=fixtures(t),video=path.join(dir,'motion.mp4');command('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=s=64x64:r=24','-frames:v','100','-c:v','libx264','-threads','1',video]);
 const r=request('motion-out.mp4'),c=r.prepared.plan.tracks.video[0];r.prepared.plan.tracks.video=[{id:'motion',kind:'video',motionVerified:true,sha256:sha(fs.readFileSync(video)),startFrame:0,sourceInFrame:12,durationFrames:72,sourceFrames:100,enabled:true}];r.prepared.plan.totalFrames=72;r.prepared.plan.tracks.dialogue=[];r.prepared.plan.audio='silent-reference; unbound cues are markers';delete r.prepared.plan.audioAssets;r.inputs=[{clipId:'motion',path:video}];r.audioInputs=[];
 const receipt=render(r);assert.equal(receipt.sourceEvidence[0].frames,100);assert.equal(receipt.decodeEvidence.frames,72);assert.equal(Number(probe(r.output).streams.find(x=>x.codec_type==='video').nb_read_frames),72);
});
