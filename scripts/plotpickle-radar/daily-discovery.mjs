import {runOssChannel} from "../../lib/verification/plotpickle-radar/oss-channel.mjs";
import {runExternalChannel} from "../../lib/verification/plotpickle-radar/external-channels.mjs";
import {selectDailyFindings} from "./daily-report.mjs";
import {ossPublicationKeys} from "./publication-history.mjs";
export async function discoverDaily({contract,token,now=new Date(),date,previous=[],observed={},runOss=runOssChannel,runExternal=runExternalChannel}){
 const keys=ossPublicationKeys(previous);
 const exclusion={excludePublishedIds:[...keys.ids].filter(id=>/^github:\d+$/.test(id)).map(id=>id.slice(7)),excludePublishedUrls:[...keys.urls]};
 const passes=[await runOss({contract,token,now,queryPass:0,...exclusion})], external={};
 for(const c of contract.channels.filter(c=>c.id!=="oss"))external[c.id]=c.enabledInPreview?await runExternal(c.id,{now}):{status:"disabled",candidates:[]};
 const select=()=>selectDailyFindings({candidates:[...passes.flatMap(p=>p.candidates),...Object.values(external).flatMap(p=>p.candidates)],previous,contract,evaluationLimit:true});
 let selection=select();
 const policy=contract.discoveryAllocation.ossRefill;
 for(let pass=1;selection.selectedCount<contract.report.targetDailyFindings&&pass<=policy.maxAdditionalPasses;pass++){
  if(passes.some(p=>p.status==="unavailable"||p.diagnostics?.searchFailures?.length||p.diagnostics?.executedQueryCount!==p.diagnostics?.queryCount))break;
  const missingHeadings=[...Object.entries(selection.selected).filter(([,items])=>items.length<3).map(([p])=>p),...(selection.technology.length<3?["technology"]:[])];
  const result=await runOss({contract,token,now,queryPass:pass,missingHeadings,...exclusion,excludeEnrichedIds:[...new Set(passes.flatMap(p=>p.enrichedIds??[]))]});passes.push(result);selection=select();
 }
 const observedOssIds=[...new Set(passes.flatMap(p=>p.observedOssIds??[]))].sort();
 selection.observedOssIds=observedOssIds;
 const yesterday=new Date(date+"T00:00:00Z");yesterday.setUTCDate(yesterday.getUTCDate()-1);
 const yesterdayDate=yesterday.toISOString().slice(0,10);
 const reviewed=new Map(previous.map(x=>[x.id,x.fingerprint]));
 const history={firstSeen:0,seenYesterday:0,seenEarlier:0,historyCoverage:"public candidate history from detailed-report upgrade; prior published IDs also recognized",unchangedSuppressed:new Set(selection.rejected.filter(x=>["unchanged-history","previously-published-oss"].includes(x.reason)).map(x=>x.id)).size};
 for(const id of observedOssIds){const last=observed[id];if(last===yesterdayDate)history.seenYesterday++;else if(last||reviewed.has(id))history.seenEarlier++;else history.firstSeen++;}
 for(const c of [...Object.values(selection.selected).flat(),...selection.technology])c.reviewHistory=reviewed.has(c.id)?"Previously published; fingerprint changed": "First published review in available history";
 const diagnostics={passes:passes.map(p=>p.diagnostics??{reason:p.reason}),history,external:Object.fromEntries(Object.entries(external).map(([k,v])=>[k,v.diagnostics??{}])),uniqueRetainedOss:observedOssIds.length};
 const channelStatus={oss:passes.every(p=>p.status==="ok")?"ok":passes.some(p=>["ok","partial"].includes(p.status))?"partial":"unavailable",...Object.fromEntries(Object.entries(external).map(([k,v])=>[k,v.status]))};
 const ossDiagnostics={queryCount:passes.reduce((n,p)=>n+(p.diagnostics?.queryCount??0),0),executedQueryCount:passes.reduce((n,p)=>n+(p.diagnostics?.executedQueryCount??0),0),readmeRetrievalSuccesses:passes.reduce((n,p)=>n+(p.diagnostics?.readmeRetrievalSuccesses??0),0),passes:passes.length,complete:passes.every(p=>p.status!=="unavailable"&&p.diagnostics?.queryCount>0&&p.diagnostics?.queryCount===p.diagnostics?.executedQueryCount)};
 return {selection,channelStatus,diagnostics,ossDiagnostics,externalDiagnostics:diagnostics.external};
}
export function assertFullReport(selection,contract){
 if(selection.selectedCount!==contract.report.targetDailyFindings)throw Error("Radar report incomplete: "+selection.selectedCount+"/12; bounded OSS refill exhausted; no partial production report published.");
 if(selection.ossCount*100<selection.selectedCount*70||selection.supplementalCount>3)throw Error("Radar source balance failed");
}
