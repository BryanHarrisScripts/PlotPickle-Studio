// PlotPickle Radar OSS channel: projection of bounded legacy discovery evidence.
import { createHash } from "node:crypto";
import { assessNative, assessGapPriority } from "./native-ranking.mjs";
import { discoverGitHubRepositories, loadDiscoveryContract } from "./discover-github.mjs";

const norm = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const includesPhrase = (text, phrase) => (" "+norm(text)+" ").includes(" "+norm(phrase)+" ");
const limit = (v,n=180) => String(v??"").replace(/[\r\n\t]+/g," ").slice(0,n);
export function projectOssCandidates(discovery, discoveryContract, contract) {
  const definitions = new Map(discoveryContract.enrichment.evidenceConcepts.map(d=>[d.id,d]));
  const results=[];
  for(const c of discovery.candidates??[]){
    const repo=String(c.fullName??"");
    if(!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repo) || String(c.url).toLowerCase() !== ("https://github.com/"+repo).toLowerCase()) continue;
    if(!/^\d+$/.test(String(c.repositoryStableId)) || c.archived || c.license?.status==="explicitly-unusable" || c.enrichment?.readme?.status!=="success" || !c.enrichment.readme.digest) continue;
    const signals=(c.enrichment.evidenceConcepts??[]).map(e=>({definition:definitions.get(e.id),phrases:(e.matchedPhrases??[]).filter(p=>typeof p==="string")})).filter(x=>x.definition&&x.phrases.length);
    // Require documented heading evidence, not exact description vocabulary alone.
    const readmeConceptIds=new Set((c.enrichment.readmeEvidenceConcepts??[]).map(e=>e.id));
    const doc=c.enrichment.documentSignals??{};
    const corroborated=signals.filter(x=>{
      const metadata=x.definition.phrases.some(p=>includesPhrase(c.description,p)||includesPhrase(c.name,p)||(c.topics??[]).some(t=>includesPhrase(t,p)));
      const lane=(c.matchedLaneIds??[]).some(l=>x.definition.laneIds.includes(l));
      const scoped=(c.matchedQueries??[]).some(q=>q.includes("in:name,description,readme")&&x.definition.phrases.some(p=>includesPhrase(q,p)));
      const documented=readmeConceptIds.has(x.definition.id)&&(doc.learning||doc.practical||doc.examples||doc.method||x.phrases.length>1);
      return metadata||(lane&&(scoped||documented));
    });
    if(!corroborated.length)continue;
    const topics={};
    const technologyTopics=[];
    for(const {definition:d} of corroborated){
      if(d.pillar==="technology"){if(contract.technologyWatch.topics.includes(d.topic))technologyTopics.push(d.topic);}
      else if(contract.journey[d.pillar]?.includes(d.topic)){(topics[d.pillar]??=[]).push(d.topic);}
    }
    if(!Object.keys(topics).length&&!technologyTopics.length)continue;
    const assessments=Object.fromEntries([...Object.keys(topics),...(technologyTopics.length?["technology"]:[])].map(h=>[h,assessNative(c,corroborated,h)]));
    for(const h of Object.keys(topics))if(!assessments[h].eligible||assessments[h].score<contract.report.minimumScore)delete topics[h];
    if(assessments.technology&&(!assessments.technology.eligible||assessments.technology.score<contract.technologyWatch.minimumScore))technologyTopics.length=0;
    if(!Object.keys(topics).length&&!technologyTopics.length){(discovery.nativeScopeRejected??=[]).push({id:"github:"+c.repositoryStableId,assessments});continue;}
    const rightsKnown=c.license?.status==="known-open-source";
    const gapPriority=assessGapPriority(c,contract);
    // Evidence-backed preliminary ranking; full educational/technical review remains human.
    const creativeScore=Object.keys(topics).length?Math.max(...Object.keys(topics).map(h=>assessments[h].score)):undefined;
    const technologyScore=technologyTopics.length?assessments.technology.score:undefined;
    const fingerprint=createHash("sha256").update(JSON.stringify([c.enrichment.readme.digest,c.enrichment.manifest?.digest??"",c.license?.spdxId??"UNKNOWN",c.description??""])).digest("hex");
    const evidence=limit("Documented concept evidence corroborated by metadata or relevant discovery lane: "+corroborated.flatMap(x=>x.phrases).join(", "),240);
    results.push({id:"github:"+c.repositoryStableId, fingerprint, sourceUrl:c.url, title:repo, channel:"oss", ossLicenseSignal:rightsKnown, score:creativeScore, technologyScore, topics, technologyTopics:[...new Set(technologyTopics)], evidenceVerified:true, evidence, creativeValue:limit("Research lead for "+[...Object.values(topics).flat(),...technologyTopics].join(", ")+". Applicability not yet verified.",240),nextStep:"Inspect the linked README and actual capability; compare with current Studio before proposing an original lesson, experiment or change.",rightsLabel:(c.license?.spdxId??"UNKNOWN")+" repository licence signal; content rights separately unverified",rightsStatus:rightsKnown?"review-required":"reference-only",provenance:{source:c.url,readmeDigest:c.enrichment.readme.digest,observedAt:discovery.discoveredAt},description:limit(c.description,220),nativeAssessments:assessments,gapPriority,reviewDetails:{discoveryScore:c.discoveryScore??null,enrichedScore:c.score??null,scoreStage:c.scoreStage??null,scoreEvidence:c.scoreEvidence??null,legacyThreshold:discoveryContract.scoring.surfaceThreshold,legacySurfaceEligible:c.surfaceEligible??null,matchedQueries:c.matchedQueries??[],matchedLanes:c.matchedLaneIds??[],matchedConcepts:corroborated.map(x=>x.definition.topic),targets:[...new Set(corroborated.flatMap(x=>x.definition.plotPickleTargets??[]))],activityAgeDays:c.filter?.activityAgeDays??null,createdAt:c.createdAt??null,stars:c.stars??null,forks:c.forks??null,license:c.license?.spdxId??"UNKNOWN",licenseStatus:c.license?.status??"unknown"},rankingBasis:"Radar V2 documented creative and educational evidence scoring"});
  }
  return results;
}

export async function runOssChannel({contract,token,discover=discoverGitHubRepositories,discoveryContract,now=new Date(),queryPass=0,missingHeadings=[],excludeEnrichedIds=[],excludePublishedIds=[],excludePublishedUrls=[]}={}){
  if(!token)return {status:"unavailable",candidates:[],reason:"GitHub token unavailable"};
  const cfg=discoveryContract??await loadDiscoveryContract();
  try{
    const result=await discover({contract:cfg,token,now,queryPass,missingHeadings,excludeEnrichedIds,excludePublishedIds,excludePublishedUrls,rawResultBudget:queryPass>0?cfg.discoveryBudget.refillRawResultBudget:cfg.discoveryBudget.rawResultBudget,enrichmentShortlistSize:queryPass>0?cfg.discoveryBudget.refillEnrichmentShortlistSize:cfg.discoveryBudget.enrichmentShortlistSize});
    const candidates=projectOssCandidates(result,cfg,contract);
    const status=result.executedQueryCount===0 ? "unavailable" : result.executedQueryCount===result.queryCount && !(result.discoveryCoverage?.readmeRetrievalFailures>0) ? "ok":"partial";
    return {status,candidates,enrichedIds:(result.candidates??[]).filter(c=>c.enrichment?.attempted).map(c=>String(c.repositoryStableId)),observedOssIds:(result.candidates??[]).map(c=>"github:"+c.repositoryStableId).filter(x=>/^github:\d+$/.test(x)),diagnostics:{queryPass,rawResultBudget:result.rawResultBudget,rawResultCount:result.rawResultCount,perQueryResultCap:result.perQueryResultCap,searchMinIntervalMs:result.searchMinIntervalMs,searchPacingWaitMs:result.searchPacingWaitMs,rateLimitRetryCount:result.rateLimitRetryCount,rateLimitWaitMs:result.rateLimitWaitMs,retainedCount:result.retainedCount,rejectedCount:result.rejectedCount,rejectionReasons:result.rejectionReasons,creationAge:result.creationAge,coverage:result.discoveryCoverage,queryCount:result.queryCount,executedQueryCount:result.executedQueryCount,uniqueCandidateCount:result.uniqueCandidateCount,readmeRetrievalSuccesses:result.discoveryCoverage?.readmeRetrievalSuccesses,qualifiedResearchLeads:candidates.length,knownOssLicenceLeads:candidates.filter(c=>c.ossLicenseSignal).length,nativeScopeRejected:result.nativeScopeRejected??[],searchFailures:result.searchFailures??[],enrichmentFailures:result.discoveryCoverage?.enrichmentFailuresByReason??{}}};
  }catch(error){return {status:"unavailable",candidates:[],reason:"OSS discovery did not complete",diagnostics:{kind:error?.name==="TimeoutError"?"timeout":"request-or-processing",httpStatus:Number.isInteger(error?.httpStatus)?error.httpStatus:null}};}
}
