// Transparent evidence-based preliminary ranking; never attests implementation or rights.
const normalize=x=>String(x??"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const has=(s,p)=>(" "+normalize(s)+" ").includes(" "+normalize(p)+" ");
const count=(s,terms)=>terms.filter(t=>has(s,t));
export const weights={storytellingCreativeRelevance:30,educationalValue:25,practicalCreativeUsefulness:20,newKnowledgeOrCapabilities:15,documentedEvidenceQuality:10};
export function assessNative(candidate,signals,heading){
 const meta=[candidate.name,candidate.description,...(candidate.topics??[])].join(" ");
 const desc=String(candidate.description??"");
 const matches=signals.filter(s=>heading==="technology"?s.definition.pillar==="technology":s.definition.pillar===heading);
 const metadataMatches=matches.filter(s=>s.definition.phrases.some(p=>has(meta,p)));
 const evidence=matches.flatMap(s=>s.phrases);
 const vendor=count(meta,["comfyui","fal ai","minimax h3","suno","stable diffusion","midjourney","runway ml","replicate api"]);
 const providerCentric=vendor.length>0&&(/\b(wrapper|integration|client|gateway|workflow|studio|plugin|generator|render)\b/i.test(desc)||vendor.some(v=>has(candidate.name,v)));
 const homonym=heading==="produce"&&/\bstoryboard\b/i.test(meta)&&/\b(presentation deck|compose desktop|slide deck|component library|storybook)\b/i.test(meta)&&!/\b(film|cinematic|previsualization|shot planning|scene blocking|screenplay|camera)\b/i.test(meta);
 const futureInterop=heading==="technology"&&/\b(mcp|agent skills|model context protocol)\b/i.test(meta)&&/\b(video editing workstation|image generation|video generation|provider integration)\b/i.test(meta);
 const reasons=[];
 if(!matches.length)reasons.push("no-heading-evidence");
 if(providerCentric)reasons.push("provider-centric-deferred");
 if(homonym)reasons.push("storyboard-homonym");
 if(futureInterop)reasons.push("interoperability-track-deferred");
 // A README-scoped query is corroboration, not proof of execution.
 const functional=count(meta,["narrative analysis","story analysis","screenplay analysis","narrative theory","narratological","story structure","writing feedback","writing exercises","writing coach","storytelling","screenplay","character development","worldbuilding","camera movement","scene blocking","previsualization","video editing","sound design","agent harness","agent skills","model context protocol","mcp","knowledge graph","agent evaluation","testing","algorithm","algorithms","diagnostics","editor","parser","curriculum","tutorial"]);
 const direct=metadataMatches.length>0;
 const doc=candidate.enrichment?.documentSignals??{};
 const readme=candidate.enrichment?.readme?.status==="success"&&Boolean(candidate.enrichment?.readme?.digest);
 const multiple=new Set(matches.map(s=>s.definition.topic)).size>1;
 const components={
  storytellingCreativeRelevance:matches.length?Math.min(30,(direct?28:24)+(multiple?2:0)):0,
  educationalValue:matches.length?Math.min(25,8+(doc.learning?8:0)+(doc.examples?5:0)+(doc.explanation?4:0)+(functional.some(t=>/theory|analysis|writing|curriculum|tutorial/.test(t))?4:0)):0,
  practicalCreativeUsefulness:matches.length?Math.min(20,4+(functional.length?6:0)+(doc.practical?6:0)+(doc.examples?4:0)):0,
  newKnowledgeOrCapabilities:matches.length?Math.min(15,4+(doc.method||functional.length?7:0)+(multiple?4:0)):0,
  documentedEvidenceQuality:Math.min(10,(readme?5:0)+(doc.substantive?2:0)+(doc.examples?2:0)+(candidate.enrichment?.manifest?.status==="success"?1:0))
 };
 if(!readme)reasons.push("missing-readme-evidence");
 const score=Object.values(components).reduce((a,b)=>a+b,0);
 return {heading,eligible:reasons.length===0,score,components,weights,reasons,confidence:"preliminary documented concepts and learning/method signals; actual usefulness and implementation not verified",evidence:{readmePath:candidate.enrichment?.readme?.path??"README",readmeDigest:candidate.enrichment?.readme?.digest??null,manifestPath:candidate.enrichment?.manifest?.status==="success"?candidate.enrichment.manifest.path:null,matchedPhrases:[...new Set(evidence)],metadataConcepts:metadataMatches.map(s=>s.definition.topic),functionalSignals:functional,vendorSignals:vendor,documentSignals:doc}};
}

// Priority is a documented gap lead, not a capability or adoption attestation.
// No metadata-only match, generic MCP claim, external rights assumption, or generator earns this label.
export function assessGapPriority(candidate,contract){
 const policy=contract.report.priorityResearch, e=candidate.enrichment??{}, doc=e.documentSignals??{};
 if(!policy||candidate.license?.status!=="known-open-source"||e.readme?.status!=="success"||!e.readme.digest)return null;
 const meta=[candidate.name,candidate.fullName,candidate.description,...(candidate.topics??[])].join(" ");
 if(policy.excludeMetadataPhrases.some(p=>has(meta,p)))return null;
 if(!(doc.substantive&&doc.method&&(doc.examples||doc.practical)))return null;
 const phrases=[...new Set((e.readmeEvidenceConcepts??[]).flatMap(c=>c.matchedPhrases??[]).filter(p=>typeof p==="string").map(normalize))];
 const matches=policy.gaps.map(g=>({gapId:g.id,phrases:g.phrases.filter(p=>phrases.includes(normalize(p)))})).filter(g=>g.phrases.length);
 matches.sort((a,b)=>b.phrases.length-a.phrases.length||a.gapId.localeCompare(b.gapId));
 if(!matches.length)return null;
 return {...matches[0],readmeDigest:e.readme.digest,readmePath:e.readme.path??"README",disposition:"review-only"};
}
