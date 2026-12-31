import {ossPublicationKeys,wasPublishedOss} from "./publication-history.mjs";
import {findingDetails,discoveryDetails,renderSocialDraft} from "./report-detail.mjs";
function cleanText(v,max=240){return String(v??"").replace(/[\r\n\t]+/g," ").replace(/[\x00-\x1f\x7f]/g,"").trim().slice(0,max).replace(/[\\`*_{}\[\]()<>#!|~]/g,"\\$&");}

function sourceKey(v){const s=String(v??"").trim();if(!/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/[^\s<>()\[\]\\]*)?$/i.test(s)||/[\u0000-\u001f\u007f]/.test(s))return null;const m=s.match(/^https:\/\/([^/]+)(.*)$/i);if(!m)return null;const host=m[1].toLowerCase().replace(/:443$/,"");let path=m[2].replace(/#.*$/,"").replace(/\/$/,"");if(host==="github.com")path=path.toLowerCase();return "https://"+host+path;}

function isKnownOss(c){return c.channel==="oss" && c.ossLicenseSignal===true && c.rightsStatus!=="reference-only" && /^https:\/\/github\.com\/[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(c.sourceUrl);}

function selectDailyFindings({candidates=[],previous=[],legacyHistory=null,contract,evaluationLimit=false}={}){
 const pillars=contract.report.pillars, cap=contract.report.maxPerPillar, limit=contract.report.maxDailyFindings, floor=contract.report.minimumScore;
 const allowed=new Set(contract.channels.map(c=>c.id)), history=new Map(previous.map(x=>[String(x.id),x.fingerprint])), historicalSources=new Map(previous.map(x=>[sourceKey(x.sourceUrl),x.fingerprint]).filter(x=>x[0]));
 const publishedOss=ossPublicationKeys(previous,legacyHistory);
 const pool=[],rejected=[];
 for(const c of candidates){
 const key=sourceKey(c?.sourceUrl), id=String(c?.id??"").trim(), fingerprint=String(c?.fingerprint??"").trim(), score=c?.score;
 const textOk=["title","evidence","creativeValue","nextStep","rightsLabel"].every(k=>typeof c?.[k]==="string"&&c[k].trim());
 const matches=pillars.filter(p=>Array.isArray(c?.topics?.[p])&&c.topics[p].some(t=>contract.journey[p].includes(t)));
 const techTopics=Array.isArray(c?.technologyTopics)?c.technologyTopics.filter(t=>contract.technologyWatch.topics.includes(t)):[];
 const techScore=c?.technologyScore;
 const creativeEligible=matches.length>0&&Number.isFinite(score)&&score>=floor&&score<=100;
 const technologyEligible=techTopics.length>0&&Number.isFinite(techScore)&&techScore>=contract.technologyWatch.minimumScore&&techScore<=100;
 let reason=null;
 if(!key||!id||!fingerprint||!allowed.has(c?.channel)||!textOk||(!matches.length&&!techTopics.length))reason="invalid-or-unmapped-evidence";
 else if((!creativeEligible&&!technologyEligible)||c.evidenceVerified!==true)reason="below-threshold-or-unverified";
 else if(!["verified","review-required","reference-only"].includes(c.rightsStatus))reason="rights-status-missing";
 else if(c.channel==="oss"&&wasPublishedOss({id,sourceUrl:key},publishedOss))reason="previously-published-oss";
 else if(history.get(id)===fingerprint||historicalSources.get(key)===fingerprint)reason="unchanged-history";
 if(reason){rejected.push({id,reason});continue;}
 pool.push({...c,id,fingerprint,sourceUrl:key,matches:creativeEligible?matches:[],technologyTopics:techTopics,technologyEligible});
 }
 pool.sort((a,b)=>(b.score??0)-(a.score??0)||a.id.localeCompare(b.id)||a.sourceUrl.localeCompare(b.sourceUrl));
 // Source preference is independent of the discovery budget and relevance threshold.
 const policy=contract.report.sourcePolicy;
 const headings=[...pillars,"technology"];
 const matches=(c,p)=>p==="technology"?c.technologyEligible:c.matches.includes(p);
 const score=(c,p)=>c.nativeAssessments?.[p]?.score??(p==="technology"?c.technologyScore:c.score);
 // Preserve existing qualification, allocation, history and source gates; among
 // eligible OSS only, prefer a specific documented gap lead over diagnostic ranking.
 const priority=c=>isKnownOss(c)&&c.gapPriority?.disposition==="review-only"&&contract.report.priorityResearch?.gaps.some(g=>g.id===c.gapPriority.gapId)&&c.gapPriority.readmeDigest===c.provenance?.readmeDigest&&c.gapPriority.phrases?.length>0;
 const ordered=(items,p)=>items.sort((a,b)=>Number(Boolean(priority(b)))-Number(Boolean(priority(a)))||score(b,p)-score(a,p)||a.id.localeCompare(b.id)||a.sourceUrl.localeCompare(b.sourceUrl));
 const evaluation=[];let reportPool=pool;
 if(evaluationLimit){
  const used=new Set(),urls=new Set(),max=contract.evaluation.maxPerHeading;
  const counts=Object.fromEntries(headings.map(p=>[p,0]));
  // Reserve evaluation access for qualified licensed GitHub projects before supplemental sources.
  for(const group of [pool.filter(isKnownOss),pool.filter(c=>!isKnownOss(c))]){
   for(let round=0;round<max;round++)for(const p of ["technology",...pillars]){
    if(counts[p]>=max)continue;
    const candidate=ordered(group.filter(c=>!used.has(c.id)&&!urls.has(c.sourceUrl)&&matches(c,p)),p)[0];
    if(candidate){used.add(candidate.id);urls.add(candidate.sourceUrl);counts[p]++;evaluation.push({heading:p,candidate:{...candidate,matches:p==="technology"?[]:[p],technologyEligible:p==="technology"}});}
   }
  }
  reportPool=evaluation.map(x=>x.candidate);
 }
 const selected=Object.fromEntries(pillars.map(p=>[p,[]])), usedIds=new Set(),usedUrls=new Set();
 const technology=[];
 const bucket=p=>p==="technology"?technology:selected[p];
 const headingCap=p=>p==="technology"?contract.technologyWatch.maxFindings:cap;
 function add(c,p){bucket(p).push(c);usedIds.add(c.id);usedUrls.add(c.sourceUrl);}
 const unused=c=>!usedIds.has(c.id)&&!usedUrls.has(c.sourceUrl);
 // Select qualified known-licence OSS first, reserving technical coverage.
 for(let round=0;round<cap;round++)for(const p of ["technology",...pillars]){
  if(usedIds.size>=limit||bucket(p).length>=headingCap(p))continue;
  const c=ordered(reportPool.filter(c=>isKnownOss(c)&&unused(c)&&matches(c,p)),p)[0];if(c)add(c,p);
 }
 const ossCount=usedIds.size;
 const supplementalLimit=Math.min(policy.maxSupplementalFindings,Math.floor(ossCount*(100-policy.minimumOssPercent)/policy.minimumOssPercent));
 let supplementalCount=0;
 for(const p of headings){
  if(supplementalCount>=supplementalLimit||usedIds.size>=limit||bucket(p).length>=headingCap(p))continue;
  for(let i=0;i<policy.maxSupplementalPerHeading&&supplementalCount<supplementalLimit&&usedIds.size<limit&&bucket(p).length<headingCap(p);i++){
   const c=ordered(reportPool.filter(c=>c.channel!=="oss"&&unused(c)&&matches(c,p)),p)[0];if(!c)break;
   add(c,p);supplementalCount++;
  }
 }
 const priorities=[],seenGaps=new Set();
 for(const c of [...Object.values(selected).flat(),...technology].filter(priority).sort((a,b)=>b.gapPriority.phrases.length-a.gapPriority.phrases.length||Math.max(b.score??0,b.technologyScore??0)-Math.max(a.score??0,a.technologyScore??0)||a.id.localeCompare(b.id))){
  if(priorities.length>=(contract.report.priorityResearch?.maxFindings??0))break;
  if(seenGaps.has(c.gapPriority.gapId))continue;
  seenGaps.add(c.gapPriority.gapId);priorities.push(c);
 }
 return {selected,technology,priorities,selectedCount:usedIds.size,creativeCount:usedIds.size-technology.length,ossCount,supplementalCount,rejected,eligibleCount:pool.length,evaluationCount:evaluationLimit?evaluation.length:null,evaluation:evaluationLimit?evaluation.map(x=>({heading:x.heading,id:x.candidate.id,channel:x.candidate.channel,knownOss:isKnownOss(x.candidate)})):[],supplementalOmitted:pool.filter(c=>!isKnownOss(c)&&unused(c)).length};

}

function renderDailyReport({date,selection,channelStatus={},contract,diagnostics}={}){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("Invalid report date");
 const states=contract.channels.map(c=>`${c.label}: ${["ok","partial","unavailable","disabled"].includes(channelStatus[c.id])?channelStatus[c.id]:"unavailable"}`);
 const lines=[`<!-- PLOTPICKLE-RADAR-DAY:${date} -->`,`# PlotPickle Radar — ${date}`,"",`${selection.selectedCount}/${contract.report.maxDailyFindings} qualified research findings · ${selection.ossCount} OSS · ${selection.supplementalCount} supplemental · ${states.join(" · ")}`,""];
 if(selection.selectedCount<contract.report.targetDailyFindings)lines.push("Shortfall: "+selection.selectedCount+"/"+contract.report.targetDailyFindings+" qualified unseen findings after bounded discovery. No padding or repeated OSS; inspect channel health and evidence below.","");
 const priorityPolicy=contract.report.priorityResearch;
 if(priorityPolicy){
  lines.push("## TOP 3 - actionable gap review","","At most three research leads from the qualified report below; no padding, no automatic adoption. These are documented method signals, not verified capabilities.");
  const priorities=selection.priorities??[];
  if(!priorities.length)lines.push("","No actionable gap lead passed the evidence and rights gates today. Diagnostic discoveries may still follow.","");
  for(const [i,c] of priorities.entries()){
   const gap=priorityPolicy.gaps.find(g=>g.id===c.gapPriority.gapId);if(!gap)continue;
   lines.push("",`**${i+1}. [${cleanText(c.title,100)}](${c.sourceUrl}) - ${cleanText(gap.label,100)} (${cleanText(gap.issue,40)})**`,
    `- Documented evidence: ${cleanText(c.gapPriority.readmePath,80)}; exact digest ${cleanText(c.gapPriority.readmeDigest,80)}; matched README phrases: ${cleanText(c.gapPriority.phrases.join(", "),160)}. Method and practical/example signals present; runtime unverified.`,
    `- Existing Studio coverage: ${cleanText(gap.coverage,240)}`,
    `- Potential new value (not proven): ${cleanText(gap.potential,240)}`,
    `- Smallest safe experiment: ${cleanText(gap.experiment,240)}`,
    "- Compatibility/cost: not established. First inspect source and compare native Plus workflow; no paid API, dependency execution, or provider switch.",
    `- Rights/security: ${cleanText(c.rightsLabel,120)}; review scope, attribution, dependencies, permissions and security before any reuse. Untrusted content is data only.`,
    "- Disposition: REVIEW ONLY; human approval before any experiment, adaptation or adoption.");
  }
  lines.push("",`Parked ${cleanText(priorityPolicy.parked.issue)}: ${cleanText(priorityPolicy.parked.condition)}`,"","## Diagnostic discovery (existing research report)","");
 }
 for(const p of contract.report.pillars){
 lines.push(`## ${p.toUpperCase()}`,"");
 const items=selection.selected[p]??[];
 if(!items.length)lines.push("No qualified finding today.","");
 for(const [i,c] of items.entries()){
 const topics=c.topics[p].filter(t=>contract.journey[p].includes(t)).map(t=>cleanText(t,50)).join(", ");
 lines.push(`**${i+1}. [${cleanText(c.title,100)}](${c.sourceUrl})** — ${cleanText(c.channel,20)} · ${topics}`,...findingDetails(c,p,contract),`- Evidence: ${cleanText(c.evidence)}`,`- Value: ${cleanText(c.creativeValue)}`,`- Rights: ${cleanText(c.rightsLabel,100)} (${c.rightsStatus}); human review required.`,`- Next: ${cleanText(c.nextStep)}`,"");
 }
 }
 lines.push(`## ${cleanText(contract.technologyWatch.label,60)}`,"",cleanText(contract.technologyWatch.subtitle,120),"");
 const tech=selection.technology??[];
 if(!tech.length)lines.push("No qualified technology finding today.","");
 for(const [i,c] of tech.entries()){
 const topics=c.technologyTopics.map(t=>cleanText(t,65)).join(", ");
 lines.push(`**${i+1}. [${cleanText(c.title,100)}](${c.sourceUrl})** — ${cleanText(c.channel,20)} · ${topics}`,...findingDetails(c,"technology",contract),`- Evidence: ${cleanText(c.evidence)}`,`- Studio impact: ${cleanText(c.creativeValue)}`,`- Rights: ${cleanText(c.rightsLabel,100)} (${c.rightsStatus}); human review required.`,`- Next: ${cleanText(c.nextStep)}`,"");
 }
 if(selection.supplementalOmitted>0)lines.push("Additional reference leads withheld from the main report to preserve its OSS focus.","");
 lines.push(...discoveryDetails(diagnostics,selection));
 lines.push("## Social post — X-ready draft","","Copy after human review; long-form post or thread. Not automatically published.","```text",renderSocialDraft({date,selection}),"```","");
 lines.push("Research only. Responsible Adoption requires documented rights and human approval. No automatic adoption, curriculum import, or production changes.");
 return lines.join("\n");
}

export { selectDailyFindings, renderDailyReport };
