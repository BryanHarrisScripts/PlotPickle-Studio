import { readFile } from "node:fs/promises";
import { selectDailyFindings, renderDailyReport } from "./daily-report.mjs";
function runTests(contract,select,render){
 const assert=(v,msg)=>{if(!v)throw Error(msg);};let count=0;
 const test=(name,fn)=>{fn();count++;};
 const fixture=(n,p="learn",over={})=>({id:"id"+n,fingerprint:"v1",sourceUrl:"https://github.com/example/repo"+n,title:"Finding "+n,channel:"oss",score:95-n,evidenceVerified:true,evidence:"Documented example",creativeValue:"Practice a technique",nextStep:"Review against curriculum",rightsLabel:"MIT code; text rights review",rightsStatus:"review-required",topics:{[p]:[contract.journey[p][0]]},...over});
 const choose=(candidates,previous=[])=>select({candidates,previous,contract});
 test("nine total and three per pillar",()=>{const c=contract.report.pillars.flatMap((p,i)=>Array.from({length:5},(_,j)=>fixture(i*5+j,p)));let s=choose(c);assert(s.selectedCount===9,"cap");assert(Object.values(s.selected).every(v=>v.length===3),"pillar cap");});
 test("no padding or unverified evidence",()=>{const s=choose([fixture(1),fixture(2,"create",{score:30}),fixture(3,"produce",{evidenceVerified:false})]);assert(s.selectedCount===1,"no padding");});
 test("duplicate IDs and canonical URLs",()=>{const s=choose([fixture(1),fixture(1,"create"),fixture(2,"produce",{sourceUrl:"https://GITHUB.COM/EXAMPLE/REPO1/"})]);assert(s.selectedCount===1,"dedupe");});
 test("unchanged prior history suppressed",()=>{let c=fixture(1);assert(choose([c],[c]).selectedCount===0,"history");assert(choose([{...c,fingerprint:"v2"}],[c]).selectedCount===1,"material change");});
 test("cross-channel eligibility",()=>{let c=contract.channels.map((x,i)=>fixture(i,contract.report.pillars[i%3],{channel:x.id}));assert(choose(c).selectedCount===4,"all channels");});
 test("unsafe URL, missing rights and unmapped topics rejected",()=>{assert(choose([fixture(1,"learn",{sourceUrl:"javascript:alert(1)"}),fixture(2,"learn",{rightsStatus:""}),fixture(3,"learn",{topics:{learn:["Not a topic"]}})]).selectedCount===0,"invalid");});
 test("report headings and empty categories",()=>{let s=choose([fixture(1)]);let body=render({date:"2026-11-28",selection:s,channelStatus:{oss:"ok",oer:"disabled"},contract});assert(body.includes("## LEARN")&&body.includes("## CREATE")&&body.includes("## PRODUCE")&&body.includes("No qualified finding today.")&&body.includes("OER: disabled"),"report");assert(!body.includes("Query effectiveness"),"compact");});
 test("deterministic output on reversed input",()=>{let c=[fixture(1),fixture(2),fixture(3,"create")];assert(JSON.stringify(choose(c).selected)===JSON.stringify(choose(c.reverse()).selected),"order");});
 const tech=(n,over={})=>fixture(n,"learn",{topics:{},score:undefined,technologyTopics:[contract.technologyWatch.topics[0]],technologyScore:90,...over});
 test("protected technology watch under saturated creative demand",()=>{const creative=contract.report.pillars.flatMap((p,i)=>Array.from({length:5},(_,j)=>fixture(i*5+j,p)));const s=choose([...creative,...[20,21,22,23].map(n=>tech(n))]);assert(s.creativeCount===9&&s.technology.length===3&&s.selectedCount===12,"protected cap");});
 test("technical-only discovery and no cross-section duplicate",()=>{const s=choose([tech(20),fixture(20),tech(21,{technologyScore:5})]);assert(s.technology.length===1&&s.creativeCount===0&&s.selectedCount===1,"technical-only or duplicate");});
 test("no weak tech padding and clear empty watch",()=>{const s=choose([tech(20,{evidenceVerified:false}),tech(21,{technologyScore:2})]);const body=render({date:"2026-11-28",selection:s,contract});assert(s.selectedCount===0&&body.includes("No qualified technology finding today."),"tech empty");});
 test("technology report has source and impact",()=>{const s=choose([tech(20)]);const body=render({date:"2026-11-28",selection:s,contract});assert(body.includes("## AI EVOLUTION")&&body.includes(contract.technologyWatch.subtitle)&&body.includes("Studio impact:")&&body.includes("https://github.com/example/repo20"),"tech report");});
 test("AI concept discovery supports harnesses, agents and multi-model systems",()=>{const topics=["Agent harnesses and execution environments","Autonomous and human-directed agents","Multi-model systems, routing and interoperability"];const s=choose(topics.map((topic,i)=>tech(30+i,{technologyTopics:[topic]})));assert(s.technology.length===3,"concept coverage");});
 return count;
}
const contract = JSON.parse(await readFile(new URL("../../config/plotpickle-radar/research-contract.json", import.meta.url), "utf8"));
console.log(runTests(contract, selectDailyFindings, renderDailyReport) + " compact daily-report fixtures passed");
