import {createMediaVerifier,digest} from './scene-media.mjs';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=(v,m)=>{if(!v)throw Error(m)},int=x=>Number.isSafeInteger(x)&&x>=0;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
// Only already placed, approved, exact PCM ambience within this unchanged picture slot.
export async function proveBoundAmbience(state,r,c,req,env,io){
 const all=state.audioAssets??[],found=all.filter(a=>a.workingCopyId===r.id||a.workingCopyImageSha256===r.sha256||a.shot===c.sourceShot.shot);
 fail(found.length===1,'Exactly one approved bound ambience required');
 const a=found[0],review=state.reviews['audio:'+a.id],clips=Object.entries(state.timeline.tracks).flatMap(([lane,rows])=>rows.filter(x=>x.audioAssetId===a.id||(x.audioAssetId&&x.sourceShot?.shot===a.shot)).map(clip=>({lane,clip})));
 fail(all.filter(x=>x.id===a.id).length===1&&a.workingCopyId===r.id&&a.workingCopyImageSha256===r.sha256&&a.projectId===r.projectId&&a.sourceRevision===r.sourceRevision&&a.ppfSha256===r.ppfSha256&&a.shot===c.sourceShot.shot&&eq(a.passageIds,r.passageIds)&&a.mediaVerified===true&&a.mime==='audio/wav'&&a.codec==='pcm'&&hex(a.sha256)&&int(a.bytes)&&a.bytes>0&&int(a.samples)&&a.samples>0&&int(a.sampleRate)&&a.sampleRate>0,'Exact bound PCM source differs');
 fail(a.decodeEvidence?.fullDecode===true&&a.decodeEvidence.mediaSha256===a.sha256&&a.decodeEvidence.samples===a.samples&&a.decodeEvidence.channels===a.channels&&a.decodeEvidence.sampleRate===a.sampleRate,'Exact prior decode evidence required');
 fail(review?.status==='Approved'&&review.humanApproved===true&&review.saved===true&&review.locked===true&&!review.flag&&review.sha256===a.sha256&&review.sourcePpfSha256===a.ppfSha256&&eq(review.passageIds,a.passageIds),'Exact prior sound approval required');
 fail(clips.length===1&&clips[0].lane==='ambience','Exactly one ambience placement required');
 const x=clips[0].clip;
 fail(state.timeline.fps===24&&int(c.startFrame)&&int(c.durationFrames)&&c.durationFrames>0&&x.audioAssetId===a.id&&x.sha256===a.sha256&&x.sourceShot?.shot===a.shot&&eq(x.passageIds,a.passageIds)&&x.binding==='verified-audio'&&x.reviewRequired===false&&x.muted===false&&int(x.startFrame)&&int(x.durationFrames)&&x.durationFrames>0&&int(x.sourceInFrame)&&x.startFrame>=c.startFrame&&x.startFrame+x.durationFrames<=c.startFrame+c.durationFrames&&(x.sourceInFrame+x.durationFrames)*a.sampleRate<=a.samples*24&&Number.isFinite(x.gainDb)&&x.gainDb>=-60&&x.gainDb<=12,'Exact unchanged ambience placement required');
 const item={kind:'audio',sha256:a.sha256,mime:a.mime,bytes:a.bytes,codec:a.codec,channels:a.channels,sampleRate:a.sampleRate,samples:a.samples};
 const verifier=createMediaVerifier(io),[version]=await verifier.metadata(req,env,[item]),proof=await verifier.prove(req,env,item,version);
 const plan={schema:'plotpickle.exact-bound-ambience.v1',projectId:r.projectId,ppfSha256:r.ppfSha256,sourceRevision:r.sourceRevision,engineRevision:state.revision,timelineRevision:state.timeline.revision,picture:{id:r.id,sha256:r.sha256,clipId:c.id,startFrame:c.startFrame,durationFrames:c.durationFrames},asset:a,review,placement:x,storageProof:proof};
 return {plan,planSha256:await digest(plan)};
}
export const sameAmbience=(prior,next)=>eq({...prior.asset,workingCopyId:next.asset.workingCopyId,workingCopyImageSha256:next.asset.workingCopyImageSha256},next.asset)&&eq(prior.review,next.review)&&eq(prior.placement,next.placement)&&eq(prior.storageProof,next.storageProof);

// Historical proof has no dependence on the active audio edit or classification.
// Revalidate the exact immutable archived snapshot and independently reopen its PCM
// storage object. The archive plan digest and storage version must still match.
export async function proveArchivedAmbience(lineage,r,c,req,env,io){
 fail(lineage?.schema==='plotpickle.exact-bound-ambience-lineage.v1'&&lineage.confirmed===true&&hex(lineage.planSha256)&&lineage.prior?.schema==='plotpickle.exact-bound-ambience.v1'&&await digest(lineage.prior)===lineage.planSha256,'Exact archived ambience lineage required');
 const p=lineage.prior;
 fail(int(p.engineRevision)&&int(p.timelineRevision)&&p.asset?.id&&p.review&&p.placement,'Archived ambience snapshot incomplete');
 // This is explicitly the historical snapshot, not a claim about current state.
 const archived={revision:p.engineRevision,audioAssets:[p.asset],reviews:{['audio:'+p.asset.id]:p.review},timeline:{revision:p.timelineRevision,fps:24,tracks:{ambience:[p.placement]}}};
 const independently=await proveBoundAmbience(archived,r,c,req,env,io);
 fail(independently.planSha256===lineage.planSha256&&eq(independently.plan,p),'Archived ambience original/approval/placement proof changed');
 return {archivedOriginalVerified:true,archivedAmbienceSha256:p.asset.sha256,archivedAmbienceAssetId:p.asset.id,archivedAmbiencePlanSha256:independently.planSha256,archivedAmbienceStorageProof:independently.plan.storageProof};
}
