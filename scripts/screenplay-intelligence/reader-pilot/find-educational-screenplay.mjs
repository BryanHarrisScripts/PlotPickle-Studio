const normalizedWords = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const pageSize = 20;

export function searchScreenplayInventory(inventory, query = '', offset = 0) {
  if (typeof query !== 'string' || query.length > 160 || !Number.isSafeInteger(offset) || offset < 0) {
    throw Error('Invalid screenplay search');
  }
  const words = normalizedWords(query);
  if (query.trim() && !words.length) throw Error('Enter part of a screenplay title or leave the search blank to browse');
  const tokens = [...new Set(words)];
  const normalized = words.join(' ');
  const matches = [];
  for (const file of inventory.files) {
    const titleWords = normalizedWords(file.titleFromFilename);
    if (!tokens.every(term => titleWords.some(word => word === term || (term.length >= 2 && word.startsWith(term))))) continue;
    const match = !tokens.length ? 'browse-filename-title'
      : titleWords.join(' ') === normalized ? 'exact-filename-title' : 'partial-filename-title';
    const path = file.path.split('/').map(encodeURIComponent).join('/');
    matches.push({title:file.titleFromFilename,path:file.path,match,
      availability:'listed-in-github',studioStorage:'not-checked',analysisPermission:'not-verified',
      fileUrl:'https://github.com/'+inventory.repository+'/blob/'+inventory.revision+'/'+path});
  }
  const collator = new Intl.Collator('en',{sensitivity:'base',numeric:true});
  matches.sort((a,b)=>Number(b.match==='exact-filename-title')-Number(a.match==='exact-filename-title')
    || collator.compare(a.title,b.title) || a.path.localeCompare(b.path,'en'));
  const start = matches.length && offset < matches.length ? offset : 0;
  return {sourceRevision:inventory.revision,indexedFiles:inventory.count,matchCount:matches.length,
    offset:start,pageSize,previousOffset:start ? Math.max(0,start-pageSize) : null,
    nextOffset:start+pageSize<matches.length ? start+pageSize : null,references:matches.slice(start,start+pageSize)};
}
