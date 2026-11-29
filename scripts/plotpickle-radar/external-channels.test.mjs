import assert from "node:assert/strict";
import { normalizeExternal,runExternalChannel,normalizeLibraryFallback,externalQueries } from "../../lib/verification/plotpickle-radar/external-channels.mjs";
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

const counts={learn:0,create:0,produce:0,technology:0};
for(const qs of Object.values(externalQueries)){assert.equal(qs.reduce((a,q)=>a+q[3],0),24);for(const q of qs)counts[q[0]]+=q[3];}
assert.deepEqual(counts,{learn:18,create:18,produce:18,technology:18});
console.log("70/30 external discovery budget fixtures passed.");
