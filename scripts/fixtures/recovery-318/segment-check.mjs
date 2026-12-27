// Validate the actual host plan and every clipped overlap against the exact offline render.
import {inspect} from './fixture-steps.mjs';
const check=(ok,msg='Private segment does not match the original source and exact saved plan')=>{if(!ok)throw Error(msg)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
const digest=o=>hash(new TextEncoder().encode(JSON.stringify(o)));
export function from64(s){
 const raw=atob(s),b=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i);
 return b;
}
export async function currentPlan(call,data){
 const s=await call('studio_get_state'),a=inspect(data,s);
 check(a.phase==='complete'&&a.frames===12600&&a.sound===38&&a.registered===113,'Finish the exact fictional cut first');
 const {plan,fingerprint}=await call('studio_prepare_render');
 check(await digest(plan)===fingerprint&&plan.fps===24&&plan.width===1920&&plan.height===1080&&plan.totalFrames===12600&&
  plan.audio==='verified-audio-mix-48k'&&Object.keys(plan.tracks).length===6&&plan.audioAssets.length===38);
 const pin={...data.plan.pin,expectedTimelineRevision:s.timeline.revision,fingerprint,seconds:75};
 const listing=await call('studio_plan_film_segment',pin);
 check(listing.source.fingerprint===fingerprint&&listing.segments.length===7&&listing.totalFrames===12600);
 return {s,pin,listing};
}
export async function attach(call,data,segments,encoded,index){
 const {pin,listing,s}=await currentPlan(call,data),seg=listing.segments[index-1],row=segments[index-1];
 const start=(index-1)*1800,stop=start+1800;
 const {plan}=seg,t=plan.tracks,photos=data.plan.images,cues=data.plan.audio;
 check(seg.index===index&&row.index===index&&seg.startFrame===start&&seg.endFrameExclusive===stop&&seg.frames===1800&&
  plan.totalFrames===1800&&seg.segmentFingerprint===await digest({parent:pin.fingerprint,index,start,stop,segment:plan}));
 const overlap=x=>x.startFrame<stop&&x.startFrame+x.durationFrames>start;
 const match=(c,x)=>c.startFrame===Math.max(x.startFrame,start)-start&&
  c.durationFrames===Math.min(stop,x.startFrame+x.durationFrames)-Math.max(x.startFrame,start)&&
  c.sourceInFrame===Math.max(start-x.startFrame,0)&&c.sourceShot.shot===x.engineShot;
 const selected=photos.filter(overlap);
 check(t.video.length===selected.length&&t.video.every((v,i)=>v.sha256===selected[i].row.sha256&&v.enabled&&match(v,selected[i]))&&
  equal(t.video.map(x=>x.startFrame),row.pictureStarts)&&t.action.length===0);
 const active=['dialogue','foley','ambience','music'].flatMap(l=>t[l].map(x=>({...x,lane:l}))).sort((a,b)=>a.startFrame-b.startFrame);
 const indexes=cues.map((x,i)=>overlap(x)?i+1:null).filter(Boolean);
 check(equal(indexes,row.cueNumbers)&&active.length===indexes.length&&active.every((a,i)=>{
  const x=cues[indexes[i]-1],asset=s.audioAssets[indexes[i]-1];
  return a.sha256===x.sha256&&a.audioAssetId===asset.id&&a.lane===x.lane&&!a.muted&&!a.gainDb&&match(a,x);
 }));
 const bytes=from64(encoded);
 check(bytes.length===row.bytes&&await hash(bytes)===row.sha256&&row.decoder==='ffmpeg'&&row.frames===seg.frames);
 const decodeEvidence={fullDecode:true,decoder:'ffmpeg',mediaSha256:row.sha256,fingerprint:seg.segmentFingerprint,frames:seg.frames,
  mixedAudio:true,audioSources:active.map(c=>({audioAssetId:c.audioAssetId,sha256:c.sha256,fullDecode:true}))};
 const args={...pin,index};
 const r=await call('studio_attach_film_segment',{...args,segmentFingerprint:seg.segmentFingerprint,sha256:row.sha256,base64:encoded,decodeEvidence});
 check(r.receipt?.sha256===row.sha256&&r.receipt.segmentFingerprint===seg.segmentFingerprint,'Segment readback differs');
 let offset=0,parts=0;
 while(offset<bytes.length){
  const length=Math.min(262144,bytes.length-offset),part=await call('studio_read_film_segment',{...args,offset,length}),b=from64(part.base64);
  check(part.originalBytesVerified&&part.offset===offset&&part.bytes===length&&b.length===length&&
   part.receipt.sha256===row.sha256&&part.rangeSha256===await hash(b)&&part.rangeSha256===await hash(bytes.subarray(offset,offset+length)),
   'Playback bytes differ from the independently decoded segment');
  offset+=length;parts++;
 }
 return {index,frames:seg.frames,sha256:row.sha256,bytes:offset,parts,rangeReadbackVerified:true,fingerprint:pin.fingerprint};
}
export async function checkedJoin(call,data,segments){
 const {pin,listing}=await currentPlan(call,data);
 check(listing.complete,'Attach all seven original segments first');
 const out=await call('studio_prepare_film_join',pin);
 check(out.originalSegmentsReadbackVerified&&out.joinedExportVerified===false&&out.join.totalFrames===12600&&
  out.joinFingerprint===await digest(out.join)&&out.join.source.fingerprint===pin.fingerprint&&out.join.segments.length===7&&
  out.join.segments.every((x,i)=>x.sha256===segments[i].sha256&&x.frames===1800&&x.index===i+1&&x.bytes===segments[i].bytes));
 return out;
}
