import {createBatchProofJob,proofDigest} from './batch-proof-job.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=(v,m)=>{if(!v)throw Error(m)},meta={contentType:'application/json',cacheControl:'private,no-store'};
export async function durableOpeningStep({operation,phase,prefix,bucket,approval,record,current,adapter,engineRef,sceneArgs,scope,stableCurrent}){
 fail(adapter&&['register','place','readback'].includes(phase)&&['advance','finish'].includes(operation),'Exact private durable job unavailable');
 const dir=prefix+'opening-batch/v1/'+approval+'/phase-'+phase+'/',key=dir+'target.json',account=await proofDigest({prefix,source:record.source});
 async function readPhase(p){const k=prefix+'opening-batch/v1/'+approval+'/phase-'+p+'/target.json',o=await bucket.get(k);if(!o)return null;const r=await o.json();fail(o.etag&&r.approval===approval&&r.phase===p&&r.account===account&&r.seal===await proofDigest([k,r.plan]),'Exact durable target record differs');return r.plan;}
 async function readPlan(){return readPhase(phase);}
 // A lost response after the prior atomic CAS may advance only when the exact
 // deterministic target is independently observed; no duplicate write or inferred success.
 let prior=null;
 if(phase!=='register'){
  const priorPhase=phase==='place'?'register':'place',actual=await adapter.stamp();prior=await readPhase(priorPhase);
  fail(prior&&prior.target.engineRevision===actual.engineRevision&&prior.target.timelineRevision===actual.timelineRevision&&prior.target.stateSha256===actual.stateSha256,'Prior exact durable target not observed; reopen source, no retry');

 }
 let plan=await readPlan();if(phase==='place'&&(!plan||operation==='finish'))fail(await adapter.registrationCatalogMatches(prior.target),'Registration catalog readback missing; reconcile exact saved state before placement, no retry');if(!plan){fail(operation==='advance','Exact durable target is missing');const at=new Date().toISOString(),ids=record.rows.map(()=>crypto.randomUUID());plan=await adapter.prepare(phase,engineRef,sceneArgs,at,ids);fail(plan.pin.engineRevision===current.revision&&plan.pin.timelineRevision===current.timeline.revision,'Exact durable base changed');await stableCurrent();const r={approval,phase,account,plan,seal:await proofDigest([key,plan])};const put=await bucket.put(key,JSON.stringify(r),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:meta});const saved=await readPlan();fail(put&&same(saved,plan),'Durable target write conflict; reopen exact plan');}
 const io={readScope:()=>adapter.stamp(),readVersions:items=>adapter.versions(items),verifyOriginal:(item,version)=>adapter.verify(item,version)};
 const job=await createBatchProofJob({bucket,dir,account,approval,phase,pin:plan.pin,target:plan.target,items:plan.items,io});
 // Reopening a prior plan never creates a new authorization; immutable exact replay.
 await job.authorize();
 if(operation==='advance'){const result=await job.advance();await stableCurrent();return {...result,jobPhase:phase,targetStateSha256:plan.target.stateSha256,fullOriginalReadbackVerified:phase==='readback'&&result.stage==='ready'};}
 fail(phase!=='readback','Readback never applies a write');const ticket=await job.beginAtomicCommit();await stableCurrent();const out=await adapter.commit(plan,ticket);fail(out.targetStateVerified&&out.engineRevision===plan.target.engineRevision&&out.timelineRevision===plan.target.timelineRevision,'Atomic exact target not reopened');
 return {job:job.job,jobPhase:phase,stage:'committed-state',targetStateVerified:true,engineRevision:out.engineRevision,timelineRevision:out.timelineRevision,independentMediaReadbackPending:true};
}
