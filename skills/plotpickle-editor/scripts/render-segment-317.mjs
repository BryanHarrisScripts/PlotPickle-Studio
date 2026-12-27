// Private 3.0.17 bounded native segment adapter. No provider, network, project writes.
// The 3.0.16 renderer stays unchanged; segment-specific receipt verifies final bytes.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const req=JSON.parse(fs.readFileSync(0,'utf8'));
const {segment,parentFingerprint,inputs,audioInputs=[],output}=req;
const hash=x=>createHash('sha256').update(x).digest('hex');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const check=(v,m)=>{if(!v)throw Error(m)};
const run=(command,args,input)=>{const r=spawnSync(command,args,{encoding:'utf8',input,maxBuffer:16*1024*1024});if(r.error||r.status!==0)throw Error(command+' failed: '+(r.error?.message||r.stderr));return r.stdout};
const p=segment?.plan;
check(p?.schema==='plotpickle.render-plan.v1'&&p.fps===24&&Number.isSafeInteger(segment.index)&&segment.index>=1&&Number.isSafeInteger(segment.startFrame)&&segment.startFrame>=0&&segment.endFrameExclusive===segment.startFrame+segment.frames&&p.totalFrames===segment.frames&&Number.isSafeInteger(segment.frames)&&segment.frames>=1&&segment.frames<=2880&&hex(parentFingerprint),'Exact bounded native segment required');
check(hash(JSON.stringify({parent:parentFingerprint,index:segment.index,start:segment.startFrame,stop:segment.endFrameExclusive,segment:p}))===segment.segmentFingerprint,'Native segment fingerprint changed');
check(path.isAbsolute(output)&&path.extname(output).toLowerCase()==='.mp4'&&fs.existsSync(path.dirname(output))&&!fs.existsSync(output)&&!fs.existsSync(output+'.receipt.json'),'Choose new MP4 in an existing private output folder');
const fingerprint=hash(JSON.stringify(p)),dir=fs.mkdtempSync(path.join(path.dirname(output),'.segment-317-'));
try{
 const work=path.join(dir,'original-render.mp4');
 const script=fileURLToPath(new URL('./render-studio-draft.mjs',import.meta.url));
 const rendered=JSON.parse(run(process.execPath,[script],JSON.stringify({prepared:{plan:p,fingerprint},inputs,audioInputs,output:work})));
 check(rendered.fingerprint===fingerprint&&rendered.decodeEvidence?.fullDecode===true&&rendered.decodeEvidence.frames===segment.frames,'Underlying decode receipt differs');
 const bytes=fs.readFileSync(work);check(hash(bytes)===rendered.sha256,'Underlying segment bytes changed');
 const silent=p.audio==='silent-reference; unbound cues are markers';
 check(silent||p.audio==='verified-audio-mix-48k','Unknown audio mode');
 let final=work;
 if(silent){
  check(!['dialogue','foley','ambience','music'].some(l=>p.tracks[l].some(c=>c.audioAssetId&&!c.muted)),'Silent plan unexpectedly includes active audio');
  // The existing renderer adds a silent reference track; emit a genuinely
  // video-only segment for the separate silent film-join contract.
  final=path.join(dir,'silent-video-only.mp4');
  run('ffmpeg',['-v','error','-xerror','-nostdin','-i',work,'-map','0:v:0','-c:v','copy','-an','-movflags','+faststart','-n',final]);
 }
 const streams=JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',final])).streams;
 const v=streams.filter(s=>s.codec_type==='video'),a=streams.filter(s=>s.codec_type==='audio');
 check(v.length===1&&v[0].codec_name==='h264'&&v[0].width===p.width&&v[0].height===p.height&&v[0].r_frame_rate==='24/1'&&Number(v[0].nb_read_frames)===segment.frames,'Final segment format differs');
 check(silent?a.length===0:a.length===1&&a[0].sample_rate==='48000'&&a[0].channels===2,'Final segment audio contract differs');
 run('ffmpeg',['-v','error','-xerror','-nostdin','-i',final,'-f','null','-']);
 const finalBytes=fs.readFileSync(final),sha256=hash(finalBytes);check(finalBytes.length<=12*1024*1024,'Segment above verified 12 MiB attachment bound; choose shorter approved plan');
 fs.linkSync(final,output);
 check(hash(fs.readFileSync(output))===sha256,'Final readback changed');
 const decodeEvidence={fullDecode:true,decoder:'ffmpeg',mediaSha256:sha256,frames:segment.frames,fingerprint:segment.segmentFingerprint,...(!silent?{mixedAudio:true,audioSources:rendered.decodeEvidence.audioSources??[]}: {})};
 const receipt={schema:'plotpickle.private-segment-render.v1',parentFingerprint,segmentFingerprint:segment.segmentFingerprint,index:segment.index,startFrame:segment.startFrame,endFrameExclusive:segment.endFrameExclusive,frames:segment.frames,sha256,bytes:finalBytes.length,output,decodeEvidence,underlyingRenderFingerprint:fingerprint,sourceEvidence:rendered.sourceEvidence,nativePpfModified:false,providerJobSubmitted:false,editorialDraftOnly:true};
 fs.writeFileSync(output+'.receipt.json',JSON.stringify(receipt,null,2),{flag:'wx'});process.stdout.write(JSON.stringify(receipt)+'\n');
}finally{
 // Only this exclusive QA scratch directory is cleaned. Original inputs and
 // output are not under it.
 const resolved=path.resolve(dir),base=path.resolve(path.dirname(output));
 check(path.dirname(resolved)===base&&path.basename(resolved).startsWith('.segment-317-'),'Unsafe scratch target');
 fs.rmSync(resolved,{recursive:true,force:true});
}
