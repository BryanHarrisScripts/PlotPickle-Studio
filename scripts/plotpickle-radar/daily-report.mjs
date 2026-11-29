function cleanText(v,max=240){return String(v??"").replace(/[\r\n\t]+/g," ").replace(/[\x00-\x1f\x7f]/g,"").trim().slice(0,max).replace(/[\\`*_{}\[\]()<>#!|~]/g,"\\$&");}

function sourceKey(v){const s=String(v??"").trim();if(!/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/[^\s<>()\[\]\\]*)?$/i.test(s)||/[\u0000-\u001f\u007f]/.test(s))return null;const m=s.match(/^https:\/\/([^/]+)(.*)$/i);if(!m)return null;const host=m[1].toLowerCase().replace(/:443$/,"");let path=m[2].replace(/#.*$/,"").replace(/\/$/,"");if(host==="github.com")path=path.toLowerCase();return "https://"+host+path;}

function selectDailyFindings({candidates=[],previous=[],contract,evaluationLimit=false}={}){
 const pillars=contract.report.pillars, cap=contract.report.maxPerPillar, limit=contract.report.maxDailyFindings, floor=contract.report.minimumScore;
 const allowed=new Set(contract.channels.map(c=>c.id)), history=new Map(previous.map(x=>[String(x.id),x.fingerprint])), historicalSources=new Map(previous.map(x=>[sourceKey(x.sourceUrl),x.fingerprint]).filter(x=>x[0]));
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
 else if(history.get(id)===fingerprint||historicalSources.get(key)===fingerprint)reason="unchanged-history";
 if(reason){rejected.push({id,reason});continue;}
 pool.push({...c,id,fingerprint,sourceUrl:key,matches:creativeEligible?matches:[],technologyTopics:techTopics,technologyEligible});
 }
 pool.sort((a,b)=>(b.score??0)-(a.score??0)||a.id.localeCompare(b.id)||a.sourceUrl.localeCompare(b.sourceUrl));
 // The evaluation shortlist is distinct from the report, and does not assign one candidate twice.
 const evaluation=[];let reportPool=pool;
 if(evaluationLimit){
  const headings=[...pillars,"technology"],used=new Set(),urls=new Set(),max=contract.evaluation.maxPerHeading;
  for(let round=0;round<max;round++)for(const p of headings){
   const eligible=pool.filter(c=>!used.has(c.id)&&!urls.has(c.sourceUrl)&&(p==="technology"?c.technologyEligible:c.matches.includes(p)));
   const ranked=eligible.sort((a,b)=>(p==="technology"?b.technologyScore-a.technologyScore:b.score-a.score)||a.id.localeCompare(b.id));
   const candidate=ranked[0];if(candidate){used.add(candidate.id);urls.add(candidate.sourceUrl);evaluation.push({heading:p,candidate:{...candidate,matches:p==="technology"?[]:[p],technologyEligible:p==="technology"}});}
  }
  reportPool=evaluation.map(x=>x.candidate);
 }
 const selected=Object.fromEntries(pillars.map(p=>[p,[]])), usedIds=new Set(),usedUrls=new Set();
 const technology=[];
 for(const c of reportPool.filter(c=>c.technologyEligible).sort((a,b)=>b.technologyScore-a.technologyScore||a.id.localeCompare(b.id)||a.sourceUrl.localeCompare(b.sourceUrl))){
 if(technology.length>=contract.technologyWatch.maxFindings||usedIds.size>=limit)break;
 if(usedIds.has(c.id)||usedUrls.has(c.sourceUrl))continue;
 technology.push(c);usedIds.add(c.id);usedUrls.add(c.sourceUrl);
 }
 for(let round=0;round<cap;round++)for(const p of pillars){
 if(usedIds.size>=limit)break;
 const eligible=reportPool.filter(c=>c.matches.includes(p)&&!usedIds.has(c.id)&&!usedUrls.has(c.sourceUrl));
 const c=eligible.sort((a,b)=>b.score-a.score||a.matches.length-b.matches.length||a.id.localeCompare(b.id)||a.sourceUrl.localeCompare(b.sourceUrl))[0];
 if(c){selected[p].push(c);usedIds.add(c.id);usedUrls.add(c.sourceUrl);}
 }
 return {selected,technology,selectedCount:usedIds.size,creativeCount:usedIds.size-technology.length,rejected,eligibleCount:pool.length,evaluationCount:evaluationLimit?evaluation.length:null,evaluation:evaluationLimit?evaluation.map(x=>({heading:x.heading,id:x.candidate.id,channel:x.candidate.channel})):[]};
}

function renderDailyReport({date,selection,channelStatus={},contract}={}){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("Invalid report date");
 const states=contract.channels.map(c=>`${c.label}: ${["ok","partial","unavailable","disabled"].includes(channelStatus[c.id])?channelStatus[c.id]:"unavailable"}`);
 const lines=[`<!-- PLOTPICKLE-RADAR-DAY:${date} -->`,`# PlotPickle Radar — ${date}`,"",`${selection.selectedCount}/${contract.report.maxDailyFindings} qualified research findings · ${states.join(" · ")}`,""];
 for(const p of contract.report.pillars){
 lines.push(`## ${p.toUpperCase()}`,"");
 const items=selection.selected[p]??[];
 if(!items.length)lines.push("No qualified finding today.","");
 for(const [i,c] of items.entries()){
 const topics=c.topics[p].filter(t=>contract.journey[p].includes(t)).map(t=>cleanText(t,50)).join(", ");
 lines.push(`**${i+1}. [${cleanText(c.title,100)}](${c.sourceUrl})** — ${cleanText(c.channel,20)} · ${topics}`,`- Evidence: ${cleanText(c.evidence)}`,`- Value: ${cleanText(c.creativeValue)}`,`- Rights: ${cleanText(c.rightsLabel,100)} (${c.rightsStatus}); human review required.`,`- Next: ${cleanText(c.nextStep)}`,"");
 }
 }
 lines.push(`## ${cleanText(contract.technologyWatch.label,60)}`,"",cleanText(contract.technologyWatch.subtitle,120),"");
 const tech=selection.technology??[];
 if(!tech.length)lines.push("No qualified technology finding today.","");
 for(const [i,c] of tech.entries()){
 const topics=c.technologyTopics.map(t=>cleanText(t,65)).join(", ");
 lines.push(`**${i+1}. [${cleanText(c.title,100)}](${c.sourceUrl})** — ${cleanText(c.channel,20)} · ${topics}`,`- Evidence: ${cleanText(c.evidence)}`,`- Studio impact: ${cleanText(c.creativeValue)}`,`- Rights: ${cleanText(c.rightsLabel,100)} (${c.rightsStatus}); human review required.`,`- Next: ${cleanText(c.nextStep)}`,"");
 }
 lines.push("Research only. Responsible Adoption requires documented rights and human approval. No automatic adoption, curriculum import, or production changes.");
 return lines.join("\n");
}

export { selectDailyFindings, renderDailyReport };
