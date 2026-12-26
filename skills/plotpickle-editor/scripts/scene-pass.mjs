import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isAbsolute} from 'node:path';

const hash=x=>createHash('sha256').update(x).digest('hex');
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,sorted(v)])):x;
const fp=x=>hash(JSON.stringify(sorted(x)));
const equal=(a,b)=>fp(a)===fp(b);
const need=(condition,message)=>{if(!condition)throw Error(message);};
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const lanes=['video','dialogue','action','foley','ambience','music'],addLanes=['foley','ambience','music'];
const pin=s=>({projectId:s.project?.id,ppfSha256:s.project?.ppfSha256,sourceRevision:s.project?.sourceRevision,studioRevision:s.revision,timelineRevision:s.timeline?.revision,block:s.timeline?.workingCopyBlock});
const unchangedKeys=['project','sourceDocument','sourceClips','shots','referenceAssets','assets','firstImageDrafts','imageCandidates','beats'];
const stableField=(s,k)=>k==='shots'?s.shots.map(({beat,...raw})=>raw):s[k];
const baselineProjection=s=>({pin:pin(s),unchanged:Object.fromEntries(unchangedKeys.map(k=>[k,stableField(s,k)===undefined?null:fp(stableField(s,k))])),timeline:s.timeline,assets:s.audioAssets||[],reviews:s.reviews||{},audit:s.audit||[]});
const clipKey=(lane,shot,sha,start,duration,sourceIn,gain)=>({lane,shot,sha256:sha,startFrame:start,durationFrames:duration,sourceInFrame:sourceIn,gainDb:gain});
const placement=(lane,c)=>clipKey(lane,c.sourceShot?.shot,c.sha256,c.startFrame,c.durationFrames,c.sourceInFrame,c.gainDb);
const lock=(s,a)=>{const r=s.reviews?.['audio:'+a.id];return r?.locked===true&&r?.saved===true&&r?.humanApproved===true&&r?.sha256===a.sha256&&r?.sourcePpfSha256===s.project?.ppfSha256;};
const candidateKey=c=>c.shot+':'+c.sha256;
const assetMatch=(a,c,p)=>a.shot===c.shot&&a.sha256===c.sha256&&a.projectId===p.projectId&&a.ppfSha256===p.ppfSha256&&a.sourceRevision===p.sourceRevision&&a.mediaVerified===true&&a.mime===c.mime&&a.sampleRate===c.sampleRate&&a.channels===c.channels&&a.samples===c.samples&&equal(a.passageIds,c.passageIds)&&a.decodeEvidence?.fullDecode===true&&a.decodeEvidence?.mediaSha256===c.sha256;
const localArtifact=r=>{need(typeof r.output==='string'&&isAbsolute(r.output),'Exact local output path required');const bytes=fs.readFileSync(r.output);need(bytes.length===r.bytes&&hash(bytes)===r.sha256,'Local rendered output changed');};
const activeAudio=plan=>(plan.audioAssets||[]).filter(a=>lanes.slice(1).some(l=>plan.tracks[l].some(c=>c.audioAssetId===a.id&&!c.muted)));
const pictureEvidence=(r,plan)=>plan.tracks.video.filter(c=>c.enabled!==false).every(c=>r.sourceEvidence?.some(s=>s.clipId===c.id&&s.sha256===c.sha256&&s.frames===1&&s.fullDecode===true&&s.heldFrames===c.durationFrames&&s.holdFps===24));
const preparedMatches=(prepared,s)=>{
 const p=prepared?.plan,t=s.timeline;
 need(p?.schema==='plotpickle.render-plan.v1'&&p.approval==='editorial-draft-only'&&p.previewOnly!==true&&hash(JSON.stringify(p))===prepared.fingerprint&&prepared.nativePpfModified===false&&prepared.studioRevision===s.revision,'Expected exact host-prepared plan, no synthetic approval flags');
 need(p.projectId===s.project.id&&p.ppfSha256===s.project.ppfSha256&&p.sourceRevision===s.project.sourceRevision&&p.timelineRevision===t.revision&&p.fps===24&&p.totalFrames===t.totalFrames&&p.width===(t.width||1920)&&p.height===(t.height||1080)&&lanes.every(l=>equal(p.tracks[l],t.tracks[l])),'Host plan and state differ');
 for(const a of p.audioAssets||[]){const matches=(s.audioAssets||[]).filter(x=>x.id===a.id);need(matches.length===1&&matches[0].sha256===a.sha256&&matches[0].samples===a.samples&&matches[0].sampleRate===a.sampleRate&&matches[0].channels===a.channels&&lock(s,matches[0]),'Existing bound audio is not exact and locked');}
 return p;
};
export function propose({state,prepared,brief,candidates}){
 const p=pin(state),t=state.timeline,source=preparedMatches(prepared,state);
 need(typeof brief==='string'&&brief.trim().length>0&&brief.length<=1600&&integer(p.block,1,24)&&hex(p.ppfSha256)&&integer(p.sourceRevision,0,Number.MAX_SAFE_INTEGER)&&integer(t.totalFrames,1,7200),'One selected source-backed Block and focused creative brief required');
 need(source.tracks.video.length>0&&source.tracks.video.every(c=>c.enabled!==false&&c.sourceShot?.block===p.block&&c.kind==='image'&&c.mime==='image/png'&&c.imageVerified===true&&c.workingCopyApproved===true),'This Scene Pass requires independently locked working-copy PNG picture; no picture change');
 need(Array.isArray(candidates)&&candidates.length>=1&&candidates.length<=4,'One to four scoped prospective sound placements');
 const normalized=[],seen=new Set();
 for(const c of candidates){
  need(typeof c.label==='string'&&c.label.trim()&&c.label.length<=160&&addLanes.includes(c.lane)&&hex(c.sha256)&&['audio/wav','audio/mpeg'].includes(c.mime)&&integer(c.shot,1,2400)&&integer(c.sampleRate,8000,192000)&&integer(c.channels,1,2)&&integer(c.samples,1,c.sampleRate*600)&&integer(c.startFrame,0,t.totalFrames-1)&&integer(c.durationFrames,1,t.totalFrames-c.startFrame)&&integer(c.sourceInFrame,0,14400)&&Number.isFinite(c.gainDb)&&c.gainDb>=-60&&c.gainDb<=12&&(c.sourceInFrame+c.durationFrames)*c.sampleRate<=c.samples*24,'Invalid candidate bytes, gain, lane or trim');
  const sh=state.shots.filter(x=>x.shot===c.shot&&x.address?.block===p.block);
  need(sh.length===1&&sh[0].origin==='studio-working-copy'&&Array.isArray(sh[0].passageIds)&&sh[0].passageIds.length&&equal(c.passageIds,sh[0].passageIds)&&source.tracks.video.some(x=>x.sourceShot?.shot===c.shot&&x.sha256===sh[0].sha256),'Candidate must link to exact existing picture and passages');
  const item={...clipKey(c.lane,c.shot,c.sha256,c.startFrame,c.durationFrames,c.sourceInFrame,c.gainDb),label:c.label,mime:c.mime,sampleRate:c.sampleRate,channels:c.channels,samples:c.samples,passageIds:[...c.passageIds]};
  need(!seen.has(candidateKey(item)),'Duplicate candidate in Scene Pass');seen.add(candidateKey(item));
  need(!t.tracks[item.lane].some(x=>x.sourceShot?.shot===item.shot&&x.sha256===item.sha256&&x.startFrame===item.startFrame&&x.durationFrames===item.durationFrames&&x.sourceInFrame===item.sourceInFrame),'Exact placement already exists; preserve rather than add');
  const matches=(state.audioAssets||[]).filter(a=>a.shot===item.shot&&a.sha256===item.sha256);
  need(matches.length<=1&&(!matches.length||assetMatch(matches[0],item,p)),'Existing duplicate or inconsistent candidate');
  normalized.push(item);
 }
 const proposal={schema:'plotpickle.scene-pass-proposal.v1',scope:p,brief,baseFingerprint:fp(baselineProjection(state)),basePreparedFingerprint:prepared.fingerprint,candidates:normalized};
 const previewPlan=structuredClone(source);previewPlan.previewOnly=true;previewPlan.audio='verified-audio-mix-48k';previewPlan.audioAssets=previewPlan.audioAssets||[];
 for(let i=0;i<normalized.length;i++){
  const c=normalized[i],id='scene-pass-preview-'+i;
  previewPlan.audioAssets.push({id,sha256:c.sha256,mime:c.mime,sampleRate:c.sampleRate,channels:c.channels,samples:c.samples});
  previewPlan.tracks[c.lane].push({id,kind:'audio',label:c.label,audioAssetId:id,sha256:c.sha256,sourceShot:{shot:c.shot},passageIds:c.passageIds,startFrame:c.startFrame,durationFrames:c.durationFrames,sourceInFrame:c.sourceInFrame,gainDb:c.gainDb,muted:false});
 }
 return {proposal,previewPrepared:{plan:previewPlan,fingerprint:hash(JSON.stringify(previewPlan)),studioRevision:state.revision,nativePpfModified:false},previewOnly:true};
}
export function review({state,prepared,brief,candidates,previewReceipt}){
 const {proposal,previewPrepared}=propose({state,prepared,brief,candidates});
 const r=previewReceipt,e=r?.decodeEvidence;
 need(r?.approval==='scene-pass-review-preview-only'&&r.nativePpfModified===false&&equal(r.plan,previewPrepared.plan)&&r.fingerprint===previewPrepared.fingerprint&&hex(r.sha256)&&e?.fullDecode===true&&e.mediaSha256===r.sha256&&e.fingerprint===r.fingerprint&&e.frames===state.timeline.totalFrames&&e.mixedAudio===true&&activeAudio(previewPrepared.plan).every(a=>e.audioSources?.some(x=>x.audioAssetId===a.id&&x.sha256===a.sha256&&x.fullDecode===true)),'Review requires a real exact offline preview receipt');
 need(pictureEvidence(r,previewPrepared.plan),'Exact preview picture decode/hold evidence required');localArtifact(r);
 const reviewed={...proposal,preview:{sha256:r.sha256,fingerprint:r.fingerprint,frames:e.frames}};
 return {reviewed,reviewedFingerprint:fp(reviewed),approval:'not-authorized'};
}
export function next({baseline,state,reviewed,reviewedFingerprint,authorization,prepared,finalReceipt,renderReadback}){
 const p=reviewed.scope,b=baselineProjection(baseline),current=pin(state),t=state.timeline;
 need(reviewed.schema==='plotpickle.scene-pass-proposal.v1'&&fp(reviewed)===reviewedFingerprint&&fp(b)===reviewed.baseFingerprint&&hex(reviewed.preview?.sha256)&&authorization?.confirmed===true&&authorization.reviewedFingerprint===reviewedFingerprint&&typeof authorization.creatorDecisionRef==='string'&&authorization.creatorDecisionRef.trim(),'No exact externally recorded creator authorization; do not write');
 need(equal(p,b.pin)&&['projectId','ppfSha256','sourceRevision','block'].every(k=>p[k]===current[k])&&unchangedKeys.every(k=>(stableField(state,k)===undefined?null:fp(stableField(state,k)))===b.unchanged[k])&&t.fps===baseline.timeline.fps&&t.totalFrames===baseline.timeline.totalFrames&&t.width===baseline.timeline.width&&t.height===baseline.timeline.height,'Source, picture, or Block scope changed');
 const assets=state.audioAssets||[],baseAssets=baseline.audioAssets||[],baseReviews=baseline.reviews||{},reviews=state.reviews||{};
 need(baseAssets.every(a=>assets.some(x=>equal(x,a)))&&new Set(assets.map(a=>a.id)).size===assets.length,'Existing candidate changed or duplicated');
 const matches=new Map(),allowedNewAssets=new Set(),allowedChanges=new Set(),expectedTracks=structuredClone(baseline.timeline.tracks),steps=[],completed=[];
 let encounteredPending=false,added=0;
 const step=(operation,c,asset,done)=>{
  if(done){need(!encounteredPending,'Out-of-order writes; inspect partial failure before retry');completed.push({operation,sha256:c.sha256,assetId:asset?.id||null});}
  else{encounteredPending=true;steps.push({operation,candidate:c,assetId:asset?.id||null});}
 };
 for(const c of reviewed.candidates){
  const old=baseAssets.filter(a=>a.shot===c.shot&&a.sha256===c.sha256),found=assets.filter(a=>a.shot===c.shot&&a.sha256===c.sha256);
  need(old.length<=1&&found.length<=1&&(!found.length||assetMatch(found[0],c,p)),'Candidate hash, provenance, decode evidence or source changed');
  const a=found[0],prior=old[0];if(a){matches.set(candidateKey(c),a);if(!prior)allowedNewAssets.add(a.id);allowedChanges.add('audio:'+a.id);}
  if(!prior)step('import-audio',c,a,!!a);
  const priorLocked=prior&&lock(baseline,prior),nowLocked=a&&lock(state,a);
  need(!priorLocked||nowLocked,'Existing creator lock changed');
  if(!priorLocked)step('lock-audio',c,a,!!nowLocked);
  if(a&&!nowLocked){const key='audio:'+a.id;need(equal(reviews[key]??null,baseReviews[key]??null),'Unexpected candidate review change');}
  const dest=t.tracks[c.lane].filter(x=>!baseline.timeline.tracks[c.lane].some(z=>z.id===x.id)&&x.audioAssetId===a?.id);
  need(dest.length<=1,'Duplicate new audio placements');
  if(dest.length){const x=dest[0];need(nowLocked&&equal(placement(c.lane,x),clipKey(c.lane,c.shot,c.sha256,c.startFrame,c.durationFrames,c.sourceInFrame,c.gainDb))&&equal(x.passageIds,c.passageIds)&&x.binding==='verified-audio'&&x.muted===false&&x.reviewRequired===false,'Recorded placement changed from reviewed scope');expectedTracks[c.lane].push(x);added++;}
  step('attach-audio',c,a,!!dest.length);
 }
 need(assets.every(a=>baseAssets.some(x=>x.id===a.id)||allowedNewAssets.has(a.id)),'Unexpected asset import');
 need(Object.keys({...reviews,...baseReviews}).every(k=>allowedChanges.has(k)||equal(reviews[k]??null,baseReviews[k]??null)),'Other review changed');
 need(lanes.every(l=>equal(t.tracks[l],expectedTracks[l]))&&t.revision===baseline.timeline.revision+added,'Existing picture/voice/other tracks changed or duplicate placement');
 const attached= !equal(t.render??null,baseline.timeline.render??null);
 const audit=state.audit||[],oldAudit=baseline.audit||[];
 const expectAudit=[...completed.map(s=>s.operation),...(attached?['attach-render']:[])];
 need(audit.length===oldAudit.length+expectAudit.length&&equal(audit.slice(0,oldAudit.length),oldAudit)&&equal(audit.slice(oldAudit.length).map(a=>a.operation),expectAudit)&&state.revision===baseline.revision+expectAudit.length,'Revision or audit drift; re-review instead of retry');
 for(let i=0;i<completed.length;i++){const c=completed[i],a=audit[oldAudit.length+i];need(c.operation==='import-audio'?a.sha256===c.sha256&&a.audioAssetId===c.assetId:a.mediaSha256===c.sha256,'Audit media identity differs');}
 need(!attached||steps.length===0,'Unexpected early render attachment');
 if(steps.length){need(!attached,'Unexpected render replacement');const s=steps[0],c=s.candidate,common={expectedRevision:state.revision,ppfSha256:p.ppfSha256};
  if(s.operation==='import-audio')return {status:'next',tool:'studio_import_audio',args:{...common,shot:c.shot,label:c.label,mime:c.mime,sha256:c.sha256},requires:'Exact original bytes and independently verified decode evidence; supply them, never infer them',completed};
  const action={...common,operation:s.operation,audioAssetId:s.assetId,mediaSha256:c.sha256};
  if(s.operation==='attach-audio')Object.assign(action,{lane:c.lane,startFrame:c.startFrame,durationFrames:c.durationFrames,sourceInFrame:c.sourceInFrame,gainDb:c.gainDb,label:c.label});
  return {status:'next',tool:'studio_apply_action',args:action,completed};
 }
 if(!prepared)return {status:'next',tool:'studio_prepare_render',args:{},completed};
 const final=preparedMatches(prepared,state);
 if(!finalReceipt&&!attached)return {status:'render-local',prepared,completed};
 const r=finalReceipt,e=r?.decodeEvidence;
 need(r?.approval==='editorial-draft-only'&&r.nativePpfModified===false&&r.fingerprint===prepared.fingerprint&&equal(r.plan,final)&&hex(r.sha256)&&e?.fullDecode===true&&e.mediaSha256===r.sha256&&e.fingerprint===r.fingerprint&&e.frames===t.totalFrames&&e.mixedAudio===true&&activeAudio(final).every(a=>e.audioSources?.some(s=>s.audioAssetId===a.id&&s.sha256===a.sha256&&s.fullDecode===true)),'Exact final native-plan render receipt required, never attach the review preview');
 need(pictureEvidence(r,final),'Exact final picture decode/hold evidence required');
 if(attached){need(t.renderStatus==='current'&&t.render.sha256===r.sha256&&t.render.fingerprint===prepared.fingerprint&&renderReadback?.sha256===r.sha256&&renderReadback?.fingerprint===prepared.fingerprint&&renderReadback?.dataUrl&&hash(Buffer.from(renderReadback.dataUrl.split(',')[1],'base64'))===r.sha256,'Attached native render requires independent exact byte readback');return {status:'complete',renderSha256:r.sha256,frames:t.totalFrames,sourceRevision:p.sourceRevision,studioRevision:state.revision,timelineRevision:t.revision,approval:'editorial-draft-only',completed};}
 localArtifact(r);return {status:'next',tool:'studio_attach_render',args:{expectedRevision:state.revision,ppfSha256:p.ppfSha256,fingerprint:prepared.fingerprint,sha256:r.sha256,decodeEvidence:e},requires:'Supply exact final MP4 bytes; independently read back after attachment',completed};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {operation,...request}=JSON.parse(fs.readFileSync(0,'utf8'));
 const fn={propose,review,next}[operation];need(fn,'Choose propose, review or next');
 process.stdout.write(JSON.stringify(fn(request))+'\n');
}
