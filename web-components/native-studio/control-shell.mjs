// #301. Navigation metadata only. No capability, story or approval data.
export const controlGroups=[
 ['', [['Audit','PickleCheck','Review the health of the whole story and identify findings that need attention.']]],
 ['Production',[
  ['Agents','PickleCrew','Review authorized jobs and their progress.'],
  ['Approvals','PickleGate','Find pending decisions and the evidence behind approvals.'],
  ['Budget','PickleSpend','Compare documented usage and costs with creator limits.']]],
 ['Continuity',[
  ['Locks','PickleLock','Review reference locks across characters, wardrobe, locations and media.'],
  ['Alerts','PickleProof','Find continuity changes in identity, costume, props, setting and action.'],
  ['Versions','PickleTrack','Trace revisions and authorized version freezes.']]],
 ['Quality Control',[
  ['Shots','PickleGrid','Review shot coverage by Act, Block, Mini-block and shot.'],
  ['Camera','PickleLens','Compare framing, lens, movement and lighting with the creative intent.'],
  ['Grade','PickleGrade','Identify color differences and picture artifacts for the edit.'],
  ['AudioMix','PickleMix','Review dialogue, Foley, ambience, original music and mix specifications.'],
  ['Graph','PickleGraph','Explore shared craft resources and their source-backed relationships; retrieval does not establish application.']]],
 ['Delivery',[
  ['Rights','PickleClear','Check documented use permissions and unresolved restrictions.'],
  ['Provenance','PickleTrace','Review origins, licences and available watermark evidence.'],
  ['Captions','PickleCaption','Check caption availability, timing and accessibility.'],
  ['Credits','PickleCredit','Review creator and third-party attribution.'],
  ['Export','PickleReady','Review delivery blockers before using Export in Workspace.']]]
];
// #305: source-local, decorative 24x24 line glyphs, using the same nav-icon
// geometry and currentColor conventions as Studio and Workspace.
export const controlIconPaths=Object.freeze({
 Audit:'M9 3h6v3H9z M8 5H5v16h14V5h-3 M8 12l2 2 5-5 M8 18h8',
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
 Graph:'M6 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M18 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M12 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M8 6h8 M7 8l4 8 M17 8l-4 8',
 Rights:'M12 3l8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6z M8 12l3 3 5-6',
 Provenance:'M10 7l2-2a4 4 0 0 1 6 6l-2 2 M14 17l-2 2a4 4 0 0 1-6-6l2-2 M9 15l6-6',
 Captions:'M3 5h18v14H3z M5 11h5 M14 11h5 M5 15h8 M16 15h3',
 Credits:'M3 5h18v14H3z M7 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0z M5 16a4 4 0 0 1 8 0 M15 9h3 M15 13h3',
 Export:'M4 5h16v14H4z M8 5V3h8v2 M8 12l3 3 5-6 M8 18h8'
});
export function installControl(groups,labels,busy,mountGraph,icons){
 const by=id=>document.getElementById(id);
 const button=id=>document.querySelector('[data-pp-nav-group="'+id+'"]');
 const rail=by('ppControlBody'),screen=by('ppControlScreen'),work=screen.parentNode;
 const entries=new Map(),buttons=new Map();
 const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n};
 let route='ControlAudit',showing=false,previous=null,selected=null,graphDispose=null;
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
  for(const [title,label,purpose] of items){
   const id='Control'+title,b=document.createElement('button');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   for(const [key,value] of Object.entries({class:'nav-icon',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(key,value);
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',icons[title]);svg.append(path);
   b.append(svg,text('span',title));
   b.type='button';b.dataset.control=id;
   b.setAttribute('aria-label',title);b.setAttribute('aria-description',label);
   entries.set(id,{title,label,purpose,group});buttons.set(id,b);box.append(b);
  }
 }
 for(const b of by('storyNav').querySelectorAll('[data-view]')){
  const id=b.dataset.view,title=id==='ScratchVoices'?'Voices':id;
  const span=b.querySelector('span');span.textContent=title;
  b.setAttribute('aria-label',title);b.setAttribute('aria-description',labels[id]+(id==='ScratchVoices'?' — Make':id==='Voices'?' — Edit':''));
 }
 function status(){
  const s=by('ppWorkspaceStatus').textContent;
  return s.includes('recheck on return')?'Return to Workspace to verify the selected story.':s;
 }
 function mark(){
  for(const name of ['Studio','Workspace','Control']){
   const active=showing?name==='Control':name===(by('storyWorkspace').hidden?'Studio':'Workspace');
   const chosen=!showing&&selected?name===selected:active;
   button(name).classList.toggle('pp-selected',chosen);
   button(name).setAttribute('aria-pressed',String(chosen));
  }
  by('ppControlStatus').textContent=status();
 }
 function paint(focus){
  const {title,label,purpose}=entries.get(route);
  if(route==='ControlGraph'&&typeof mountGraph==='function'){
   if(!screen.querySelector('[data-control-graph-host]')){
    if(graphDispose)graphDispose();
    const host=text('div','');host.dataset.controlGraphHost='';
    screen.replaceChildren(text('p','Control'),text('h1',title),text('p',label),host);
    graphDispose=mountGraph(host);
   }
  }else{
   if(graphDispose){graphDispose();graphDispose=null}
   screen.replaceChildren(text('p','Control'),text('h1',title),text('p',label),text('p',status()),text('p',purpose),text('strong','Planned \u2014 not yet available.'));
  }
  screen.dataset.route=route;
  for(const [id,b] of buttons)b.setAttribute('aria-current',String(id===route));
  mark();if(focus)screen.focus();
 }
 function enter(id,record=true){
  if(!entries.has(id)||busy())return;
  if(!showing){
   previous=['Studio','Workspace'].map(k=>button(k).getAttribute('aria-expanded')==='true');
   showGroup('Studio',false);showGroup('Workspace',false);
   work.classList.add('pp-in-control');screen.hidden=false;showing=true;
  }
  selected=null;showGroup('Control',true);
  const group=entries.get(id).group;
  if(group)showGroup('Control'+group.replaceAll(' ',''),true);
  if(record&&history.state?.ppControl!==id)try{history.pushState({ppControl:id},'')}catch{}
  route=id;paint(true);
 }
 function leave(target){
  if(showing){
   if(graphDispose){graphDispose();graphDispose=null}work.classList.remove('pp-in-control');screen.hidden=true;screen.replaceChildren();showing=false;
   showGroup('Control',false);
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
  if(b.dataset.view||b.dataset.page){selected=null;queueMicrotask(mark)}
  if(!['Studio','Workspace','Control'].includes(key))return;
  if(!showing&&key!=='Control'&&button(key).getAttribute('aria-pressed')!=='true'){
   event.stopImmediatePropagation();selected=key;showGroup(key,true);mark();return;
  }
  if(key==='Control'&&!showing||key!=='Control'&&showing){
   event.stopImmediatePropagation();
   if(key==='Control')enter(route);
   else{
    selected=key;leave(key);
    try{history.pushState({ppControl:null},'')}catch{}
    button(key).focus();
   }
  }
 },true);
 window.addEventListener('popstate',e=>{
  if(entries.has(e.state?.ppControl))enter(e.state.ppControl,false);
  else {selected=null;leave(null)}
 });
 const observer=new MutationObserver(()=>{selected=null;if(showing)paint(false);else mark()});
 observer.observe(by('ppWorkspaceStatus'),{subtree:true,childList:true,characterData:true});
 observer.observe(by('storyWorkspace'),{attributes:true,attributeFilter:['hidden']});
 mark();
}
