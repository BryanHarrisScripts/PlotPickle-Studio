export function searchScreenplayInventory(inventory, query, offset=0) {
  if (typeof query!=='string'||query.length>160||!Number.isSafeInteger(offset)||offset<0) throw Error('Invalid search');
  const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const tokens=[...new Set(normalize(query))];
  if (!tokens.length) throw Error('Enter a screenplay title');
  const normalized=tokens.join(' ');
  const matches=[];
  for (const file of inventory.files) {
    const words=normalize(file.titleFromFilename);
    if (!tokens.every(token=>words.includes(token))) continue;
    const path=file.path.split('/').map(encodeURIComponent).join('/');
    const exact=words.join(' ')===normalized;
    matches.push({title:file.titleFromFilename,path:file.path,match:exact?'exact-filename-title':'partial-filename-title',
      availability:'listed-in-github',studioStorage:'not-checked',analysisPermission:'not-verified',
      fileUrl:'https://github.com/'+inventory.repository+'/blob/'+inventory.revision+'/'+path});
  }
  matches.sort((a,b)=>Number(b.match.startsWith('exact'))-Number(a.match.startsWith('exact')));
  const pageSize=20;
  return {sourceRevision:inventory.revision,indexedFiles:inventory.count,matchCount:matches.length,
    nextOffset:offset+pageSize<matches.length?offset+pageSize:null,references:matches.slice(offset,offset+pageSize)};
}
