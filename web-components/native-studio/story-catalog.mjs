export function mergeKnownStories(projects,registry){
 const stories=projects.map(p=>({...p,entryType:'studio',readiness:'saved-in-studio'}));
 const pinned=(entry,p)=>Boolean(entry.projectId&&entry.source?.kind==='ppf'&&Number.isSafeInteger(entry.source.revision)&&entry.source.revision>=0&&/^[a-f0-9]{64}$/.test(entry.source.sha256||'')&&entry.projectId===p.projectId&&entry.source.revision===p.sourceRevision&&entry.source.sha256===p.ppfSha256);
 for(const entry of registry.entries){
  const saved=stories.find(p=>p.entryType==='studio'&&pinned(entry,p));
  if(saved){
   if(!saved.sourceReferences){saved.sourceReferences=[];saved.registryEntryId=entry.entryId;saved.sourceReference=entry.source;}
   saved.sourceReferences.push({...entry.source,registryEntryId:entry.entryId});
   continue;
  }
  stories.push({...entry,entryType:'source-reference',active:false,readiness:entry.source.kind==='ppf'?'needs-import':'needs-ppf',loadable:false,registryObservedAt:registry.observedAt});
 }
 return stories.sort((a,b)=>Number(b.active)-Number(a.active)||a.title.localeCompare(b.title));
}
