function safe(v,max=250){return String(v??"").replace(/[\r\n\t\x00-\x1f\x7f]+/g," ").trim().slice(0,max).replace(/[\\`*_{}\[\]()<>#!|~]/g,"\\$&");}
const show=v=>Number.isFinite(v)?String(Math.round(v*100)/100):"Not available";
const list=v=>Array.isArray(v)&&v.length?v.map(x=>safe(x,120)).join(", "):"None evidenced";
export function findingDetails(c,heading,contract){
 const score=heading==="technology"?c.technologyScore:c.score;
 const threshold=heading==="technology"?contract.technologyWatch.minimumScore:contract.report.minimumScore;
 const r=c.reviewDetails;
 const lines=[...(c.description?["- Repository description: "+safe(c.description)]:[]),"- Review status: "+(Number.isFinite(score)&&score>=threshold?"Meets qualification threshold":"Threshold not established")+" ("+show(threshold)+"/100).","- Radar ranking score: "+show(score)+"/100 — "+safe(c.rankingBasis??"preliminary catalogue relevance",120)+"."];
 if(r){
  lines.push("- Discovery score: "+show(r.discoveryScore)+"/100.","- Enriched PlotPickle score: "+show(r.enrichedScore)+"/100 (migrated legacy scoring model; separate from Radar ranking).","- Evidence stage: "+safe(r.scoreStage??"not available")+"; README/manifest evidence, not implementation proof.","- Matched discovery queries: "+list(r.matchedQueries),"- README evidence concepts: "+list(r.matchedConcepts),"- Discovery lanes: "+list(r.matchedLanes),"- PlotPickle evidence targets: "+list(r.targets),"- Activity: "+show(r.activityAgeDays)+" days since last push/update; stars "+show(r.stars)+", forks "+show(r.forks),"- Licence: "+safe(r.license)+" ("+safe(r.licenseStatus)+"); verify scope before reuse.");
  if(r.scoreEvidence?.dimensions){const dimensions=Object.entries(r.scoreEvidence.dimensions).map(([name,v])=>safe(name)+": "+show(v.points)+"/"+show(v.weight));lines.push("- Score dimensions: "+dimensions.join("; "),"- Integration cost penalty: "+show(r.scoreEvidence.integrationCostPenalty),"- Score evidence: "+list(r.scoreEvidence.reasonCodes));}
 }else lines.push("- Evidence stage: external catalogue metadata only; not an OSS implementation score.");
 lines.push("- Review history: "+safe(c.reviewHistory??"No prior-history assessment supplied"),"- Recommended review mode: "+(c.channel==="oss"?"Inspect repository and compare against existing Studio capabilities.":"Reference for learning or research; verify original source and rights."));
 return lines;
}
function totals(passes,key){return passes.reduce((n,p)=>n+(Number.isFinite(p[key])?p[key]:0),0);}
export function discoveryDetails(d,selection){
 if(!d)return [];
 const p=d.passes??[], h=d.history??{}, out=["## Discovery and review evidence","","- OSS discovery passes: "+p.length+" (initial + bounded shortfall recovery)","- Planned raw OSS pointers: "+totals(p,"rawResultBudget"),"- Raw OSS pointers returned: "+totals(p,"rawResultCount"),"- Unique retained public OSS identities: "+show(d.uniqueRetainedOss),"- Hard rejections (per-pass sum): "+totals(p,"rejectedCount"),"- Searches executed: "+totals(p,"executedQueryCount")+"/"+totals(p,"queryCount"),"- Search pacing wait: "+totals(p,"searchPacingWaitMs")+" ms; rate-limit retries: "+totals(p,"rateLimitRetryCount")+"; retry wait: "+totals(p,"rateLimitWaitMs")+" ms","- README successes: "+totals(p,"readmeRetrievalSuccesses"),"- Final preliminary evaluation: "+show(selection.evaluationCount)+"/24","- Qualified report findings: "+selection.selectedCount+"/12","- Unchanged previously published identities suppressed: "+show(h.unchangedSuppressed),"- First observed in available candidate history: "+show(h.firstSeen),"- Seen yesterday: "+show(h.seenYesterday),"- Seen earlier: "+show(h.seenEarlier),"- History scope: "+safe(h.historyCoverage??"Not available"),"","### Per-pass discovery coverage",""];
 for(const [i,x] of p.entries()){const c=x.coverage??{},a=x.creationAge??{};out.push("**Pass "+(i+1)+"**","- Unique repositories examined: "+show(x.uniqueCandidateCount)+"; retained: "+show(x.retainedCount),"- Creation age: today "+show(a.today)+", yesterday "+show(a.yesterday)+", earlier "+show(a.earlier)+", unknown "+show(a.unknown),"- Query families represented: "+show(c.queryFamiliesRepresented?.length)+"; lanes: "+list(c.lanesRepresented),"- Candidates matching multiple lanes: "+show(c.candidatesMatchingMultipleLanes),"- Enrichment shortlist: "+show(c.enrichmentShortlistSize)+"; README failures: "+show(c.readmeRetrievalFailures)+"; rescored: "+show(c.candidatesRescoredAfterEnrichment),"- Unique candidates per lane: "+Object.entries(c.uniqueCandidatesPerLane??{}).map(([k,v])=>safe(k)+": "+show(v)).join(", "),"- Hard rejection reasons: "+Object.entries(x.rejectionReasons??{}).map(([k,v])=>safe(k)+": "+show(v)).join(", "),"- Enrichment failure reasons: "+Object.entries(x.enrichmentFailures??{}).map(([k,v])=>safe(k)+": "+show(v)).join(", "),"");}
 out.push("### External channels","",...Object.entries(d.external??{}).map(([k,v])=>"- "+safe(k)+": "+show(v.successes)+"/"+show(v.plannedQueries)+" successful queries; "+show(v.rows)+" metadata pointers; provider "+safe(v.provider??k)), "");
 return out;
}
function plain(v,max=220){return String(v??"").replace(/[\r\n\t\x00-\x1f\x7f]+/g," ").replace(/`/g,"'").trim().slice(0,max);}
export function renderSocialDraft({date,selection}){
 const headings=[...Object.entries(selection.selected),["AI EVOLUTION",selection.technology]];
 const lines=["🎬 PlotPickle Radar — "+date,"","Today's research leads for storytelling, creative learning and filmmaking: "+selection.ossCount+" GitHub OSS projects and "+selection.supplementalCount+" supplemental resources.",""];let index=0;
 for(const [p,items] of headings)for(const c of items){lines.push(++index+". "+plain(c.title,120)+" — "+p.toUpperCase(),c.description?"Repository describes: "+plain(c.description):"Research lead: "+plain(c.evidence),"Why it matters: "+plain(c.creativeValue),c.sourceUrl,"");}
 lines.push("Presented by PlotPickle — Discover broadly. Learn continuously. Adopt responsibly.","Research leads, not endorsements. Review licences and applicability before reuse.","#OpenSource #AI #Filmmaking #Screenwriting #GenerativeAI");
 return lines.join("\n");
}
