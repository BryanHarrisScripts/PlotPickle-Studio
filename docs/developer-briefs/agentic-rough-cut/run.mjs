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
  saveDb({