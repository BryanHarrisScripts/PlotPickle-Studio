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
export function installControl(groups,labels,busy,mountGraph){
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
   const id='Control'+title,b=text('button',title);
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
