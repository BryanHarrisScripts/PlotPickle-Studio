// Transparent evidence-based preliminary ranking; never attests implementation or rights.
const normalize=x=>String(x??"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const has=(s,p)=>(" "+normalize(s)+" ").includes(" "+normalize(p)+" ");
const count=(s,terms)=>terms.filter(t=>has(s,t));
export const weights={nativeRelevance:30,creativeValue:25,implementationEvidence:20,independence:15,verificationReadiness:10};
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
 const components={
  nativeRelevance:direct?Math.min(30,22+4*metadataMatches.length):matches.length?15:0,
  creativeValue:Math.min(25,(functional.length?12:5)+Math.min(10,4*functional.length)+(matches.length>1?3:0)),
  implementationEvidence:Math.min(20,(candidate.enrichment?.readme?.status==="success"?8:0)+(candidate.enrichment?.manifest?.status==="success"?4:0)+(functional.length?3:0)),
  independence:providerCentric||futureInterop?0:vendor.length?5:12,
  verificationReadiness:Math.min(10,(Number.isFinite(candidate.filter?.activityAgeDays)&&candidate.filter.activityAgeDays<=180?4:1)+(candidate.license?.status==="known-open-source"?3:0)+(candidate.defaultBranch?2:0))
 };
 const score=Object.values(components).reduce((a,b)=>a+b,0);
 return {heading,eligible:reasons.length===0,score,components,weights,reasons,confidence:"preliminary metadata/README evidence; implementation and dependency independence not verified",evidence:{readmePath:candidate.enrichment?.readme?.path??"README",readmeDigest:candidate.enrichment?.readme?.digest??null,manifestPath:candidate.enrichment?.manifest?.status==="success"?candidate.enrichment.manifest.path:null,matchedPhrases:[...new Set(evidence)],metadataConcepts:metadataMatches.map(s=>s.definition.topic),functionalSignals:functional,vendorSignals:vendor}};
}
