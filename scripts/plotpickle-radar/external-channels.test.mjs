import assert from "node:assert/strict";
import { normalizeExternal,runExternalChannel,normalizeLibraryFallback,externalQueries,plannedExternalQueries } from "../../lib/verification/plotpickle-radar/external-channels.mjs";
const a=normalizeExternal("oer",{_source:{id:"https://example.org/lesson",name:"Creative writing exercises",license:{id:"https://creativecommons.org/licenses/by/4.0/"}}},["learn","Creative exercises","creative writing"]);
assert.equal(a.rightsStatus,"review-required");assert.equal(a.topics.learn[0],"Creative exercises");
assert.equal(normalizeExternal("oer",{id:"http://example.org/lesson",name:"Creative writing"},["learn","Story craft","creative writing"]),null);
const b=normalizeExternal("literature",{id:42,title:"A Story",subjects:["Fantasy fiction"],copyright:false},["create","Worlds","fantasy fiction"]);
assert.equal(b.rightsStatus,"reference-only");
assert.equal(normalizeExternal("literature",{id:42,title:"A Story",subjects:["Fantasy fiction"],copyright:null},["create","Worlds","fantasy fiction"]),null);
const c=normalizeExternal("research",{id:"https://openalex.org/W42",display_name:"Creative writing pedagogy and practice"},["learn","Mentorship","creative writing pedagogy"]);
assert.equal(c.rightsStatus,"reference-only");
assert.equal(normalizeExternal("research",{id:"https://openalex.org/W42",display_name:"Unrelated article"},["learn","Mentorship","creative writing pedagogy"]),null);
let calls=0;const r=await runExternalChannel("research",{fetchImpl:async()=>{calls++;return {ok:false,status:429};},sleep:async()=>{}});assert.equal(calls,1);assert.equal(r.status,"unavailable");
const p=await runExternalChannel("oer",{fetchImpl:async()=>({ok:true,json:async()=>({hits:{hits:[]}})}),sleep:async()=>{}});assert.equal(p.status,"ok");assert.equal(p.candidates.length,0);
console.log("External channel fixtures passed: rights, relevance, schema, bounded access and rate limits.");

const lib=normalizeLibraryFallback({key:"/works/OL42W",title:"A Story",subject:["Fantasy fiction"],ebook_access:"public"},["create","Worlds","fantasy fiction"]);
assert.equal(lib.rightsStatus,"reference-only");
assert.equal(normalizeLibraryFallback({key:"/works/OL42W",title:"A Story",subject:["Fantasy fiction"],ebook_access:"borrowable"},["create","Worlds","fantasy fiction"]),null);
const fallback=await runExternalChannel("literature",{sleep:async()=>{},fetchImpl:async url=>url.startsWith("https://gutendex.com/")?{ok:false,status:503}:{ok:true,json:async()=>({docs:[]})}});
assert.equal(fallback.status,"ok");assert.equal(fallback.diagnostics.provider,"Open Library");assert.equal(fallback.diagnostics.primary.provider,"Gutendex");
console.log("Literature fallback and reference-only fixtures passed.");

for(const day of [new Date("2026-11-28T12:00:00Z"),new Date("2026-11-29T12:00:00Z")]){
 const counts={learn:0,create:0,produce:0,technology:0};
 for(const channel of Object.keys(externalQueries)){const qs=plannedExternalQueries(channel,day);assert.equal(qs.reduce((a,q)=>a+q[3],0),10);for(const q of qs)counts[q[0]]+=q[3];}
 const parity=Math.floor(day.getTime()/86400000)%2;
 assert.deepEqual(counts,parity?{learn:7,create:8,produce:7,technology:8}:{learn:8,create:7,produce:8,technology:7});
}
console.log("100-pointer rotating external discovery budgets passed.");

// Unified shortlist and report ceilings across sources.
const {readFile}=await import("node:fs/promises");
const {selectDailyFindings}=await import("./daily-report.mjs");
const contract=JSON.parse(await readFile(new URL("../../config/plotpickle-radar/research-contract.json",import.meta.url),"utf8"));
const candidates=[];
for(const p of ["learn","create","produce","technology"])for(let n=0;n<10;n++){const id=p+"-"+n;candidates.push({id,fingerprint:id,sourceUrl:n%2?"https://github.com/example/"+id:"https://example.org/"+id,title:id,channel:n%2?"oss":"research",ossLicenseSignal:Boolean(n%2),evidenceVerified:true,evidence:"fixture",creativeValue:"fixture",nextStep:"review",rightsLabel:n%2?"MIT signal":"unknown",rightsStatus:n%2?"review-required":"reference-only",score:75,technologyScore:75,topics:p==="technology"?{}:{[p]:[contract.journey[p][0]]},technologyTopics:p==="technology"?[contract.technologyWatch.topics[0]]:[]});}
const selected=selectDailyFindings({candidates,contract,evaluationLimit:true});
assert.equal(selected.evaluationCount,24);assert.equal(selected.selectedCount,12);
for(const p of ["learn","create","produce","technology"])assert.equal(selected.evaluation.filter(x=>x.heading===p).length,6);
console.log("Unified 24-evaluation / 12-report ceiling passed.");
