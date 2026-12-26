// Offline ChatGPT media-runtime adapter. Reads a prepared plan and explicit local
// input paths from stdin. No downloads, provider calls or native PPF mutations.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

const request=JSON.parse(fs.readFileSync(0,'utf8'));
const {plan,fingerprint}=request.prepared,inputs=request.inputs;
const reviewPreview=plan.previewOnly===true;
if(reviewPreview!==(request.mode==='scene-pass-preview'))throw new Error('Explicit preview-only mode must match plan');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
if(plan.schema!=='plotpickle.render-plan.v1'||digest(JSON.stringify(plan))!==fingerprint||plan.fps!==24)throw new Error('Invalid or changed render plan');
if(!path.isAbsolute(request.output)||!Array.isArray(inputs))throw new Error('Explicit local inputs and absolute output required');
if(plan.width*plan.height>1920*1080||plan.totalFrames>14400)throw new Error('Render exceeds bounded runtime limits');
const run=(command,args)=>{const r=spawnSync(command,args,{encoding:'utf8',maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw new Error(command+' failed: '+(r.error?.message||r.stderr));return r.stdout;};
const probe=file=>JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file]));
const decode=file=>run('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-']);
if(!['silent-reference; unbound cues are markers','verified-audio-mix-48k'].includes(plan.audio))throw new Error('Unsupported audio plan');
const clips=plan.tracks.video.filter(c=>c.enabled!==false).toSorted((a,b)=>a.startFrame-b.startFrame),sourceEvidence=[];
if(!clips.length)throw new Error('No video');
const args=['-v','error','-xerror','-y'],filters=[],parts=[];let end=0;
const stillClips=clips.filter(c=>c.kind==='image'),isInteger=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
// The plan must come from studio_prepare_render after current lock/readback checks.
// Its digest proves consistency, not authorization; never manufacture plan flags.
if(stillClips.length){
 if(plan.approval!=='editorial-draft-only'||typeof plan.projectId!=='string'||!plan.projectId||!(/^[a-f0-9]{64}$/.test(plan.ppfSha256))||
 !isInteger(plan.sourceRevision,0,Number.MAX_SAFE_INTEGER)||!isInteger(plan.timelineRevision,0,Number.MAX_SAFE_INTEGER)||
 !isInteger(plan.width,2,1920)||!isInteger(plan.height,2,1080)||!isInteger(plan.totalFrames,1,14400)||
 new Set(clips.map(c=>c.id)).size!==clips.length||path.extname(request.output).toLowerCase()!=='.mp4'||
 fs.existsSync(request.output)||fs.existsSync(request.output+'.receipt.json'))throw new Error('Exact new source-pinned editorial still output required');
}
if(stillClips.length)args[3]='-n';
const verifyStillPlan=c=>{
 const shot=c.sourceShot;
 if(c.imageVerified!==true||c.workingCopyApproved!==true||c.mime!=='image/png'||
 !shot||!isInteger(shot.block,1,24)||!isInteger(shot.miniBlock,1,4)||!isInteger(shot.localShot,1,25)||
 shot.shot!==((shot.block-1)*4+shot.miniBlock-1)*25+shot.localShot||
 !isInteger(c.startFrame,0,plan.totalFrames-1)||!isInteger(c.durationFrames,1,7200)||
 c.sourceInFrame!==0||!isInteger(c.sourceFrames,c.durationFrames,Number.MAX_SAFE_INTEGER)||
 c.startFrame+c.durationFrames>plan.totalFrames||c.startFrame<end||
 !(typeof c.id==='string'&&c.id.length)||!(/^[a-f0-9]{64}$/.test(c.sha256)))throw new Error('Unsupported or unverified Studio working-copy still: '+c.id);
};

for(let i=0;i<clips.length;i++){
 const c=clips[i],matches=inputs.filter(x=>x.clipId===c.id),input=matches[0];if(!input||!path.isAbsolute(input.path))throw new Error('Missing local bytes for '+c.id);
 const original=fs.readFileSync(input.path);
 if(digest(original)!==c.sha256)throw new Error('Input hash mismatch: '+c.id);
 if(c.kind==='image'){
  verifyStillPlan(c);
  if(matches.length!==1||!original.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw new Error('Exact original PNG required: '+c.id);
 }
 const meta=probe(input.path),v=meta.streams.find(s=>s.codec_type==='video');
 if(c.kind==='image'){
  if(!v||v.codec_name!=='png'||meta.streams.length!==1||Number(v.nb_read_frames)!==1||!isInteger(v.width,1,16384)||!isInteger(v.height,1,16384))throw new Error('Still original must decode as one PNG frame: '+c.id);
  decode(input.path);sourceEvidence.push({clipId:c.id,sha256:c.sha256,frames:1,fullDecode:true,kind:'image',heldFrames:c.durationFrames,holdFps:24,approvalBasis:'verified-working-copy'});
  // Explicit image2 single-file mode; never discover a numbered sequence.
  args.push('-f','image2','-pattern_type','none','-framerate','24','-i',input.path);
 }else{
  if(!v||v.r_frame_rate!=='24/1'||v.avg_frame_rate!=='24/1'||Number(v.nb_read_frames)<c.sourceInFrame+c.durationFrames||c.startFrame<end)throw new Error('Input timing mismatch or overlap: '+c.id);
  decode(input.path);sourceEvidence.push({clipId:c.id,sha256:c.sha256,frames:Number(v.nb_read_frames),fullDecode:true});args.push('-i',input.path);
 }
 if(c.startFrame>end){filters.push('color=c=black:s='+plan.width+'x'+plan.height+':r=24,trim=end_frame='+(c.startFrame-end)+',setpts=PTS-STARTPTS[gap'+i+']');parts.push('[gap'+i+']');}
 const timing=c.kind==='image'?'loop=loop='+(c.durationFrames-1)+':size=1:start=0,setpts=N/(24*TB),fps=24,trim=end_frame='+c.durationFrames:'trim=start_frame='+c.sourceInFrame+':end_frame='+(c.sourceInFrame+c.durationFrames);
 filters.push('['+i+':v]'+timing+',setpts=PTS-STARTPTS,scale='+plan.width+':'+plan.height+':force_original_aspect_ratio=decrease,pad='+plan.width+':'+plan.height+':(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p[v'+i+']');parts.push('[v'+i+']');end=c.startFrame+c.durationFrames;
}
if(end<plan.totalFrames){filters.push('color=c=black:s='+plan.width+'x'+plan.height+':r=24,trim=end_frame='+(plan.totalFrames-end)+',setpts=PTS-STARTPTS[tail]');parts.push('[tail]');}
if(end>plan.totalFrames)throw new Error('Picture exceeds frame extent');
filters.push(parts.join('')+'concat=n='+parts.length+':v=1:a=0[out]');
const audioSources=[],audioLabels=[],audioClips=['dialogue','foley','ambience','music'].flatMap(l=>plan.tracks[l].filter(c=>c.audioAssetId&&!c.muted));
for(let i=0;i<audioClips.length;i++){
 const c=audioClips[i],asset=plan.audioAssets?.find(a=>a.id===c.audioAssetId),input=(request.audioInputs||[]).find(a=>a.audioAssetId===c.audioAssetId);
 if(!asset||!input||!path.isAbsolute(input.path)||digest(fs.readFileSync(input.path))!==c.sha256||asset.sha256!==c.sha256)throw new Error('Audio input hash mismatch or missing: '+c.id);
 if(!Number.isInteger(c.sourceInFrame)||c.sourceInFrame<0||(c.sourceInFrame+c.durationFrames)*asset.sampleRate>asset.samples*24||!Number.isFinite(c.gainDb)||c.gainDb< -60||c.gainDb>12)throw new Error('Invalid audio trim or gain');
 const a=probe(input.path).streams.find(s=>s.codec_type==='audio');if(!a||Number(a.sample_rate)!==asset.sampleRate||a.channels!==asset.channels)throw new Error('Audio source format changed');
 decode(input.path);audioSources.push({audioAssetId:asset.id,sha256:asset.sha256,fullDecode:true});args.push('-i',input.path);
 filters.push('['+(clips.length+i)+':a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=start_sample='+(c.sourceInFrame*2000)+':end_sample='+((c.sourceInFrame+c.durationFrames)*2000)+',asetpts=PTS-STARTPTS,volume='+c.gainDb+'dB,adelay='+(c.startFrame*2000)+'S:all=1[a'+i+']');audioLabels.push('[a'+i+']');
}
if(audioLabels.length)filters.push(audioLabels.join('')+'amix=inputs='+audioLabels.length+':normalize=0:dropout_transition=0,alimiter=limit=0.95:level=0:latency=1,apad,atrim=end_sample='+(plan.totalFrames*2000)+'[audioout]');
fs.mkdirSync(path.dirname(request.output),{recursive:true});
if(!audioLabels.length)args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
args.push('-filter_complex_threads','1','-filter_complex',filters.join(';'),'-map','[out]','-map',audioLabels.length?'[audioout]':clips.length+':a','-c:v','libx264','-threads','2','-preset','fast','-crf','22','-r','24','-frames:v',String(plan.totalFrames),'-c:a','aac','-t',String(plan.totalFrames/24),'-movflags','+faststart',request.output);
run('ffmpeg',args);decode(request.output);
if(stillClips.length){
 for(const c of clips){const input=inputs.find(x=>x.clipId===c.id);if(digest(fs.readFileSync(input.path))!==c.sha256)throw new Error('Original changed during render: '+c.id);}
 for(const c of audioClips){const input=(request.audioInputs||[]).find(x=>x.audioAssetId===c.audioAssetId);if(digest(fs.readFileSync(input.path))!==c.sha256)throw new Error('Audio original changed during render: '+c.id);}
}
const result=probe(request.output),v=result.streams.find(s=>s.codec_type==='video'),a=result.streams.find(s=>s.codec_type==='audio');
if(Number(v?.nb_read_frames)!==plan.totalFrames||v?.r_frame_rate!=='24/1'||v?.avg_frame_rate!=='24/1'||v?.width!==plan.width||v?.height!==plan.height||Number(a?.sample_rate)!==48000)throw new Error('Output verification failed');
const bytes=fs.readFileSync(request.output),sha256=digest(bytes),decodeEvidence={fullDecode:true,decoder:'ffmpeg',mediaSha256:sha256,frames:plan.totalFrames,fingerprint,...(plan.audio==='verified-audio-mix-48k'?{mixedAudio:true,audioSources}:{})};
const receipt={schema:'plotpickle.studio-render-receipt.v1',fingerprint,plan,sha256,bytes:bytes.length,sourceEvidence,decodeEvidence,output:request.output,nativePpfModified:false,providerJobSubmitted:false,approval:reviewPreview?'scene-pass-review-preview-only':'editorial-draft-only'};
fs.writeFileSync(request.output+'.receipt.json',JSON.stringify(receipt,null,2),{flag:stillClips.length?'wx':'w'});
process.stdout.write(JSON.stringify(receipt)+'\n');
