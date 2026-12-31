export const bookLinks = [
 ['Story','24b-dramatic-question'],['Concept','loglines-that-carry-the-movie'],
 ['Theme','essentials-theme'],['Psychology','character-bible'],
 ['Conflict','ai-revision-conflict-stakes-escalation'],['Structure','24b-structure-guide'],
 ['Treatment','concept-to-draft'],['Scenes','essentials-scene'],
 ['Dialogue','dialogue-action'],['Subtext','dialogue-subtext'],
 ['Screenplay','reader-expectation-lab'],['Revision','revision-loss-test-lab'],
 ['Visualization','early-visual-development'],['Design','mood-colour-visual-language'],
 ['Cinematography','stage-the-shot-check-the-clip'],['Storyboard','ai-revision-visual-pageflow'],
 ['Motion','plan-the-move'],['Performance','from-desire-to-dramatic-change'],
 ['Sound','dialogue-breath-test-lab'],['Editing','hold-or-cut'],
 ['Review','essentials-audit'],['Pitch','pitch-promise-lab'],
 ['Industry','industry'],['Publishing','collaboration-ai-github-publishing']
].map(([subject,lesson],i)=>({block:i+1,id:'book-'+String(i+1).padStart(2,'0'),subject,lesson}));

// Serialized into the existing native panel. All navigation is local to its pinned snapshot.
export function createStoryMap(books,api){
 const pad=n=>String(n).padStart(2,'0'), roman=['I','II','III','IV'];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const key=d=>JSON.stringify([d.pin.projectId,d.pin.ppfSha256,d.pin.sourceRevision,d.pin.studioRevision]);
 const btn=(id,label,selected=false,extra='')=>'<button type="button" data-map="'+id+'" '+(selected?'aria-current="true" ':'')+extra+'>'+label+'</button>';
 function evidence(d,s){
  if(!s)return [Array.isArray(d.shots)?'Empty':'Unknown'];
  const flags=[];
  if(s.origin==='studio-working-copy')flags.push('Working copy');
  if(s.verifiedNativeSave===true||s.verifiedWorkingCopySave===true)flags.push('Saved');
  if(s.verifiedHumanApproval===true||s.verifiedWorkingCopyLock===true)flags.push('Approved');
  if(s.verifiedNativeLock===true||s.verifiedWorkingCopyLock===true)flags.push('Locked');
  if(!flags.length)flags.push(s.savedMarker?'Save unverified':'In progress');
  if(!Array.isArray(d.clips?.video))flags.push('Placement unknown');
  else if(s.engineShot!=null){
   const clips=d.clips.video.filter(c=>c.engineShot===s.engineShot);
   if(clips.some(c=>typeof s.sha256==='string'&&/^[a-f0-9]{64}$/.test(s.sha256)&&c.sha256===s.sha256))flags.push('Placed');
   else if(clips.length)flags.push('Placement unknown');
  }
  return flags;
 }
 const colors={'Saved':'#9be5d0','Locked':'#ffd18e','Approved':'#f4c7ff','Placed':'#b3dbff','In progress':'#ffe7a3'};
 const badge=x=>'<small style="color:'+(colors[x]||'#ddd')+'">'+x+'</small>';
 function render(d,s){
  const b=s.block,m=s.miniBlock,a=b?Math.ceil(b/6):s.act||1,q=b?Math.ceil(b/2):s.sequence;
  const shots=d.shots??[],blocks=d.blocks??[],passages=[...(d.pages??[]),...(d.unpagedPassages??[])];
  const summary=(start,end,mini)=>{
   const within=x=>x.block>=start&&x.block<=end&&(!mini||x.mini===mini);
   const rows=shots.filter(within),lines=passages.filter(within).length;
   if(!Array.isArray(d.shots))return 'Shot evidence unknown';
   if(!rows.length){
    if(lines)return lines+' passages · No shots';
    const sections=blocks.filter(x=>x.number>=start&&x.number<=end);
    const entries=mini?sections.flatMap(x=>(x.minis??[]).filter(y=>y.number===mini)):sections;
    if(entries.length&&entries.every(x=>x.sourcePresent===false))return 'Unplanned · Structure only';
    return 'No mapped passages or shots';
   }
   const states=rows.map(x=>evidence(d,x));
   return rows.length+' shots · '+['Saved','Approved','Locked','Placed'].map(k=>k+' '+(k==='Placed'&&states.some(x=>x.includes('Placement unknown'))?'unknown':states.filter(x=>x.includes(k)).length)).join(' · ');
  };
  const actStart=(a-1)*6+1;
  let h='<section class="pp-map" aria-label="Storyboard" style="--act:var(--a'+a+')"><nav aria-label="Storyboard path">'+btn('overview','Overview')+btn('a'+a,'Act '+roman[a-1])+(q?btn('s'+q,'Sequence '+pad(q)):'')+(b?btn('b'+b,'Block '+pad(b)):'')+(m?' Mini-Block '+m:'')+'</nav>';
  h+='<div class="acts">'+roman.map((r,i)=>btn('a'+(i+1),'Act '+r,a===i+1,'style="border-top:4px solid var(--a'+(i+1)+')"')).join('')+'</div>';
  if(!s.act&&!b)h+='<p>All 24 Blocks · '+summary(1,24)+'</p>';
  h+=(d.workingCopyProjection?'<p>Accepted screenplay · source-linked working-copy receipts. Select any shot to reopen its exact media.</p>':'')+'<p>'+esc(d.pin.title)+' · Act '+roman[a-1]+' · '+summary(actStart,actStart+5)+'</p>';
  for(let i=0;i<3;i++){
   const n=(a-1)*3+i+1,start=2*n-1;
   h+='<section class="seq">'+btn('s'+n,'Sequence '+pad(n),n===q)+' <small>'+summary(start,start+1)+'</small><div class="pair">';
   for(const k of [start,start+1]){
    const block=blocks.find(x=>x.number===k),book=books.find(x=>x.block===k);
    h+='<article>'+btn('b'+k,'Block '+pad(k)+' · '+esc(block?.title||block?.note||(block?.sourcePresent?'Untitled':'Structure only'))+'<small>'+summary(k,k)+'</small>',b===k)+btn(book.id,'Learn / Book '+pad(k)+' — '+book.subject+'<small>Planned · Open related lesson</small>')+'</article>';
   }
   h+='</div></section>';
  }
  if(b){
   const block=blocks.find(x=>x.number===b);
   h+='<h2 tabindex="-1" data-map-detail>Block '+pad(b)+' · '+esc(block?.title||block?.note||'Outline')+'</h2><div class="minis">';
   for(let i=1;i<=4;i++){
    const mini=block?.minis?.find(x=>x.number===i);
    h+=btn('m'+i,'Mini '+i+' '+esc(mini?.title||mini?.note)+'<small>'+summary(b,b,i)+'</small>',i===m);
   }
   h+='</div>';
   if(m){
    h+='<h3 tabindex="-1" data-map-grid>Mini-Block '+m+' · Shot positions</h3><div class="slots">';
    for(let i=1;i<=25;i++){
     const shot=shots.find(x=>x.block===b&&x.mini===m&&x.shot===i);
     h+=btn('p'+i,pad(i)+evidence(d,shot).map(badge).join(''),false,'aria-label="Shot '+pad(i)+' · '+evidence(d,shot).join(', ')+'"');
    }
    h+='</div>';
   }
  }
  return h+'<p>Act colours identify sections. Empty positions are planning space, not shots. Unknown means unavailable evidence.</p><div class="legend">'+Object.keys(colors).map(badge).join('')+'</div><p>Working copies are separate from native saves. Approval, lock and timeline placement are independent.</p></section>';
 }
 function mount(root,d,s){
  const pin=key(d);
  const current=()=>api.current()&&key(api.current())===pin&&root.querySelector('.pp-map')===map;
  const map=root.querySelector('.pp-map');
  map.onclick=event=>navigate(event.target.closest('[data-map]')?.dataset.map);
  async function navigate(id){
   if(!id||!current())return;
   const book=books.find(x=>x.id===id),n=Number(id.slice(1));
   if(book){
    if(s.block!==book.block){
     // Select through Working on before opening the read-only lesson.
     // The new mount owns the new scope and handles the return focus.
     api.select('b',book.block);
     const next=root.querySelector('.pp-map');
     if(next!==map&&api.current()&&key(api.current())===pin)return next?.openBook?.(id);
     return;
    }
    const back=btn('back','Return to Block '+pad(book.block));
    map.innerHTML=back+'<h2>Learn / Book '+pad(book.block)+' — '+book.subject+'</h2><p>Planned book · Existing Learn lesson</p><article aria-live="polite">Loading lesson…</article>';
    map.querySelector('button').focus();
    const target=map.querySelector('article');
    try{
     const lesson=await api.lesson(book.lesson);
     if(!current()||!target.isConnected)return;
     if(!lesson||lesson.id!==book.lesson)throw Error();
     target.innerHTML='<h3>'+lesson.number+'. '+esc(lesson.title)+'</h3><p>'+esc(lesson.overview)+'</p>'+(lesson.sections??[]).map(x=>'<h4>'+esc(x.heading)+'</h4>' + [...(x.paragraphs??[]),...(x.points??[])].map(y=>'<p>'+esc(y)+'</p>').join('')).join('')+(lesson.exercise?'<h4>Exercise</h4><p>'+esc(lesson.exercise)+'</p>':'');
    }catch{if(current())target.textContent='Related lesson unavailable.'}
    return;
   }
   if(id==='back'){api.render();root.querySelector('[data-map="book-'+pad(s.block)+'"]')?.focus();return}
   api.select(id[0],n);
   const focus={b:'[data-map-detail]',m:'[data-map-grid]',p:'[data-shot="'+n+'"]'}[id[0]];
   root.querySelector(focus||'[data-map="'+id+'"]')?.focus();
  }
  map.openBook=navigate;
 }
 return {render,mount,evidence};
}

export const mapStyles=`
.pp-map{--a1:#72d6a3;--a2:#88bffa;--a3:#ffbe69;--a4:#d0a2ff;overflow-wrap:anywhere;color:#f6f4fa;background:#15141a;padding:12px;border-radius:10px}
.pp-map nav,.pp-map .legend{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.pp-map :is(.pair,.acts,.minis,.slots){display:grid;gap:6px;margin:8px 0;grid-template-columns:repeat(2,minmax(0,1fr))}
.pp-map .acts{grid-template-columns:repeat(4,minmax(0,1fr))}
.pp-map .slots{grid-template-columns:repeat(5,minmax(0,1fr))}
.pp-map button{background:#23212c;color:inherit;min-width:0;min-height:44px;padding:6px;border:1px solid #777183;white-space:normal;overflow-wrap:anywhere}
.pp-map button[aria-current]{border-color:var(--act);box-shadow:inset 0 0 0 2px var(--act)}
.pp-map :focus-visible{outline:3px solid white;outline-offset:2px}
.pp-map article button{width:100%;text-align:left}
.pp-map button[data-map^="book-"]{border-left:4px solid var(--act);margin-top:4px}
.pp-map small{display:block;color:#d3cfdf;font-size:.83rem;font-weight:400}
.pp-map .seq{border-top:1px solid #514d5c;padding-top:8px}
@media(max-width:520px){.pp-map .pair{grid-template-columns:1fr}.pp-map .slots button{padding:2px}.pp-map .acts button{padding:3px}}
`;
