from pathlib import Path
from hashlib import sha256
import sys
# Exact 3.1.54 engine-only patch; no new public tool/request dispatch.
def patch(data):
 if sha256(data).hexdigest() not in {'9c7e8ce1246ab7a2f2cc441a0023e13c8301b9a35c8f2f48e8d41a7f2f12da81','7a271e735a96add277fe501aa4eaed46468ed361adad0dcd36c5c843130b35ef'}:raise ValueError('Exact locked 3.1.54 kit or deployed Site engine required')
 def replace(old,new):
  nonlocal data
  old=old.encode();new=new.encode()
  if data.count(old)!=1:raise ValueError("Unexpected exact 3.1.54 engine anchor")
  data=data.replace(old,new,1)
 replace("async function cloudFilmSegment(request,env,args,operation){","async function cloudFilmSegment(request,env,args,operation,verifyOriginals=operation!=='read'||args.offset===0){")
 replace("await filmSegmentPlan(request,env,args,operation!=='read'||args.offset===0)","await filmSegmentPlan(request,env,args,verifyOriginals)")
 replace("export default {async fetch(request,env){","""// Private in-process capability. Never registered as a tool or HTTP route.
async function separateCriticalSources(request,env,expected){
 authorizeStudio(request);
 if(env.PLOTPICKLE_SEPARATE_CAPACITY!==true)throw Error('Separate-only verification required');
 const {state}=await readState(request,env),view=decorate(state);
 if(state.revision!==expected.revision||state.timeline.revision!==expected.timeline.revision||state.sourceDocument!==expected.sourceDocument||state.project.id!==expected.project.id||state.project.ppfSha256!==expected.project.ppfSha256||['shots','firstImageDrafts','reviews','sourceClips','timeline','audioAssets'].some(k=>JSON.stringify(view[k])!==JSON.stringify(expected[k])))throw Error('Exact source changed before critical verification');
 for(const shot of state.shots){
  const args={shot:shot.shot,ppfSha256:state.project.ppfSha256,mediaSha256:shot.sha256};
  if(state.reviews?.['image:'+shot.shot]?.locked)await verifyStudioShotLock(request,env,state,args);
  else await verifyStudioShotBytes(request,env,state,args.shot,args.ppfSha256,args.mediaSha256);
 }
 for(const clip of state.timeline.tracks.video)if(clip.localMotion)await verifyLocalMotion(request,env,state,clip);
 for(const asset of state.audioAssets??[]){const r=await readAudio(request,env,{audioAssetId:asset.id});if(!r.readbackVerified||r.asset.sha256!==asset.sha256||r.asset.bytes!==asset.bytes||state.reviews?.['audio:'+asset.id]?.locked&&r.locked!==true)throw Error('Exact audio original changed before critical verification');}
}
export default {prepareSeparateStructuralRender:prepareRender,async planSeparateSegmentStructure(request,env,args){
 authorizeStudio(request);
 if(env.PLOTPICKLE_SEPARATE_CAPACITY!==true)throw Error('Separate-only segment structure required');
 const r=await filmSegmentPlan(request,env,args,false);return {segments:r.rows};
},async readSeparateSegmentRange(request,env,args){
 authorizeStudio(request);
 if(env.PLOTPICKLE_SEPARATE_CAPACITY!==true)throw Error('Separate-only segment range required');
 return cloudFilmSegment(request,env,args,'read',false);
},verifySeparateCriticalSources:separateCriticalSources,async fetch(request,env){""")
 return data
if __name__=='__main__':
 p=Path(sys.argv[1]);out=Path(sys.argv[2]);data=p.read_bytes()
 expected='9c7e8ce1246ab7a2f2cc441a0023e13c8301b9a35c8f2f48e8d41a7f2f12da81'
 if sha256(data).hexdigest()!=expected:raise ValueError('Exact locked 3.1.54 engine bytes required')
 out.write_bytes(patch(data));print(sha256(out.read_bytes()).hexdigest())
