// Runs inside the existing authenticated native panel; selects an exact separate
// workspace locally. No unscoped legacy read/write calls are made by this controller.
export function installSeparateWorkspace(api,sections,mapFactory,books){
 const $=id=>document.getElementById(id);
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
 const screen=$('ppSeparateWorkspace'),main=screen.parentElement;
 let selected=null,showing=false,busy=false,route='StoryMap',epoch=0,mapScope={},status='';
 const valid=r=>sections.includes(r)||r==='StoryMap'||['ScratchVoices','Motion','Editor','Voices','Foley','Music','Posters','Pitch','Export','ControlApprovals','ControlAudit'].includes(r);
 const sourcePin=()=>selected?{projectId:selected.story.projectId,sourceRevision:selected.story.sourceRevision,ppfSha256:selected.story.ppfSha256}:null;
 const pin=()=>selected?{...sourcePin(),title:selected.story.title,studioRevision:selected.creative.revision}:null;
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
 const approved=(x)=>x?.status==='approved'&&x?.approved?.revision===x?.revision&&x?.approved?.contentSha256===x?.contentSha256;
 function sectionState(name){
  const displayed=name;if(name==='StoryMap')name='Structure';
  const s=selected?.creative.sections[name];
  if(approved(s)){
   const incomplete={StoryMap:'Approved structure notes; source map adoption not yet verified',Screenplay:'Working text approved; original screenplay adoption unqualified',Characters:'Text approved; character visual references not verified',Wardrobe:'Wardrobe plan approved; look references not verified',Lookbook:'Lookbook plan approved; pictures not verified',World:'World plan approved; reference images not verified',Storyboard:'Shot plan approved; no verified storyboard media'};
   if(incomplete[displayed])return {color:'red',label:incomplete[displayed]};
   return {color:null,label:'Approved and complete for the current revision'};
  }
  if(s?.status==='draft')return {color:'yellow',label:'New or revised material ready for review'};
  return {color:'red',label:s?.reason||'Required work unavailable or not started'};
 }
 function dots(){
  for(const b of document.querySelectorAll('#storyNav [data-view]')){
   b.querySelector('[data-separate-dot]')?.remove();
   if(b.dataset.separateOriginalLabel!==undefined){b.setAttribute('aria-label',b.dataset.separateOriginalLabel);delete b.dataset.separateOriginalLabel;}
   if(!selected)continue;
   const name=b.dataset.view,v=sectionState(name);
   b.dataset.separateOriginalLabel=b.getAttribute('aria-label')||b.textContent.trim();
   b.setAttribute('aria-label',b.dataset.separateOriginalLabel+' — '+v.label);
   if(v.color){const dot=el('span');dot.dataset.separateDot=v.color;dot.title=v.label;dot.setAttribute('aria-hidden','true');b.append(dot);}
  }
 }
 function mark(){
  if(!selected)return;
  if(showing){const active=route.startsWith('Control')?'control':'view';if(active==='view')api.sync(route,pin());document.querySelectorAll('[data-page],[data-view],[data-control]').forEach(b=>{if(b.dataset[active]===route)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});if(active==='control'){const group=document.querySelector('[data-pp-nav-group="Control"]');if(group){group.setAttribute('aria-expanded','true');$('ppControlBody').hidden=false;}}}
  $('ppWorkspaceStatus').textContent='Selected separate story: '+selected.story.title+' · PPF revision '+selected.story.sourceRevision+' · Workspace revision '+selected.creative.revision;
  dots();
 }
 function suspend(){showing=false;screen.hidden=true;main.classList.remove('pp-in-separate');if(selected)queueMicrotask(mark);}
 function clear(){epoch++;selected=null;busy=false;suspend();dots();}
 async function call(name,args){
  const h=api.host();if(!h?.callServerTool)throw Error('Private Studio connection unavailable.');
  const r=await h.callServerTool({name,arguments:args});if(r?.isError||!r?.structuredContent)throw Error(r?.content?.[0]?.text||'Separate story operation unavailable.');
  return r.structuredContent;
 }
 async function verify(d,p){
  if(!d?.readbackVerified||d.legacyProjectModified!==false||d.legacyFenceModified!==false||d.activeProjectSwitched!==false||d.nativePpfModified!==false||d.story?.projectId!==p.projectId||d.story?.sourceRevision!==p.sourceRevision||d.story?.ppfSha256!==p.ppfSha256||!d.story?.editableCreative||typeof d.sourceText!=='string'||await digest(d.sourceText)!==p.ppfSha256||!d.creative||d.story.workspaceRevision!==d.creative.revision||!sections.every(s=>d.creative.sections?.[s]))throw Error('Exact independent story readback not verified.');
  return d;
 }
 async function open(record){
  if(busy||api.legacyBusy())throw Error("Wait for the currently authorized Studio operation to finish.");const p={projectId:record.projectId,sourceRevision:record.sourceRevision,ppfSha256:record.ppfSha256},token=++epoch;
  if(!p.projectId||!Number.isSafeInteger(p.sourceRevision)||!hex(p.ppfSha256))throw Error('Exact new story identity required.');
  busy=true;try{const d=await verify(await call('studio_read_separate_story_intake',p),p);if(token!==epoch)return;selected=d;mapScope={};status='Exact separate story verified. Old Studio project unchanged.';show(api.pending()||'StoryMap');}finally{if(token===epoch)busy=false;}
 }
 function show(r){
  if(!selected||!valid(r))return false;
  showing=true;route=r;screen.dataset.route=r;api.leaveControl();main.classList.remove('pp-in-control');main.classList.add('pp-in-separate');screen.hidden=false;
  document.querySelector('.shell')?.classList.remove('home-shell');
  $('storyNav').hidden=false;$('homeNav').hidden=false;
  render();mark();return true;
 }
 async function refresh(){
  if(!selected||busy)return;const p=sourcePin(),token=++epoch;busy=true;
  try{const d=await verify(await call('studio_read_separate_story_intake',p),p);if(token!==epoch)return;selected=d;status='Verified current saved section and revision.';render();mark();}
  catch(e){status=e.message;screen.querySelector('[data-separate-status]').textContent=status;}
  finally{if(token===epoch)busy=false;}
 }
 async function mutation(section,operation,content,reason=null){
  if(busy||!selected)return;const p=sourcePin(),s=selected.creative.sections[section],token=++epoch;busy=true;
  const args={...p,section,operation,operationId:crypto.randomUUID(),expectedWorkspaceRevision:selected.creative.revision,expectedSectionRevision:s.revision,contentJson:operation==='stage'?JSON.stringify(content):null,contentSha256:operation==='stage'?null:s.contentSha256,reason,confirmed:true};
  try{const d=await verify(await call('studio_edit_separate_story_section',args),p);if(token!==epoch)return;selected=d;status=operation==='stage'?'Draft saved and verified. Ready for review.':operation==='approve'?'Current exact revision approved and verified.':'Marked as needing work. Original source unchanged.';render();mark();}
  catch(e){status=e.message;screen.querySelector('[data-separate-status]').textContent=status;screen.querySelectorAll('button').forEach(b=>{if(b.dataset.busyButton)b.disabled=false;});}
  finally{if(token===epoch)busy=false;}
 }
 const labelInput=(root,name,value,multi=true)=>{const l=el('label',name),x=el(multi?'textarea':'input');x.value=value??'';if(multi)x.rows=4;l.append(x);root.append(l);return x;};
 const evidenceInput=(root,ids)=>labelInput(root,'Original passage IDs (optional, one per line)',(ids??[]).join('\n'),true);
 const readIds=x=>x.value.split(/[\s,]+/).filter(Boolean);
 const sourceLines=()=>[...(selected.workspace.pages??[]),...(selected.workspace.unpagedPassages??[])];
 function sourceDisplay(root){
  const details=el('details'),summary=el('summary','Read exact original screenplay (unchanged)'),pre=el('pre',sourceLines().map(p=>p.text).join('\n\n'));pre.className='readable';details.append(summary,pre);root.append(details);
 }
 function reviewSnapshot(root,s){
  if(s.approved&&s.approved.contentSha256!==s.contentSha256){const d=el('details'),p=el('pre',JSON.stringify(s.approved.content,null,2));p.className='readable';d.append(el('summary','Compare previously approved revision '+s.approved.revision),p);root.append(d);}
 }
 function formSection(root,name,s){
  const form=el('div'),editors=[],state=s.content,contentIds=evidenceInput(form,state?.evidenceIds),fields=el('div');form.append(fields);
  let dirty=false;
  const change=()=>{dirty=true;const approve=form.querySelector('[data-separate-approve]');if(approve)approve.disabled=true;const c=form.querySelector('[data-separate-confirm]');if(c)c.checked=false;};
  form.addEventListener('input',change);form.addEventListener('change',change);
  // Checkbox for approval does not mark the text dirty.
  let build;
  if(name==='Treatment'){
   const rows=[];
   function add(x={locator:'',change:''}){
    const card=el('article');card.className='card';const locator=labelInput(card,'Draft page or scene',x.locator,false),proposal=labelInput(card,'What needs to change',x.change);
    const item={card,locator,proposal};rows.push(item);card.append(button('Remove entry',()=>{rows.splice(rows.indexOf(item),1);card.remove();change();}));fields.append(card);
   }
   const table=el('table');if(state?.rows?.length){const head=el('tr');head.append(el('th','Draft page / scene'),el('th','What needs to change'));table.append(head);for(const r of state.rows){const tr=el('tr');tr.append(el('td',r.locator),el('td',r.change));table.append(tr);}const wrap=el('div');wrap.className='table-scroll';wrap.append(table);root.append(wrap);}
   (state?.rows??[{locator:'',change:''}]).forEach(add);
   form.append(button('Add treatment entry',()=>{add();change()}));
   build=()=>({rows:rows.map(x=>({locator:x.locator.value,change:x.proposal.value})),evidenceIds:readIds(contentIds)});
  }else if(name==='Characters'){
   const records=[];
   const keys=['name','age','description','backstory','relationships','motivation','voice'];
   const labels={name:'Character name',age:'Age',description:'Description',backstory:'Backstory',relationships:'Relationships',motivation:'Motivation',voice:'Dialogue and voice'};
   function add(x={id:crypto.randomUUID()}){
    const card=el('article');card.className='card';
    card.append(el('h3',x.name||'New character'),el('p','Visual reference: not verified. No artwork is attached by this edit.'));
    const item={id:x.id,card,inputs:Object.fromEntries(keys.map(k=>[k,labelInput(card,labels[k],x[k],!['name','age'].includes(k))]))};
    records.push(item);card.append(button('Remove character from draft',()=>{records.splice(records.indexOf(item),1);card.remove();change()}));fields.append(card);
   }
   if(state?.profiles?.length)state.profiles.forEach(add);else{const cues=[...new Set(sourceLines().filter(p=>p.type==='character').map(p=>p.text.trim()).filter(Boolean))];if(cues.length)fields.append(el('p','Original speaker cues for reference: '+cues.slice(0,60).join(', ')));fields.append(el('p','Add verified physical characters and identify aliases or voice-only roles separately.'))}
   form.append(button('Add character',()=>{add();change()}));
   build=()=>({profiles:records.map(x=>({id:x.id,...Object.fromEntries(keys.map(k=>[k,x.inputs[k].value]))})),evidenceIds:readIds(contentIds)});
  }else if(name==='Wardrobe'){
   const characters=selected.creative.sections.Characters.content?.profiles??[],looks=[];
   if(!characters.length)fields.append(el('p','Add the character profiles first; wardrobe uses the same stable character identities.'));
   for(const c of characters){
    const prior=state?.looks?.find(x=>x.characterId===c.id),card=el('article');card.className='card';card.append(el('h3',c.name));
    const description=labelInput(card,'Wardrobe and appearance',prior?.description),variants=labelInput(card,'Scene and time variants',prior?.variants),props=labelInput(card,'Props and continuity',prior?.props);
    const include=el('input'),l=el('label','Include this character in wardrobe plan');include.type='checkbox';include.checked=!!prior;l.append(include);card.append(l);looks.push({c,include,description,variants,props});fields.append(card);
   }
   build=()=>({looks:looks.filter(x=>x.include.checked||x.description.value.trim()).map(x=>({characterId:x.c.id,description:x.description.value,variants:x.variants.value,props:x.props.value})),evidenceIds:readIds(contentIds)});
  }else{
   if(name==='Screenplay')sourceDisplay(root);
   const x=labelInput(fields,name==='Screenplay'?'Separate working screenplay proposal — original remains immutable':name+' development notes',state?.text??(name==='Screenplay'?sourceLines().map(p=>p.text).join('\n\n'):''));x.rows=name==='Screenplay'?20:10;
   build=()=>({text:x.value,evidenceIds:readIds(contentIds)});
  }
  const save=button('Save draft for review',()=>mutation(name,'stage',build()));save.dataset.busyButton='true';form.append(save);
  if(s.content){
   const footer=el('div'),check=el('input'),l=el('label','I approve the current exact saved section, not unsaved edits.');check.type='checkbox';check.dataset.separateConfirm='true';l.append(check);
   const approveBtn=button('Approve exact saved revision',()=>{if(check.checked&&!dirty)void mutation(name,'approve',null)});approveBtn.dataset.separateApprove='true';approveBtn.disabled=true;check.addEventListener('input',e=>e.stopPropagation());check.addEventListener('change',e=>{e.stopPropagation();approveBtn.disabled=!check.checked||dirty||!['draft','needs-work'].includes(s.status);});
   const reason=labelInput(footer,'Reason further work is needed','',false);reason.addEventListener('input',e=>e.stopPropagation());reason.addEventListener('change',e=>e.stopPropagation());
   footer.append(l,approveBtn,button('Mark saved section as needs work',()=>{if(reason.value.trim())void mutation(name,'needs-work',null,reason.value.trim());}));
   form.append(footer);
  }
  root.append(form);
 }
 let map=null;
 const snapshot=()=>selected?{pin:pin(),...selected.workspace}:null;
 function mapSelect(kind,n){
  if(kind==='o')mapScope={};
  else if(kind==='a')mapScope={act:n};
  else if(kind==='s')mapScope={act:Math.ceil(n/3),sequence:n};
  else if(kind==='b')mapScope={act:Math.ceil(n/6),sequence:Math.ceil(n/2),block:n};
  else if(kind==='m')mapScope={...mapScope,miniBlock:n};
  else if(kind==='p'){status='Planning position '+n+' has no verified production media.';screen.querySelector('[data-separate-status]').textContent=status;return;}
  render();mark();
 }
 const lessonCache=new Map();
 async function lesson(id){
  if(lessonCache.has(id))return lessonCache.get(id);
  const index=await call('studio_list_lessons',{});
  for(const t of index.topics??[]){
   const tid=t.id??t.topic?.id;
   if(!tid)continue;
   const found=(t.lessons??[]).some(x=>x.id===id);
   if(found){const d=await call('studio_get_lesson',{topic:tid,lessonId:id});if(d.lesson?.id===id){lessonCache.set(id,d.lesson);return d.lesson;}}
  }
  throw Error('Related lesson unavailable');
 }
 function render(){
  if(!selected||!showing)return;
  const head=el('div'),headline=el('h1',selected.story.title+' · '+(route==='ControlApprovals'?'Approvals':route==='ControlAudit'?'Audit':route==='ScratchVoices'?'Voices':route));
  const banner=el('p','Independent new-story workspace · Original screenplay unchanged · Workspace revision '+selected.creative.revision);
  const state=el('p',status);state.dataset.separateStatus='';state.setAttribute('role','status');
  head.append(headline,banner,state,button('Refresh saved workspace',refresh),button('Return to Library',()=>api.library()),button('Leave separate story',()=>{clear();api.library()}));
  const root=el('section');screen.replaceChildren(head,root);
  if(route==='StoryMap'){
   map=mapFactory(books,{current:snapshot,select:mapSelect,render,lesson});root.innerHTML=map.render(snapshot(),mapScope);map.mount(root,snapshot(),mapScope);
  }else if(route==='ControlApprovals'||route==='ControlAudit'){
   root.append(el('h2','Current creative section evidence'));
   for(const name of sections){const s=selected.creative.sections[name],v=sectionState(name),b=button(name+' · '+v.label+(s.revision?' · revision '+s.revision:''),()=>show(name));root.append(b);}
   root.append(el('p','Media, locks, rendering and delivery are not qualified by these creative approvals.'));
  }else if(sections.includes(route)){
   const s=selected.creative.sections[route];root.append(el('h2',sectionState(route).label),el('p','Section revision '+s.revision+' · '+s.reason));reviewSnapshot(root,s);formSection(root,route,s);
  }else root.append(el('h2','Production step unavailable for this separate story'),el('p','The new-story creative workspace does not yet qualify media, generation, provider jobs, audio/video timeline or export. The old project is never used as a substitute.'));
 }
 // Existing Control and native global navigation must not route a separate
 // selection into the legacy workspace. Only the read-only shared Graph is
 // safe to show via the existing Control renderer; no production data queried.
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-control],[data-pp-nav-group="Control"]');
  if(!selected||!b)return;
  if(b.dataset.ppNavGroup==='Control'){e.preventDefault();e.stopImmediatePropagation();show('ControlAudit');return;}
  const control=b.dataset.control;
  if(control==='ControlGraph'){suspend();return;}
  e.preventDefault();e.stopImmediatePropagation();
  if(control==='ControlApprovals'||control==='ControlAudit')show(control);
  else {show('ControlAudit');status='This Control destination is not qualified for the separate story.';screen.querySelector('[data-separate-status]').textContent=status;}
 },true);
 return {open,show,suspend,clear,mark,active:()=>!!selected,pin,refresh,busy:()=>busy};
}
export const separateWorkspaceStyles='.work.pp-in-separate > :is(header,#page,#storyWorkspace,#ppControlScreen){display:none!important}#ppSeparateWorkspace{min-width:0;overflow-wrap:anywhere}#ppSeparateWorkspace textarea,#ppSeparateWorkspace input:not([type=checkbox]){display:block;width:100%;max-width:100%;background:var(--surface);color:var(--text);border:1px solid var(--line);padding:8px;border-radius:6px;font:inherit}#ppSeparateWorkspace label{display:block;margin:10px 0}#ppSeparateWorkspace button{margin:4px}#ppSeparateWorkspace pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:32rem;overflow:auto}#nav [data-view]{display:flex;align-items:center;gap:8px}#nav [data-separate-dot]{flex:none;width:9px;height:9px;border-radius:50%;margin-left:auto;display:inline-block}#nav [data-separate-dot=yellow]{background:#e2b83b}#nav [data-separate-dot=red]{background:#d45656}#ppSeparateWorkspace table{width:100%}';
