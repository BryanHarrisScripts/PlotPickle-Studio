let referenceRequest=0;
let screenplayCurrentQuery='';
function repositoryScreenplayResults(result){
 if(!result)return '';
 const header='<section aria-label="Screenplay file results"><h3>Screenplay files</h3><p class="note">'+esc(result.indexedFiles)+' titles indexed. Links open the source in a new tab; Studio does not load or read the PDF.</p>';
 if(!result.references.length)return header+'<p>No matching screenplay title in the indexed collection.</p></section>';
 const rows=result.references.map(file=>studyLinks([{title:file.title,publisher:'Open PDF on GitHub',url:file.fileUrl}])).join('');
 return header+'<p>Showing '+esc(result.offset+1)+'–'+esc(result.offset+result.references.length)+' of '+esc(result.matchCount)+'</p>'+rows+
  (result.previousOffset===null?'':button('Previous results','data-screenplay-search="page" data-offset="'+esc(result.previousOffset)+'"'))+
  (result.nextOffset===null?'':button('Next results','data-screenplay-search="page" data-offset="'+esc(result.nextOffset)+'"'))+'</section>';
}
function screenplayReferencePanel(){
 return '<section class="asset" aria-label="Screenplay Study search"><h2>Find a screenplay</h2><p class="note">Search with a full or partial title, or browse the collection. Curated references may also match a writer or craft topic.</p><label for="screenplayReferenceQuery">Screenplay title</label> <input type="search" id="screenplayReferenceQuery" maxlength="160"> '+button('Search screenplays','data-screenplay-search="title"')+' '+button('Browse all screenplays','data-screenplay-search="browse"')+'<div id="screenplayReferenceResults" aria-live="polite"></div></section>';
}
async function searchScreenplayReferences(mode='title',offset=0){
 const input=$('screenplayReferenceQuery'), status=$('screenplayReferenceResults');
 if(!input||!status)return;
 if(mode==='browse')input.value='';
 if(mode!=='page')screenplayCurrentQuery=input.value.trim();
 // Paging follows the committed query, not unsent edits to the input.
 if(mode==='page')input.value=screenplayCurrentQuery;
 const serial=++referenceRequest;
 status.textContent='Looking up screenplays…';
 try{
  const args={query:screenplayCurrentQuery};
  if(offset)args.offset=offset;
  const result=await call('studio_find_screenplay_references',args);
  if(serial!==referenceRequest||!status.isConnected)return;
  const curated=result.references.length?'<section aria-label="Curated references"><h3>Publisher links and exercises</h3>'+result.references.map(ref=>'<section><h4>'+esc(ref.title)+'</h4><p>'+esc(ref.writer)+(ref.draft?' · '+esc(ref.draft):'')+'</p>'+studyLinks([{title:ref.title,publisher:ref.publisher,url:ref.url}])+'<p>'+esc(ref.focus)+'</p><p><strong>Exercise:</strong> '+esc(ref.exercise)+'</p></section>').join('')+'</section>':'';
  status.innerHTML=repositoryScreenplayResults(result.repository)+curated+studyLinks([{...result.directory,publisher:result.directory.author}]);
  if(mode==='page') { const results=status.querySelector('section'); if(results){results.tabIndex=-1;results.focus();} }
 }catch(error){if(serial===referenceRequest&&status.isConnected)status.textContent='Could not search screenplays: '+error.message;}
}
