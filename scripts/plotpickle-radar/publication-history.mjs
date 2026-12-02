// Permanent OSS publication membership. Observed-but-unpublished candidates are not members.
import {gunzipSync} from "node:zlib";
export function githubRepositoryUrl(value){
 const m=String(value??"").trim().match(/^https:\/\/github\.com(?::443)?\/([a-z0-9_.-]+)\/([a-z0-9_.-]+)\/?$/i);
 return m?"https://github.com/"+m[1].toLowerCase()+"/"+m[2].toLowerCase():null;
}
export function ossPublicationKeys(previous=[],legacy=null){
 const ids=new Set(legacy?.ids??[]),urls=new Set(legacy?.urls??[]);
 for(const row of previous){
  const url=githubRepositoryUrl(row?.sourceUrl),id=String(row?.id??"");
  if(/^github:\d+$/.test(id)||url){if(id)ids.add(id);if(url)urls.add(url);}
 }
 return {ids,urls};
}
export function wasPublishedOss(candidate,keys){
 const id=String(candidate?.id??""),url=githubRepositoryUrl(candidate?.sourceUrl);
 return keys.ids.has(id)||Boolean(url&&keys.urls.has(url));
}

export const LEGACY_CHECKPOINT="4651cea02e34b4a3155e78166931d888c2b0cde2";
export const LEGACY_LAST_DAY="2026-11-28";
export function loadLegacyHistory(encoded,{required=true}={}){
 if(!encoded){
  if(required)throw Error("BLOCKED: PLOTPICKLE_RADAR_LEGACY_HISTORY repository Actions secret is not configured");
  return null;
 }
 try{
  if(typeof encoded!=="string"||Buffer.byteLength(encoded)>48000)throw Error("invalid");
  const raw=encoded.trim();
  const s=JSON.parse(raw.startsWith("{")?raw:gunzipSync(Buffer.from(raw,"base64"),{maxOutputLength:262144}).toString("utf8"));
  if(s.version!==1||s.checkpoint!==LEGACY_CHECKPOINT||s.lastReportDate!==LEGACY_LAST_DAY||s.reportCount!==77||s.reviewIdentityCount!==1182||s.publishedAliasCount!==1205||!Array.isArray(s.ids)||!Array.isArray(s.aliases))throw Error("invalid");
  const ids=new Set(s.ids.map(id=>{if(typeof id!=="string"||!/^\d+$/.test(id))throw Error("invalid");return "github:"+id;}));
  const urls=new Set(s.aliases.map(x=>{const u=githubRepositoryUrl(typeof x==="string"&&/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(x)?"https://github.com/"+x:x);if(!u)throw Error("invalid");return u;}));
  if(ids.size!==s.ids.length||urls.size!==s.aliases.length||ids.size!==1197||urls.size!==1205)throw Error("invalid");
  return {ids,urls,coverage:{status:"verified-seed",checkpoint:LEGACY_CHECKPOINT,reportCount:77,stableIdCount:ids.size,aliasCount:urls.size}};
 }catch{throw Error("BLOCKED: legacy exclusion seed is invalid or does not cover the audited checkpoint");}
}
