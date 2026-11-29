import { createHash } from "node:crypto";
const queries={
 oer:[["learn","Story craft","creative writing"],["learn","Film language","film studies"],["learn","Creative exercises","creative writing exercises"],["create","Screenplays","screenwriting"],["produce","Cinematography","cinematography"]],
 literature:[["learn","Story analysis","fiction"],["learn","Story craft","short stories"],["create","Characters","bildungsromans"],["create","Worlds","fantasy fiction"]],
 research:[["learn","Story craft","narrative storytelling"],["learn","Mentorship","creative writing pedagogy"],["learn","Creative criticism","writing feedback"],["create","Characters","narrative character development"],["technology","Agent harnesses and execution environments","language model agent harness"],["technology","Multi-model systems, routing and interoperability","multimodal model routing"]]
};
const text=v=>typeof v==="string"?v.trim().slice(0,300):"";
const normalize=v=>String(v??"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const phrase=(hay,needle)=>(" "+normalize(hay)+" ").includes(" "+normalize(needle)+" ");
const https=v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}};
const array=v=>Array.isArray(v)?v:[];
const names=v=>array(v).map(x=>text(typeof x==="string"?x:x?.name)).filter(Boolean).join(" ");
const licence=v=>{const s=typeof v==="string"?v:text(v?.id??v?.["@id"]??v?.url);return /^https:\/\/creativecommons\.org\/(?:licenses|publicdomain)\//i.test(s)?s:"";};
function requestFor(channel,q){
 const headers={Accept:"application/json","User-Agent":"PlotPickleRadar/1.0 (https://plotpickle.com)"};
 if(channel==="oer")return ["https://oersi.org/api/search/oer_data/_search",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({size:6,_source:["id","name","keywords","license","inLanguage","description"],query:{multi_match:{query:q,fields:["name^3","description","keywords"],operator:"and"}}})}];
 const u=new URL(channel==="literature"?"https://gutendex.com/books/":"https://api.openalex.org/works");
 if(channel==="literature"){u.searchParams.set("topic",q);u.searchParams.set("languages","en");u.searchParams.set("copyright","false");}
 else{u.searchParams.set("search",q);u.searchParams.set("per_page","6");u.searchParams.set("select","id,doi,display_name,publication_year,primary_location,open_access");}
 return [u.href,{method:"GET",headers}];
}
export function normalizeExternal(channel,row,query,now=new Date()){
 const [pillar,topic,term]=query;
 let id,title,url,rights,rightsStatus="reference-only",match=false,evidence;
 if(channel==="oer"){
  const r=row?._source??row;
  url=https(r?.id);title=text(r?.name);id=url;
  const keys=names(r?.keywords);
  match=phrase(title,term)||phrase(keys,term)||phrase(text(r?.description),term);
  const l=licence(Array.isArray(r?.license)?r.license[0]:r?.license);
  rights=l?"OERSI item licence signal: "+l+"; verify actual resource and attribution":"Item licence unavailable; reference only";
  rightsStatus=l?"review-required":"reference-only";
  evidence="OERSI catalogue title/keywords or description match: "+term;
 }else if(channel==="literature"){
  if(!Number.isSafeInteger(row?.id)||row.id<=0||row.copyright!==false)return null;
  id=String(row.id);url="https://www.gutenberg.org/ebooks/"+id;title=text(row.title);
  match=array(row.subjects).concat(array(row.bookshelves)).some(x=>phrase(x,term));
  rights="Catalogue indicates US public domain; edition, translator and Canadian/other jurisdiction rights unverified";
  evidence="Project Gutenberg catalogue subject match: "+term;
 }else if(channel==="research"){
  id=text(row?.id);if(!/^https:\/\/openalex\.org\/W\d+$/i.test(id))return null;
  url=https(row.doi)||id;title=text(row.display_name);
  match=phrase(title,term);
  const l=text(row.primary_location?.license);
  rights=l?"Indexed location licence signal: "+l+"; verify paper and version":"Publication rights unverified; reference only";
  rightsStatus=l?"review-required":"reference-only";
  evidence="OpenAlex publication title match: "+term+(Number.isInteger(row.publication_year)?" ("+row.publication_year+")":"");
 }else return null;
 if(!id||!title||!url||!match)return null;
 const fingerprint=createHash("sha256").update(JSON.stringify([title,rights])).digest("hex");
 return {id:channel+":"+id,sourceUrl:url,title,channel,fingerprint,evidenceVerified:true,evidence,rightsLabel:rights,rightsStatus,score:pillar==="technology"?undefined:65,technologyScore:pillar==="technology"?65:undefined,topics:pillar==="technology"?{}:{[pillar]:[topic]},technologyTopics:pillar==="technology"?[topic]:[],creativeValue:"Metadata research lead for "+topic+"; educational or technical value not independently established.",nextStep:"Review the original source, scope and rights; compare with Studio before Responsible Adoption.",provenance:{source:url,observedAt:now.toISOString(),sourceKind:"catalogue-metadata"},rankingBasis:"preliminary catalogue relevance; no content imported"};
}
async function boundedJson(response){
 if(!response.ok)throw Error("HTTP "+response.status);
 if(!response.body?.getReader){return response.json();} // fixture compatibility
 const reader=response.body.getReader();let bytes=0;const chunks=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1500000){await reader.cancel();throw Error("response limit");}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
export function normalizeLibraryFallback(row,query,now=new Date()){
 const [pillar,topic,term]=query;
 const key=text(row?.key),title=text(row?.title);
 if(!/^\/works\/OL\d+W$/.test(key)||!title||row?.ebook_access!=="public"||!array(row.subject).some(s=>phrase(s,term)))return null;
 const url="https://openlibrary.org"+key;
 const rights="Open Library public-read access signal only; copyright, edition and reuse permissions unverified";
 return {id:"openlibrary:"+key,sourceUrl:url,title,channel:"literature",fingerprint:createHash("sha256").update(JSON.stringify([title,rights])).digest("hex"),evidenceVerified:true,evidence:"Open Library catalogue subject match: "+term,rightsLabel:rights,rightsStatus:"reference-only",score:65,topics:{[pillar]:[topic]},technologyTopics:[],creativeValue:"Literary research lead for "+topic+"; teaching value not independently established.",nextStep:"Review the work, edition and applicable rights before Responsible Adoption.",provenance:{source:url,observedAt:now.toISOString(),sourceKind:"open-library-catalogue-metadata"},rankingBasis:"preliminary catalogue relevance; no content imported"};
}
export async function runLiteratureFallback({fetchImpl=globalThis.fetch,now=new Date(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const candidates=new Map(),errors=[];let successes=0,failures=0,rows=0;
 for(const q of queries.literature){
  try{
   const url=new URL("https://openlibrary.org/search.json");url.searchParams.set("q",`subject:"${q[2]}" AND ebook_access:public AND language:eng`);url.searchParams.set("fields","key,title,subject,ebook_access");url.searchParams.set("limit","6");
   const payload=await boundedJson(await fetchImpl(url.href,{headers:{Accept:"application/json","User-Agent":"PlotPickleRadar/1.0 (https://plotpickle.com)"},redirect:"error",signal:AbortSignal.timeout(20000)}));
   if(!Array.isArray(payload?.docs))throw Error("invalid result schema");successes++;
   for(const row of payload.docs.slice(0,6)){rows++;const c=normalizeLibraryFallback(row,q,now);if(c&&!candidates.has(c.id))candidates.set(c.id,c);}
  }catch(e){failures++;errors.push(safeFailure(e));if(/^HTTP (403|429)$/.test(e.message))break;}
  await sleep(1500);
 }
 return {status:successes?(failures?"partial":"ok"):"unavailable",candidates:[...candidates.values()],diagnostics:{provider:"Open Library",plannedQueries:queries.literature.length,successes,failures,rows,errors}};
}
function safeFailure(e){return /^HTTP \d+$/.test(e?.message)?e.message:e?.name==="TimeoutError"?"timeout":e?.message==="invalid result schema"?"invalid schema":e?.cause?.code==="ECONNRESET"?"connection reset":"request or schema failure";}
export async function runExternalChannel(channel,{fetchImpl=globalThis.fetch,now=new Date(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 if(!queries[channel])throw Error("Unknown channel");
 const candidates=new Map();let successes=0,failures=0,rows=0;const errors=[];
 for(const q of queries[channel]){
  try{
   const [url,opts]=requestFor(channel,q[2]);
   const payload=await boundedJson(await fetchImpl(url,{...opts,redirect:"error",signal:AbortSignal.timeout(15000)}));
   const list=channel==="oer"?payload?.hits?.hits:payload?.results;
   if(!Array.isArray(list))throw Error("invalid result schema");
   successes++;
   for(const row of list.slice(0,6)){rows++;const c=normalizeExternal(channel,row,q,now);if(!c)continue;const prior=candidates.get(c.id);if(!prior)candidates.set(c.id,c);else{for(const [p,ts] of Object.entries(c.topics))prior.topics[p]=[...new Set([...(prior.topics[p]??[]),...ts])];prior.technologyTopics=[...new Set([...prior.technologyTopics,...c.technologyTopics])];if(c.score)prior.score=c.score;if(c.technologyScore)prior.technologyScore=c.technologyScore;}}
  }catch(e){failures++;errors.push(safeFailure(e));if(/^HTTP (403|429)$/.test(e.message))break;}
  await sleep(1000);
 }
 const primary={status:successes?(failures?"partial":"ok"):"unavailable",candidates:[...candidates.values()],diagnostics:{provider:channel==="literature"?"Gutendex":channel,plannedQueries:queries[channel].length,successes,failures,rows,errors}};
 if(channel==="literature"&&primary.status==="unavailable"){const fallback=await runLiteratureFallback({fetchImpl,now,sleep});return {...fallback,diagnostics:{...fallback.diagnostics,primary:primary.diagnostics}};}
 return primary;
}
