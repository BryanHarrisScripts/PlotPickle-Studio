// Validate a warm in-memory workspace against a fresh account-scoped catalogue.
export function sameActiveWorkspace(pin,catalogue,catalogId){
 if(!pin||!catalogue||!Array.isArray(catalogue.projects)||catalogue.schema!=="plotpickle.project-catalog.v1")return false;
 const active=catalogue.projects.filter(x=>x.active===true);
 if(active.length!==1)return false;
 const entry=active[0];
 return Boolean(pin.projectId&&/^[a-f0-9]{64}$/.test(pin.ppfSha256??"")&&Number.isSafeInteger(pin.sourceRevision)&&Number.isSafeInteger(pin.studioRevision)&&
  entry.projectId===pin.projectId&&entry.ppfSha256===pin.ppfSha256&&entry.sourceRevision===pin.sourceRevision&&catalogue.studioRevision===pin.studioRevision&&
  (catalogId===undefined||entry.catalogId===catalogId));
}
