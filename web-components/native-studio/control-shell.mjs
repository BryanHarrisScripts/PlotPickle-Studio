// #301. Navigation metadata only. No capability, story or approval data.
const originalControlGroups=[
 ['', [
  ['Audit','PickleCheck','Review the overall readiness of the selected film.','Source-backed findings, missing prerequisites, continuity concerns and delivery blockers, with locations and recommendations.','Viewing Audit does not generate media, run an audit or repair a story.'],
  ['Graph','PickleGraph','Explore connections between Learn, Elara skills, screenplay studies, and StoryMap Blocks.','Related resources and authenticated reference retrieval are available. Consulted and applied knowledge require separate evidence.','Retrieval does not establish consultation or application; no story changes.']]],
 ['Production',[
  ['Agents','PickleCrew','Coordinate Elara’s creative disciplines and authorized production tasks.','Task purpose, discipline, source, queued/running/blocked/completed state, evidence, next decision and cancellation when supported.','No simulated crew, automatic spawning or unverified job counts.'],
  ['Approvals','PickleGate','Review genuine creator decisions before work proceeds.','Pending and completed approvals, exact item and revision, prior decisions and supporting evidence.','Existing Save and Lock authority remains unchanged; opening this view cannot approve an item.'],
  ['Budget','PickleSpend','Understand actual production and compute usage.','Verified allowance and provider usage, estimates versus actual costs, owner limits, and explicitly unknown values.','No invented credits, estimated costs presented as actual, or automatic purchases.']]],
 ['Continuity',[
  ['Locks','PickleLock','Protect approved characters, wardrobe, worlds, reference images and saved media.','Exact locked revisions, approved scope, reference evidence and lock history/logs.','Opening this view does not lock, unlock or alter any asset.'],
  ['Alerts','PickleProof','Identify potential drift, missing assets and conflicting information.','Evidence-backed finding, severity, affected scene or shot, explanation and suggested resolution.','Distinguish a warning from a confirmed error; no automatic repair.'],
  ['Versions','PickleTrack','Understand changes to drafts, approved revisions and media.','Revision identity, timestamps, comparison and version-freeze evidence.','No silent rollback, overwrite or deletion.']]],
 ['Quality Control',[
  ['Shots','PickleGrid','Review shot-by-shot readiness mapped to StoryMap and Storyboard.','Act, Block, Mini-block and shot; planned versus actual duration, verified media, approval evidence and links to shot review.','No invented coverage or approval state; use existing Storyboard review for actual work.'],
  ['Camera','PickleLens','Review how framing, perspective, lens, movement, lighting and staging serve the story.','Shot intention, camera plan, observed visual evidence and continuity differences.','Recommendations are not automatic camera or media edits.'],
  ['Grade','PickleGrade','Review picture tone, color, exposure, artifacts and visual intention.','Lookbook references, shot and sequence comparisons, and corrective recommendations for the Editor.','No duplicate grading editor or automatic picture edits.'],
  ['AudioMix','PickleMix','Review dialogue intelligibility, timing, Foley, ambience, music and balance.','Actual measurements, stems, clipping, synchronization and delivery-specific loudness requirements.','Separate measurements from recommendations; no universal loudness preset or unsupported mixing claim.']]],
 ['Delivery',[
  ['Rights','PickleClear','Identify documented usage permissions, restrictions and missing rights evidence.','Source and asset-specific rights, authorized scope, unresolved restrictions and applicable findings.','Unknown is not cleared; opening this view does not grant rights.'],
  ['Provenance','PickleTrace','Trace media and creative inputs to known origins.','Origin, version, generation or import history, verification and metadata.','No watermark, licence or origin claim without evidence.'],
  ['Captions','PickleCaption','Review subtitle and caption text, timing, speaker identification and accessibility.','Language, missing/draft/verified caption status and actual audio comparison.','No caption completion or correctness is claimed without evidence.'],
  ['Credits','PickleCredit','Review cast, crew, creator and third-party acknowledgements.','Documented credits, research/source attribution and clearly proposed entries.','Distinguish documented attribution from unverified suggestions.'],
  ['Export','PickleReady','Review delivery readiness before using the existing Workspace Export.','Approved picture and sound, captions, credits, rights, technical specifications and unresolved blockers.','Opening Control does not render, export or publish a film.']]]
];
// Owner-approved #332: stable internal route IDs, one visible destination per task.
const originalRows=originalControlGroups.flatMap(([,items])=>items);
const row=name=>originalRows.find(x=>x[0]===name);
export const workspaceQuality=Object.freeze(['Shots','Camera','Grade','AudioMix'].map(row));
export const libraryVersion=row('Versions');
export const controlGroups=Object.freeze([
 ['', ['Audit','Agents','Graph'].map(row)],
 ['Production',['Approvals','Budget'].map(row)],
 ['Continuity',['Locks','Alerts'].map(row)],
 ['Delivery',['Rights','Provenance','Captions','Credits'].map(row)]
]);
// #305: source-local, decorative 24x24 line glyphs, using the same nav-icon
// geometry and currentColor conventions as Studio and Workspace.
export const controlIconPaths=Object.freeze({
 Audit:'M9 3h6v3H9z M8 5H5v16h14V5h-3 M8 12l2 2 5-5 M8 18h8',
 Graph:'M6 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M18 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M12 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M8 6h8 M7 8l4 8 M17 8l-4 8',
 Agents:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 20v-2a6 6 0 0 1 12 0v2 M16 5a3 3 0 0 1 0 6 M21 20v-2a5 5 0 0 0-4-5',
 Approvals:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z M8 12l3 3 5-6',
 Budget:'M4 6h14a2 2 0 0 1 2 2v12H4a2 2 0 0 1-2-2V6l12-3 3 3 M20 11h-6a2 2 0 0 0 0 4h6 M15 13h1',
 Locks:'M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 Alerts:'M12 3l10 18H2z M12 9v5 M12 18h.01',
 Versions:'M4 5v5h5 M4 10a8 8 0 1 1 2 8 M12 7v5l4 2',
 Shots:'M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z',
 Camera:'M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0z',
 Grade:'M4 5v14 M12 5v14 M20 5v14 M2 9h4 M10 15h4 M18 8h4',
 AudioMix:'M3 13v2 M7 10v8 M11 5v14 M15 8v8 M19 11v4 M22 13v2',
 Rights:'M12 3l8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6z M8 12l3 3 5-6',
 Provenance:'M10 7l2-2a4 4 0 0 1 6 6l-2 2 M14 17l-2 2a4 4 0 0 1-6-6l2-2 M9 15l6-6',
 Captions:'M3 5h18v14H3z M5 11h5 M14 11h5 M5 15h8 M16 15h3',
 Credits:'M3 5h18v14H3z M7 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0z M5 16a4 4 0 0 1 8 0 M15 9h3 M15 13h3'
});
export function installControl(groups,labels,busy,mountGraph,icons,mountReaders,api={},quality=[],version=null){
 const by=id=>document.getElementById(id);
 const button=id=>document.querySelector('[data-pp-nav-group="'+id+'"]');
 const rail=by('ppControlBody'),screen=by('ppControlScreen'),work=screen.parentNode;
 const entries=new Map(),buttons=new Map();
 const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n};
 let route='ControlAudit',showing=false,previous=null,selected=null,graphDispose=null;
 const workQuality=id=>quality.some(r=>'Control'+r[0]===id);
 const workGroup=id=>['ControlGrade','ControlAudioMix'].includes(id)?'Edit':'Quality Control';
 const workLabel=id=>workQuality(id)?(workGroup(id)==='Edit'?'Workspace / Edit':'Workspace / Control'):'Oversight';
 const titleFor=id=>id==='Agents'?'Live Read':id;
 const goto=(textValue,fn,target='Workspace')=>{const b=text('button',textValue);b.type='button';b.onclick=()=>{leave(target);fn()};return b;};
 const showGroup=(key,open)=>{
  const b=button(key);b.setAttribute('aria-expanded',String(open));
  by(b.getAttribute('aria-controls')).hidden=!open;
  b.querySelector('.pp-nav-caret').textContent=open?'\u25be':'\u25b8';
 };
 for(const [group,items] of groups){
  const box=document.createElement('div');box.className='nav';
  if(group){
   const id='Control'+group.replaceAll(' ','');
   const b=button('Workspace').cloneNode(true);
   b.classList.add('pp-nav-phase');b.dataset.ppNavGroup=id;
   b.firstElementChild.firstChild.nodeValue=group;
   box.id='ppBody'+id;b.setAttribute('aria-controls',box.id);
   rail.append(b,box);showGroup(id,false);
  }else rail.append(box);
  for(const row of items)register(row,group,box);
 }
 function register([name,label,purpose,details,boundary],group,box){
   const id='Control'+name,title=titleFor(name),b=box?document.createElement('button'):by('storyNav').querySelector('[data-control="'+id+'"]');
   entries.set(id,{title,label,purpose,details,boundary,group});if(!b)return;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   for(const [key,value] of Object.entries({class:'nav-icon',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(key,value);
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',icons[name]);svg.append(path);
   b.replaceChildren(svg,text('span',title));
   b.type='button';b.dataset.control=id;
   b.setAttribute('aria-label',title);b.setAttribute('aria-description',label);
   buttons.set(id,b);if(box)box.append(b);
 }
 for(const item of quality)register(item,workGroup('Control'+item[0]),null);
 if(version)register(version,'Library',null);
 for(const b of by('storyNav').querySelectorAll('[data-view]')){
  const id=b.dataset.view,title=id==='ScratchVoices'?'Casting':id==='StoryMap'?'Storyboard':id==='Lookbook'?'Style':id==='Story'?'Outline':id==='Screenplay'?'Script':id;
  const span=b.querySelector('span');span.textContent=title;
  b.setAttribute('aria-label',title);b.setAttribute('aria-description',labels[id]+(id==='ScratchVoices'?' — Make':id==='Voices'?' — Edit':''));
 }
 function status(){
  const s=by('ppWorkspaceStatus').textContent;
  return s.includes('recheck on return')?'Return to Workspace to verify the selected story.':s;
 }
 function mark(){
  for(const name of ['Studio','Workspace','Control']){
   const separate=by('ppSeparateWorkspace');const active=showing?name===(workQuality(route)?'Workspace':'Control'):separate&&!separate.hidden?name===(separate.dataset.route?.startsWith('Control')||['Bible','Pitch','Export'].includes(separate.dataset.route)?'Control':'Workspace'):name===(by('storyWorkspace').hidden?'Studio':document.querySelector('#ppControlBody [data-view][aria-current=true]')?'Control':'Workspace');
   const chosen=!showing&&selected?name===selected:active;
   button(name).classList.toggle('pp-selected',chosen);
   button(name).setAttribute('aria-pressed',String(chosen));
  }
  by('ppControlStatus').textContent=status();
 }
 function paint(focus){
  const {title,label,purpose,details,boundary}=entries.get(route);
  const context=()=>{const n=text('p',status());n.dataset.ppControlContext='';return n};
  if(route==='ControlGraph'&&typeof mountGraph==='function'){
   if(!screen.querySelector('[data-control-graph-host]')){
    if(graphDispose)graphDispose();
    const host=text('div','');host.dataset.controlGraphHost='';
    screen.replaceChildren(text('p',workLabel(route)),text('h1',title),text('p',label),context(),text('p',purpose),text('strong','Available — source-linked graph'),text('p',details),text('p',boundary),host);
    graphDispose=mountGraph(host);
   }else{const node=screen.querySelector('[data-pp-control-context]');if(node)node.textContent=status();}
  }else if(route==='ControlAgents'&&typeof mountReaders==='function'){
   if(graphDispose){graphDispose();graphDispose=null}
   if(!screen.querySelector('[data-control-reader-host]')){
    const host=text('div','');host.dataset.controlReaderHost='';
    screen.replaceChildren(text('p',workLabel(route)),text('h1',title),text('p',label),context(),text('p',purpose),text('strong','Available - Readers Panel'),host,text('p','Reader lenses are simulated perspectives, not actual people or representative audience predictions.'),text('p',boundary));
    mountReaders(host);
   }else{const node=screen.querySelector('[data-pp-control-context]');if(node)node.textContent=status();}
  }else if(route==='ControlAudit'){
   if(graphDispose){graphDispose();graphDispose=null;}
   const pin=api.active?.(),counts=api.overview?.();screen.replaceChildren(text('p','Oversight'),text('h1','Audit'),context(),text('p',pin?'Exact selected story context; no automated audit or agent jobs were run.':'Select a verified story to review readiness.'),text('p','Agent/run oversight: no verified run inventory available in this host.'));
   if(pin&&counts&&typeof counts==='object'){const list=text('div','');for(const [k,v] of Object.entries(counts))if(Number.isSafeInteger(v)&&v>=0)list.append(text('p',k.replace(/([a-z])([A-Z])/g,'$1 $2')+': '+v));screen.append(list);}
   screen.append(goto('Open Storyboard',()=>api.workspace?.('StoryMap')),goto('Open Library versions',()=>api.library?.(),'Studio'),text('p','Planned production coordination: '+details),text('p',boundary));
  }else{
   if(graphDispose){graphDispose();graphDispose=null}
   screen.replaceChildren(text('p',workLabel(route)),text('h1',title),text('p',label),context(),text('p',purpose),text('strong','Planned — not yet available.'),text('h2','What this view will show'),text('p',details),text('p',boundary));if(workQuality(route))screen.append(goto('Open Editor',()=>api.workspace?.('Editor')),goto('Open Storyboard',()=>api.workspace?.('StoryMap')));if(route==='ControlExport')screen.append(goto('Open Workspace Export',()=>api.workspace?.('Export')));
  }
  screen.dataset.route=route;
  screen.setAttribute('aria-label',workLabel(route).replace(' / ',' '));
  for(const [id,b] of buttons)b.setAttribute('aria-current',String(id===route));
  mark();if(focus)screen.focus();
 }
 function enter(id,record=true){
  if(id==='ControlExport'){leave('Control');api.workspace?.('Export');return;}
  if(id==='ControlVersions'){leave('Studio');api.library?.();return;}
  if(id==='ControlLiveRead')id='ControlAgents';
  if(workQuality(id)&&!api.active?.()){api.workspace?.(id);return;}
  if(!entries.has(id)||busy())return;
  if(!showing){
   previous=['Studio','Workspace'].map(k=>button(k).getAttribute('aria-expanded')==='true');
   showGroup('Studio',false);showGroup('Workspace',workQuality(id));
   work.classList.add('pp-in-control');screen.hidden=false;showing=true;
  }
  selected=null;showGroup('Control',!workQuality(id));showGroup('Workspace',workQuality(id));
  const group=entries.get(id).group;
  if(workQuality(id))showGroup(group,true);else if(group)showGroup('Control'+group.replaceAll(' ',''),true);
  if(record&&history.state?.ppControl!==id)try{history.pushState({ppControl:id},'')}catch{}
  route=id;paint(true);
 }
 function leave(target){
  if(showing){
   if(graphDispose){graphDispose();graphDispose=null}work.classList.remove('pp-in-control');screen.hidden=true;screen.replaceChildren();showing=false;
   showGroup('Control',target==='Control');
   ['Studio','Workspace'].forEach((k,i)=>showGroup(k,k===target||(!target&&previous[i])));
   for(const b of buttons.values())b.removeAttribute('aria-current');
   mark();
  }
 }
 document.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  const key=b.dataset.ppNavGroup;
  if(b.dataset.control){
   enter(b.dataset.control);
   const menu=document.querySelector('button[aria-controls="nav"]');
   if(menu?.getClientRects().length && menu.getAttribute('aria-expanded')==='true')menu.click();
   screen.focus();return;
  }
  if(b.dataset.view||b.dataset.page){if(showing)leave(b.dataset.page?'Studio':b.closest('#ppControlBody')?'Control':'Workspace');selected=null;queueMicrotask(mark)}
  if(!['Studio','Workspace','Control'].includes(key))return;
  if(!showing&&key!=='Control'&&button(key).getAttribute('aria-pressed')!=='true'){
   event.stopImmediatePropagation();selected=key;showGroup(key,true);mark();return;
  }
  if(key==='Control'&&!showing||key!=='Control'&&showing){
   event.stopImmediatePropagation();
   if(key==='Control')enter(workQuality(route)?'ControlAudit':route);
   else{
    selected=key;leave(key);
    try{history.pushState({ppControl:null},'')}catch{}
    button(key).focus();
   }
  }
 },true);
 window.addEventListener('popstate',e=>{
  if(entries.has(e.state?.ppControl)||['ControlLiveRead','ControlExport'].includes(e.state?.ppControl))enter(e.state.ppControl,false);
  else {selected=null;leave(null)}
 });
 const observer=new MutationObserver(()=>{selected=null;if(showing)paint(false);else mark()});
 observer.observe(by('ppWorkspaceStatus'),{subtree:true,childList:true,characterData:true});
 observer.observe(by('storyWorkspace'),{attributes:true,attributeFilter:['hidden']});
 mark();
 return {leave,enter};
}
