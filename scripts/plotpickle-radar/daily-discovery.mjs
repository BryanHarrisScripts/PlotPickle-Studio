import {runOssChannel} from "../../lib/verification/plotpickle-radar/oss-channel.mjs";
import {runExternalChannel} from "../../lib/verification/plotpickle-radar/external-channels.mjs";
import {selectDailyFindings} from "./daily-report.mjs";
import {ossPublicationKeys} from "./publication-history.mjs";
export async function discoverDaily({contract,token,now=new Date(),date,previous=[],observed={},legacyHistory=null,runOss=runOssChannel,runExternal=runExternalChannel}){
 const keys=ossPublicationKeys(previous,legacyHistory);
 const exclusion={excludePublishedIds:[...keys.ids].filter(id=>/^github:\d+$/.test(id)).map(id=>id.slice(7)),excludePublishedUrls:[...keys.urls]};
 const passes=[await runOss({contract,token,now,queryPass:0,...exclusion})], external={};
 for(const c of contract.channels.filter(c=>c.id!=="oss"))external[c.id]=c.enabledInPreview?await runExternal(c.id,{now}):{status:"disabled",candidates:[]};
 const select=()=>selectDailyFindings({candidates:[...passes.flatMap(p=>p.candidates),...Object.values(external).flatMap(p=>p.candidates)],previous,legacyHistory,contract,evaluationLimit:true});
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
 const history={firstSeen:0,seenYesterday:0,seenEarlier:0,historyCoverage:legacyHistory?"all available Studio publication states plus verified confidential legacy seed":"Studio publication history only; legacy seed not verified",legacyCoverage:legacyHistory?.coverage??{status:"missing"},unchangedSuppressed:new Set(selection.rejected.filter(x=>["unchanged-history","previously-published-oss"].includes(x.reason)).map(x=>x.id)).size};
 for(const id of observedOssIds){const last=observed[id];if(last===yesterdayDate)history.seenYesterday++;else if(last||reviewed.has(id))history.seenEarlier++;else history.firstSeen++;}
 for(const c of [...Object.values(selection.selected).flat(),...selection.technology])c.reviewHistory=reviewed.has(c.id)?"Previously published; fingerprint changed": "First published review in available history";
 const diagnostics={passes:passes.map(p=>p.diagnostics??{reason:p.reason}),history,shortfall:{target:contract.report.targetDailyFindings,actual:selection.selectedCount,reason:selection.selectedCount<contract.report.targetDailyFindings?"bounded qualified unseen candidate pool exhausted":"target reached"},external:Object.fromEntries(Object.entries(external).map(([k,v])=>[k,v.diagnostics??{}])),uniqueRetainedOss:observedOssIds.length};
 const channelStatus={oss:passes.every(p=>p.status==="ok")?"ok":passes.some(p=>["ok","partial"].includes(p.status))?"partial":"unavailable",...Object.fromEntries(Object.entries(external).map(([k,v])=>[k,v.status]))};
 const ossDiagnostics={queryCount:passes.reduce((n,p)=>n+(p.diagnostics?.queryCount??0),0),executedQueryCount:passes.reduce((n,p)=>n+(p.diagnostics?.executedQueryCount??0),0),readmeRetrievalSuccesses:passes.reduce((n,p)=>n+(p.diagnostics?.readmeRetrievalSuccesses??0),0),passes:passes.length,complete:passes.every(p=>p.status!=="unavailable"&&p.diagnostics?.queryCount>0&&p.diagnostics?.queryCount===p.diagnostics?.executedQueryCount)};
 return {selection,channelStatus,diagnostics,ossDiagnostics,externalDiagnostics:diagnostics.external};
}
export function assertPublishableReport(selection,contract){
 const groups=[...Object.values(selection.selected),selection.technology],items=groups.flat();
 const policy=contract.report.sourcePolicy;
 if(!items.length||items.length!==selection.selectedCount||items.length>contract.report.maxDailyFindings)throw Error("Radar report incomplete: no qualified publishable findings or invalid report count");
 if(new Set(items.map(c=>c.id)).size!==items.length||new Set(items.map(c=>c.sourceUrl.toLowerCase())).size!==items.length)throw Error("Radar duplicate findings");
 const oss=items.filter(c=>c.channel==="oss");
 if(oss.some(c=>c.ossLicenseSignal!==true||c.rightsStatus==="reference-only"))throw Error("Radar OSS rights gate failed");
 if(oss.length!==selection.ossCount||items.length-oss.length!==selection.supplementalCount||oss.length*100<items.length*policy.minimumOssPercent||selection.supplementalCount>policy.maxSupplementalFindings)throw Error("Radar source balance failed");
 if(groups.some(g=>g.length>contract.report.maxPerPillar||g.filter(c=>c.channel!=="oss").length>policy.maxSupplementalPerHeading))throw Error("Radar heading cap failed");
}
// Compatibility for older callers; the V2 target is not a mandatory quota.
export const assertFullReport=assertPublishableReport;
