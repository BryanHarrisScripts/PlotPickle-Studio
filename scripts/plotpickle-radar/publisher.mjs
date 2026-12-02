import { createHash } from "node:crypto";
import {ossPublicationKeys,wasPublishedOss} from "./publication-history.mjs";
const prefix="[PLOTPICKLE RADAR]";
const marker="<!-- PLOTPICKLE-RADAR-MONTH -->";
const dayMarker=date=>"<!-- PLOTPICKLE-RADAR-DAY:"+date+" -->";
const stateMarker=/<!-- PLOTPICKLE-RADAR-STATE:([A-Za-z0-9+/=]+) -->/;
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s);
export function monthOf(date){if(!validDate(date))throw Error("Invalid Radar date");return date.slice(0,7);}
const titleFor=month=>prefix+" "+month;
export function stateFor(selection,date){
 const candidates=[...Object.values(selection.selected).flat(),...selection.technology];
 if(candidates.length>12)throw Error("Report ceiling exceeded");
 return {version:1,date,findings:candidates.map(c=>({id:c.id,fingerprint:c.fingerprint,sourceUrl:c.sourceUrl})),observedOssIds:[...new Set(selection.observedOssIds??[])].filter(x=>/^github:\d+$/.test(x)).slice(0,700)};
}
function validateState(s){
 if(s?.version!==1||!validDate(s.date)||!Array.isArray(s.findings)||s.findings.length>12)throw Error("Invalid Radar state");
 for(const c of s.findings)if(typeof c.id!=="string"||!c.id||typeof c.fingerprint!=="string"||!c.fingerprint||typeof c.sourceUrl!=="string"||!c.sourceUrl.startsWith("https://"))throw Error("Invalid finding state");
 if(s.observedOssIds!==undefined&&(!Array.isArray(s.observedOssIds)||s.observedOssIds.length>700||s.observedOssIds.some(x=>typeof x!=="string"||!/^github:\d+$/.test(x))))throw Error("Invalid observed OSS state");
 return s;
}
export function composeComment(report,state){
 validateState(state);
 if(!report.startsWith(dayMarker(state.date))||report.includes("<!-- PLOTPICKLE-RADAR-STATE:"))throw Error("Report marker mismatch");
 const encoded=Buffer.from(JSON.stringify(state),"utf8").toString("base64");
 return report.trimEnd()+"\n\n<!-- PLOTPICKLE-RADAR-STATE:"+encoded+" -->";
}
export function parseComment(body){
 const m=String(body??"").match(stateMarker);if(!m){if(/^<!-- PLOTPICKLE-RADAR-DAY:\d{4}-\d{2}-\d{2} -->/.test(String(body??"")))throw Error("Published day missing identity state");return null;}
 const state=validateState(JSON.parse(Buffer.from(m[1],"base64").toString("utf8")));
 if(!body.startsWith(dayMarker(state.date)))throw Error("State/date mismatch");
 return state;
}
export function createApi({repository,token,fetchImpl=globalThis.fetch}){
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)||!token)throw Error("Missing repository or token");
 const base="https://api.github.com/repos/"+repository;
 async function request(path,method="GET",body){
  const r=await fetchImpl(base+path,{method,redirect:"error",signal:AbortSignal.timeout(20000),headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+token,"X-GitHub-Api-Version":"2022-11-28","User-Agent":"PlotPickleRadar","Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok)throw Error("Radar GitHub API "+method+" HTTP "+r.status);
  return r.json();
 }
 async function pages(path){
  const all=[];
  for(let page=1;page<=30;page++){const rows=await request(path+(path.includes("?")?"&":"?")+"per_page=100&page="+page);if(!Array.isArray(rows))throw Error("Invalid API list");all.push(...rows);if(rows.length<100)return all;}
  throw Error("Radar pagination limit reached; refusing incomplete state");
 }
 return {request,pages};
}
export async function loadPublishedState(api,date){
 const month=monthOf(date);
 // Read every official monthly issue, not just a sliding lookback window.
 const issues=(await api.pages("/issues?state=all")).filter(i=>!i.pull_request&&typeof i.title==="string"&&/^\[PLOTPICKLE RADAR\] \d{4}-\d{2}$/.test(i.title)&&String(i.body??"").startsWith(marker)&&i.user?.login==="github-actions[bot]");
 const byMonth=new Map(), states=new Map();
 for(const issue of issues){
  const m=issue.title.slice(-7);if(m>month)continue;
  if(byMonth.has(m))throw Error("Duplicate Radar monthly issue");byMonth.set(m,issue);
  for(const comment of await api.pages("/issues/"+issue.number+"/comments")){
   if(comment.user?.login!=="github-actions[bot]")continue;
   const s=parseComment(comment.body);if(!s)continue;
   if(monthOf(s.date)!==m)throw Error("State/month mismatch");
   if(s.date>date)throw Error("Unexpected future published Radar day");
   if(states.has(s.date))throw Error("Duplicate published Radar day");
   states.set(s.date,s);
  }
 }
 return {issue:byMonth.get(month)??null,alreadyPublished:states.has(date),observed:Object.fromEntries([...states.values()].sort((a,b)=>a.date.localeCompare(b.date)).flatMap(s=>(s.observedOssIds??[]).map(id=>[id,s.date]))),previous:[...states.values()].sort((a,b)=>a.date.localeCompare(b.date)).flatMap(s=>s.findings)};
}
export async function publishDaily(api,{date,report,selection,legacyHistory=null}){
 const loaded=await loadPublishedState(api,date);if(loaded.alreadyPublished)return {status:"already-published",issue:loaded.issue?.number};
 const publishedOss=ossPublicationKeys(loaded.previous,legacyHistory);
 const proposed=[...Object.values(selection.selected).flat(),...selection.technology];
 if(proposed.some(c=>(c.channel==="oss"||/^github:\d+$/.test(c.id))&&wasPublishedOss(c,publishedOss)))throw Error("Previously published OSS cannot be published again");
 let issue=loaded.issue;
 if(!issue)issue=await api.request("/issues","POST",{title:titleFor(monthOf(date)),body:marker+"\n\nDaily public research leads. Responsible Adoption requires documented rights and human approval. No automatic integration."});
 if(!Number.isInteger(issue.number))throw Error("Missing monthly issue identity");
 const state=stateFor(selection,date),body=composeComment(report,state);
 const comment=await api.request("/issues/"+issue.number+"/comments","POST",{body});
 if(!Number.isInteger(comment.id))throw Error("Missing published comment identity");
 const readback=await api.request("/issues/comments/"+comment.id);
 if(readback.body!==body)throw Error("Radar publication readback mismatch");
 return {status:"published",issue:issue.number,comment:comment.id,digest:createHash("sha256").update(body).digest("hex")};
}
