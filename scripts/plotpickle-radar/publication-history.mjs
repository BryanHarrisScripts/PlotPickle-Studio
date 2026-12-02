// Permanent OSS publication membership. Observed-but-unpublished candidates are not members.
export function githubRepositoryUrl(value){
 const m=String(value??"").trim().match(/^https:\/\/github\.com(?::443)?\/([a-z0-9_.-]+)\/([a-z0-9_.-]+)\/?$/i);
 return m?"https://github.com/"+m[1].toLowerCase()+"/"+m[2].toLowerCase():null;
}
export function ossPublicationKeys(previous=[]){
 const ids=new Set(),urls=new Set();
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
