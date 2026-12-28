// Compile metadata into the sandboxed panel. No network or reader access on browse.
export function studyProjection(inventory) {
  const {revision,files,count}=inventory;
  if (!/^[a-f0-9]{40}$/.test(revision) || !Array.isArray(files) ||
      !files.length || count !== files.length) throw Error('Invalid study inventory');
  const paths=new Set(), groups=new Set();
  const collator=new Intl.Collator('en',{sensitivity:'base',numeric:true});
  for (const {path,blob,titleFromFilename:title} of files) {
    if (!/^education\/screenplays\/[^/]+\.pdf$/i.test(path) || paths.has(path) ||
        !/^[a-f0-9]{40}$/.test(blob) || !title?.trim()) throw Error('Invalid study row');
    paths.add(path);
    groups.add(blob);
  }
  const refs=files.map(({path,blob,titleFromFilename:title})=>({
    path,title,readerPath:'/learn/screenplay-reader/catalogue/'+blob+'/'
  })).sort((a,b)=>collator.compare(a.title,b.title)||a.path.localeCompare(b.path,'en'));
  return {sourceRevision:revision,distinct:groups.size,refs};
}

// This function runs inside the native frame. Keep all dependencies explicit.
export function studyResults(catalogue,query,offset,escape,link) {
  const words=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const tokens=words(query);
  if (query.trim() && !tokens.length) return '<p>Enter part of a title or choose Browse all.</p>';
  const exact=title=>words(title).join(' ')===tokens.join(' ');
  const matches=catalogue.refs.filter(({title})=>{
    const parts=words(title);
    return tokens.every(t=>parts.some(w=>w===t||(t.length>=2&&w.startsWith(t))));
  });
  if (tokens.length) matches.sort((a,b)=>Number(exact(b.title))-Number(exact(a.title)));
  const page=matches.slice(offset,offset+20);
  const list=page.map(item=>{
    const aliases=catalogue.refs.filter(r=>r.readerPath===item.readerPath);
    const label=aliases.length>1?' <span class="dim">Same file under '+aliases.length+' names</span>':'';
    const filename=item.path.split('/').pop();
    return '<li data-study-path="'+escape(item.path)+'" style="display:flex;flex-wrap:wrap;align-items:baseline;gap:.25rem 1rem;padding:.5rem 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere">'+
      '<span style="flex:1 1 10rem;min-width:0">'+escape(item.title)+label+'</span>'+
      '<span style="flex:1.2 1 10rem;min-width:0;overflow-wrap:anywhere">'+link(filename,'https://plotpickle.com'+item.readerPath)+'</span></li>';
  }).join('');
  return '<p data-study-revision="'+catalogue.sourceRevision+'">'+catalogue.refs.length+' file names · '+
    catalogue.distinct+' distinct files. Choose a filename to check access. A listing does not grant permission to read or reuse a script.</p>'+
    (page.length?'<p>Showing '+(offset+1)+'–'+(offset+page.length)+' of '+matches.length+(matches.length===1?' file name':' file names')+'</p><ul>'+list+'</ul>':'<p>No matching title. Try a shorter search.</p>')+
    '<div class="bar">'+(offset?'<button data-offset="'+(offset-20)+'">Previous results</button>':'')+
    (offset+20<matches.length?'<button data-offset="'+(offset+20)+'">Next results</button>':'')+'</div>';
}

export function withStudyMenu(template,inventory) {
  const projection=JSON.stringify(studyProjection(inventory)).replace(/</g,'\\u003c');
  for (const token of ['__STUDY_INDEX__','__STUDY_RESULTS__']) {
    if (template.split(token).length!==2) throw Error('Missing or duplicate study anchor');
  }
  return template.replace('__STUDY_INDEX__',()=>projection)
    .replace('__STUDY_RESULTS__',()=> '('+studyResults.toString()+')');
}
