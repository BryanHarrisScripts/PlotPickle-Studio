"""Exact 3.1.50 private separate-picture motion patch. No singleton motion route."""
import hashlib
from pathlib import Path
BASE="31bf872094f404d9d15e25b91993bc0ef9e1e99573af6861fe01afddc4f3a0e0"
def patch(raw):
    assert hashlib.sha256(raw).hexdigest()==BASE
    s=raw.decode()
    def one(old,new):
        nonlocal s
        assert s.count(old)==1,old
        s=s.replace(old,new)
    one("const activeStudioTools=env=>[...STUDIO_TOOLS,", "const activeStudioTools=env=>[...STUDIO_TOOLS,...(env.PLOTPICKLE_SEPARATE_CAPACITY===true?[LOCAL_MOTION_TOOL]:[]),")
    one("async function studioUnlockedCall(name,args,request,env){","async function studioUnlockedCall(name,args,request,env){\n if(name===LOCAL_MOTION_TOOL.name&&env.PLOTPICKLE_SEPARATE_CAPACITY===true)return placeLocalMotion(request,env,args);")
    one("const recoveryOperations=new Set(['studio_bind_canonical_files','studio_import_project_files']);","const recoveryOperations=new Set(['studio_bind_canonical_files','studio_import_project_files','studio_place_local_motion_internal']);")
    one("STUDIO_TOOLS.some(t=>t.name===old.operation&&t.annotations?.readOnlyHint===false)","activeStudioTools(env).some(t=>t.name===old.operation&&t.annotations?.readOnlyHint===false)")
    one(" if(current.timeline.workingCopyFilm&&action.operation==='undo'"," if(action.operation==='undo'&&String(current.history.at(-1)?.operation).startsWith('source-motion-'))throw Error('Use explicit same-frame motion restore; picture inventory preserved');\n if(current.timeline.workingCopyFilm&&action.operation==='undo'")
    one("  const shot=state.shots.find(s=>s.shot===c.sourceShot?.shot&&s.sha256===c.sha256);","  const shot=state.shots.find(s=>s.shot===c.sourceShot?.shot&&s.sha256===(c.localMotion?.stillSha256??c.sha256));")
    one("  if(c.kind!=='image'||c.enabled===false||c.workingCopyApproved!==true||c.sourceShot?.block!==block", "  if(!localPictureKind(state,c,env)||c.enabled===false||c.workingCopyApproved!==true||c.sourceShot?.block!==block")
    one("  if(await verifiedBlockCandidate(request,env,state,shot)!=='verified-working-copy')throw Error('Existing working-copy creator lock no longer verified');","  if(await verifiedBlockCandidate(request,env,state,shot)!=='verified-working-copy')throw Error('Existing working-copy creator lock no longer verified');\n  if(c.localMotion)await verifyLocalMotion(request,env,state,c);")
    one("const a=c.sourceShot,s=state.shots.filter(x=>x.shot===a?.shot&&x.sha256===c.sha256),o=state.sourceClips.filter(x=>x.id===c.id&&x.sha256===c.sha256&&JSON.stringify(x.sourceShot)===JSON.stringify(a)&&x.kind==='image'&&x.workingCopyApproved===true);","const a=c.sourceShot,s=state.shots.filter(x=>x.shot===a?.shot&&x.sha256===(c.localMotion?.stillSha256??c.sha256)),o=state.sourceClips.filter(x=>x.id===c.id&&x.sha256===c.sha256&&JSON.stringify(x.sourceShot)===JSON.stringify(a)&&x.kind===c.kind&&x.workingCopyApproved===true);")
    one("if(c.kind!=='image'||c.enabled===false||c.workingCopyApproved!==true||c.imageVerified!==true||!filmShotAddress(a)","if(!localPictureKind(state,c,env)||c.enabled===false||c.workingCopyApproved!==true||!filmShotAddress(a)")
    one("  if(blocks.at(-1)!==a.block)blocks.push(a.block);","  if(c.localMotion&&!env[STRUCTURAL])await verifyLocalMotion(request,env,state,c);\n  if(blocks.at(-1)!==a.block)blocks.push(a.block);")
    one(" for(const c of state.timeline.tracks.video.filter(c=>c.enabled!==false&&c.kind==='image'&&c.workingCopyApproved===true))await verifyStudioShotLock(request,env,state,{shot:c.sourceShot.shot,ppfSha256:state.project.ppfSha256,mediaSha256:c.sha256});"," for(const c of state.timeline.tracks.video.filter(c=>c.enabled!==false&&c.workingCopyApproved===true)){if(c.localMotion){await verifyStudioShotLock(request,env,state,{shot:c.sourceShot.shot,ppfSha256:state.project.ppfSha256,mediaSha256:c.localMotion.stillSha256});await verifyLocalMotion(request,env,state,c);}else if(c.kind==='image')await verifyStudioShotLock(request,env,state,{shot:c.sourceShot.shot,ppfSha256:state.project.ppfSha256,mediaSha256:c.sha256});}")
    point="// The plugin host authorizes this file for this caller."
    impl=r"""
const LOCAL_MOTION_TOOL={name:'studio_place_local_motion_internal',description:'Private scoped engine operation',inputSchema:{type:'object'},annotations:{readOnlyHint:false}};
const localMotionKey=(request,hash)=>'studio/v1/'+encodeURIComponent(request.headers.get('oai-authenticated-user-id'))+'/local-motion/'+hash+'.json';
function localPictureKind(state,c,env){
 if(c.kind==='image')return c.imageVerified===true;
 const m=c.localMotion,r=state.reviews?.['video:'+c.sourceShot?.shot];
 return env.PLOTPICKLE_SEPARATE_CAPACITY===true&&c.kind==='video'&&c.motionVerified===true&&m?.sha256===c.sha256&&m.frames===c.durationFrames&&c.sourceFrames===m.frames&&m.stillSha256===m.originalStill?.sha256&&m.originalStill.id===c.id&&m.originalStill.startFrame===c.startFrame&&m.originalStill.durationFrames===c.durationFrames&&r?.locked===true&&r.saved===true&&r.humanApproved===true&&r.sha256===c.sha256&&r.sourcePpfSha256===state.project.ppfSha256&&r.candidateId===m.candidateId;
}
async function verifyLocalMotion(request,env,state,c){
 if(!localPictureKind(state,c,env))throw Error('Exact local motion approval differs');
 const m=c.localMotion,o=await env.BUCKET.get(localMotionKey(request,c.sha256)),r=o&&await o.json(),bytes=r&&decodeBase64(r.base64);
 if(!bytes||bytes.length!==m.bytes||await hashBytes(bytes)!==c.sha256||r.sha256!==c.sha256)throw Error('Exact local motion bytes differ');
 const d=inspectOriginalMp4(bytes);if(d.frames!==m.frames||d.fps!==24||d.width!==m.width||d.height!==m.height)throw Error('Exact local motion structure differs');
}
async function placeLocalMotion(request,env,args){
 if(env.PLOTPICKLE_SEPARATE_CAPACITY!==true||!args||args.confirmed!==true)throw Error('Private exact creator motion scope required');
 const keys='candidateId,confirmed,expectedRevision,expectedTimelineRevision,motion,operation,ppfSha256,projectId,sha256,shot,sourceRevision,stillSha256';
 if(Object.keys(args).sort().join(',')!==keys)throw Error('Exact local motion action required');
 const {state,etag}=await readState(request,env);
 if(!state.project?.sourceOnly||args.projectId!==state.project.id||args.ppfSha256!==state.project.ppfSha256||args.sourceRevision!==state.project.sourceRevision||args.expectedRevision!==state.revision||args.expectedTimelineRevision!==state.timeline.revision)throw Error('Exact current source and revisions required');
 const n=state.timeline.tracks.video.findIndex(c=>c.sourceShot?.shot===args.shot),c=state.timeline.tracks.video[n],s=state.shots.find(x=>x.shot===args.shot&&x.sha256===args.stillSha256);
 if(n<0||!s||!c||c.workingCopyApproved!==true||!Array.isArray(state.sourceClips)||JSON.stringify(state.sourceClips)!==JSON.stringify(state.timeline.tracks.video))throw Error('Exact placed original required');
 await verifyStudioShotLock(request,env,state,{shot:args.shot,ppfSha256:args.ppfSha256,mediaSha256:args.stillSha256});
 if(state.history.length>=100)throw Error('Archive private history before motion placement');
 const next=copy(state),now=new Date().toISOString();
 if(args.operation==='place'){
  if(c.kind!=='image'||c.sha256!==args.stillSha256||!args.motion||args.motion.sha256!==args.sha256||args.motion.durationFrames!==c.durationFrames)throw Error('Explicit same-frame original replacement required');
  const a=args.motion,bytes=decodeBase64(a.base64);if(bytes.length!==a.bytes||bytes.length>12*1024*1024||await hashBytes(bytes)!==args.sha256)throw Error('Exact approved MP4 bytes differ');
  const d=inspectOriginalMp4(bytes);if(d.frames!==c.durationFrames||d.fps!==24||d.width!==a.width||d.height!==a.height)throw Error('Exact same-duration decoded motion required');
  const key=localMotionKey(request,args.sha256),row={sha256:args.sha256,base64:a.base64};await env.BUCKET.put(key,JSON.stringify(row),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});const old=await env.BUCKET.get(key);if(!old||JSON.stringify(await old.json())!==JSON.stringify(row))throw Error('Exact motion original readback differs');
  const originalStill=copy(c),motion={candidateId:args.candidateId,stillSha256:args.stillSha256,sha256:args.sha256,bytes:a.bytes,frames:d.frames,width:d.width,height:d.height,originalStill};
  const replacement={...c,kind:'video',sha256:args.sha256,mime:'video/mp4',sourceFrames:d.frames,motionVerified:true,localMotion:motion};delete replacement.imageVerified;next.timeline.tracks.video[n]=replacement;next.sourceClips[n]=copy(replacement);
  next.reviews['video:'+args.shot]={status:'Approved',humanApproved:true,approvalBasis:'creator-confirmed-exact-local-motion',locked:true,saved:true,sha256:args.sha256,sourcePpfSha256:args.ppfSha256,candidateId:args.candidateId,passageIds:s.passageIds,actor:'creator',at:now};
  await verifyLocalMotion(request,env,next,replacement);
 }else if(args.operation==='restore'){
  if(c.localMotion?.candidateId!==args.candidateId||c.sha256!==args.sha256||c.localMotion.stillSha256!==args.stillSha256||args.motion!==null)throw Error('Exact placed motion required for restore');
  await verifyLocalMotion(request,env,state,c);next.timeline.tracks.video[n]=copy(c.localMotion.originalStill);next.sourceClips[n]=copy(c.localMotion.originalStill); // Retain motion approval and immutable MP4 for audit/reuse.
 }else throw Error('Unsupported local motion operation');
 next.history.push({operation:'source-motion-'+args.operation,at:now,before:{timeline:copy(state.timeline),reviews:copy(state.reviews),reviewRequests:copy(state.reviewRequests||[]),imageRequests:copy(state.imageRequests||[])}});
 next.timeline.revision++;next.timeline.renderStatus='stale';validateTimeline(next.timeline,next.sourceClips,next);if(next.timeline.totalFrames!==state.timeline.totalFrames)throw Error('Motion replacement changed picture extent');
 next.revision++;next.updatedAt=now;next.audit=[...(state.audit||[]),{operation:'source-motion-'+args.operation,shot:args.shot,mediaSha256:args.sha256,stillSha256:args.stillSha256,at:now}];
 const put=await env.BUCKET.put(keyFor(request),JSON.stringify(next),{onlyIf:{etagMatches:etag},httpMetadata:{contentType:'application/json'}});if(!put)throw Error('Concurrent Studio revision changed');
 const reopened=(await readState(request,env)).state;if(reopened.revision!==next.revision||JSON.stringify(reopened.timeline)!==JSON.stringify(next.timeline)||JSON.stringify(reopened.sourceClips)!==JSON.stringify(next.sourceClips)||JSON.stringify(reopened.reviews)!==JSON.stringify(next.reviews)||reopened.sourceDocument!==state.sourceDocument)throw Error('Exact motion placement readback differs');
 return {readbackVerified:true,engineRevision:reopened.revision,timelineRevision:reopened.timeline.revision,clip:reopened.timeline.tracks.video[n],nativePpfModified:false};
}
"""
    one(point,impl+"\n"+point)
    return s.encode()
if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_bytes(patch(p.read_bytes()))