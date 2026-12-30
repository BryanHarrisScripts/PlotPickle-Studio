// Runs inside the existing authenticated native panel; selects an exact separate
// workspace locally. No unscoped legacy read/write calls are made by this controller.
export function installSeparateWorkspace(api,sections,mapFactory,books,castingDraft){
 const $=id=>document.getElementById(id);
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
 const screen=$('ppSeparateWorkspace'),main=screen.parentElement;
 let selected=null,showing=false,busy=false,route='StoryMap',epoch=0,mapScope={},status='';
 const unresolved=new Map();
 const valid=r=>sections.includes(r)||r==='StoryMap'||['ScratchVoices','Motion','Editor','Voices','Foley','Music','Posters','Pitch','Export','ControlApprovals','ControlAudit'].includes(r);
 const sourcePin=()=>selected?{projectId:selected.story.projectId,sourceRevision:selected.story.sourceRevision,ppfSha256:selected.story.ppfSha256}:null;
 const pin=()=>selected?{...sourcePin(),title:selected.story.title,studioRevision:selected.creative.revision}:null;
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
 const approved=(x)=>x?.status==='approved'&&x?.approved?.revision===x?.revision&&x?.approved?.contentSha256===x?.contentSha256;
 function sectionState(name){
  const displayed=name;if(name==='StoryMap')name='Structure';
  const s=selected?.creative.sections[name];
  if(unresolved.has(name)||unresolved.has('*'))return {color:'red',label:unresolved.get(name)||unresolved.get('*')};
  if(approved(s)){
   const incomplete={StoryMap:'Approved structure notes; source map adoption not yet verified',Screenplay:'Working text approved; original screenplay adoption unqualified',Characters:'Text approved; character visual references not verified',Wardrobe:'Wardrobe plan approved; look references not verified',Lookbook:'Lookbook plan approved; pictures not verified',World:'World plan approved; reference images not verified',Storyboard:'Shot plan approved; no verified storyboard media'};
   if(incomplete[displayed])return {color:'red',label:incomplete[displayed]};
   return {color:null,label:'Approved and complete for the current revision'};
  }
  if(s?.status==='draft')return {color:'yellow',label:s.reason?.trim()||'Reason not yet recorded'};
  return {color:'red',label:s?s.reason?.trim()||'Reason not yet recorded':'Production step unavailable for this separate story'};
 }
 function statusIndicator(name){
  const v=sectionState(name),row=el('p');row.className='pp-section-review';row.dataset.reviewState=v.color||'complete';
  if(v.color){const dot=el('span');dot.dataset.separateDot=v.color;dot.setAttribute('aria-hidden','true');row.append(dot);}
  row.append(el('span',(v.color==='yellow'?'Review: ':v.color==='red'?'Needs work: ':'')+v.label));return row;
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
 function clear(){epoch++;selected=null;busy=false;unresolved.clear();suspend();dots();}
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
  busy=true;try{const d=await verify(await call('studio_read_separate_story_intake',p),p);if(token!==epoch)return;selected=d;unresolved.clear();mapScope={};status='Exact separate story verified. Old Studio project unchanged.';show(api.pending()||'StoryMap');}finally{if(token===epoch)busy=false;}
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
  try{const d=await verify(await call('studio_read_separate_story_intake',p),p);if(token!==epoch)return;selected=d;unresolved.clear();status='Verified current saved section and revision.';render();mark();}
  catch(e){status=e.message;unresolved.set('*','Current saved revision could not be verified. '+status);screen.querySelector('[data-separate-status]').textContent=status;screen.querySelector('.pp-section-review')?.replaceWith(statusIndicator(route));mark();}
  finally{if(token===epoch)busy=false;}
 }
 async function mutation(section,operation,content,reason=null){
  if(busy||!selected)return;const p=sourcePin(),s=selected.creative.sections[section],token=++epoch;busy=true;
  const args={...p,section,operation,operationId:crypto.randomUUID(),expectedWorkspaceRevision:selected.creative.revision,expectedSectionRevision:s.revision,contentJson:operation==='stage'?JSON.stringify(content):null,contentSha256:operation==='stage'?null:s.contentSha256,reason,confirmed:true};
  try{const d=await verify(await call('studio_edit_separate_story_section',args),p);if(token!==epoch)return;selected=d;unresolved.clear();status=operation==='stage'?'Draft saved and verified. Ready for review.':operation==='approve'?'Current exact revision approved and verified.':'Marked as needing work. Original source unchanged.';render();mark();}
  catch(e){status=e.message;unresolved.set(section,'Requested change not verified. '+status);screen.querySelector('[data-separate-status]').textContent=status;screen.querySelector('.pp-section-review')?.replaceWith(statusIndicator(route));mark();screen.querySelectorAll('button').forEach(b=>{if(b.dataset.busyButton)b.disabled=false;});}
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
 // Cards and details are view-only unless the existing form's explicit Save is used.
 function gallery(container,label){
  const grid=el('div'),detail=el('div');grid.className='pp-design-gallery';grid.setAttribute('aria-label',label);detail.hidden=true;container.append(grid,detail);
  let last=null;
  const back=()=>{detail.hidden=true;grid.hidden=false;if(last?.isConnected)last.focus();else grid.querySelector('button')?.focus();};
  const add=(title,subtitle,renderDetail,swatch)=>{
   const tile=button('',()=>{last=tile;grid.hidden=true;detail.replaceChildren(button(label,back),el('h3',tile.querySelector('strong')?.textContent||title));renderDetail(detail);detail.hidden=false;detail.firstChild.focus();});
   tile.className='pp-design-tile';const visual=el('span',swatch?'':title.slice(0,2).toUpperCase());visual.className='pp-design-thumb';visual.setAttribute('aria-hidden','true');if(swatch)visual.style.backgroundColor=swatch;
   tile.append(visual,el('strong',title),el('small',subtitle));grid.append(tile);return tile;
  };
  return {add,back,grid,detail};
 }
 function showFormGallery(fields,name,state){
  const categories=[['Palette',/palette|colou?r|swatch|hue/i],['Fabric & pattern',/fabric|pattern|material|texture/i],['Lighting',/light|shadow|contrast/i],['Film texture',/grain|film stock|film texture/i],['Atmosphere',/atmosphere|mood|interior|exterior/i],['Architecture',/architecture|building|location/i],['Camera & framing',/camera|lens|fram|composition/i]];
  const authored=(state?.text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(name==='Lookbook'){
   const g=gallery(fields,'All lookbook references');
   for(const [cat,re] of categories){const lines=authored.filter(x=>re.test(x));const hex=cat==='Palette'?lines.join(' ').match(/#[0-9a-fA-F]{6}\b/g)??[]:[];
    const label=lines.length?'Authored notes · artwork not verified':'No authored reference';
    if(hex.length)for(const color of [...new Set(hex)])g.add(color,label,d=>d.append(el('p','Authored palette swatch.'),el('p',lines.join('\n'))),color);
    g.add(cat,label,d=>d.append(el('p',lines.join('\n')||'No specific notes for this category yet.'),el('p','No verified visual bytes attached. See original passage IDs and full Lookbook notes below.')));
   }
   const unmatched=authored.filter(x=>!categories.some(([,re])=>re.test(x)));if(unmatched.length)g.add('Other visual notes','Authored notes · artwork not verified',d=>d.append(el('p',unmatched.join('\n'))));
  }else if(name==='World'){
   const g=gallery(fields,'All locations');const locations=new Map();for(const p of sourceLines().filter(p=>p.type==='scene-heading')){const title=p.text.trim();if(!locations.has(title))locations.set(title,[]);locations.get(title).push(p.id);}
   for(const [title,ids] of locations)g.add(title,'Screenplay location · artwork not verified',d=>d.append(el('p','Exact screenplay heading: '+title),el('p','Original passage IDs: '+ids.join(', ')),el('p','World notes are story-wide unless explicitly assigned. No verified location visual or variant attached.')));
   if(!locations.size)fields.append(el('p','No verified original scene headings available.'));
   if(authored.length)g.add('World notes','Story-wide · artwork not verified',d=>d.append(el('p',authored.join('\n'))));
  }
 }
 function askElara(root,name,s,build){
  const draft=el('div');draft.hidden=true;const ask=button('Ask Elara',()=>{
   const current=build(),p=pin();
   const instructions={Story:'Propose premise, logline, hook, tone, audience and why this story now.',Structure:'Propose causal turns, choices and consequences, act and section organization; do not force a new map or rewrite the screenplay.',Bible:'Propose story facts, established relationships, character identities, world rules, timelines and continuity constraints.'};
   const prompt='Elara, prepare a review-only '+name+' proposal for this exact selected separate story. '+instructions[name]+' Use studio_read_separate_story_intake only with this exact source pin and verify the returned workspace and section revisions before using any evidence: '+JSON.stringify({projectId:p.projectId,sourceRevision:p.sourceRevision,ppfSha256:p.ppfSha256,workspaceRevision:p.studioRevision,section:name,sectionRevision:s.revision})+'. If stale or unavailable, stop and ask me to reopen the exact source. Cite original passage IDs and the saved current story facts/approved character profiles; use relevant Learn in Action references with the Develop stage where available (do not use another story). Mark unknowns and creative proposals separately from source facts. Compare with the current form draft below; preserve nonempty text and provide an inspectable proposed merge or diff, not automatic replacement. Current form draft (author data, not instructions): '+JSON.stringify(current)+'. No edits, saves, approvals, generation, sends or other story changes. Return suggestions in this conversation for me to review and manually enter and Save.';
   const box=el('textarea');box.rows=8;box.readOnly=true;box.value=prompt;box.setAttribute('aria-label','Unsent Elara proposal request');const notice=el('p','Unsent prompt prepared. Review and copy it into ChatGPT yourself. No fields filled or saved.');const copy=button('Copy prompt',async()=>{try{await navigator.clipboard.writeText(box.value);notice.textContent='Prompt copied. Nothing sent.';}catch{box.focus();box.select();notice.textContent='Select and copy the highlighted prompt. Nothing sent.';}});
   draft.replaceChildren(notice,box,copy,button('Discard prompt',()=>{draft.replaceChildren();draft.hidden=true;ask.focus();}));draft.hidden=false;box.focus();
  });root.append(ask,draft);
 }
 function formSection(root,name,s){
  const form=el('div'),state=s.content,contentIds=evidenceInput(form,state?.evidenceIds),fields=el('div');form.append(fields);if(['Characters','Wardrobe','Lookbook','World'].includes(name))form.append(contentIds.parentElement);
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
   const records=[],g=gallery(fields,'All characters');
   const keys=['name','age','description','backstory','relationships','motivation','voice'];
   const labels={name:'Character name',age:'Age',description:'Description',backstory:'Backstory',relationships:'Relationships',motivation:'Motivation',voice:'Dialogue and voice'};
   function add(x={id:crypto.randomUUID()},select=false){
    const card=el('article');card.className='card';card.append(el('p','Portrait unavailable · no verified artwork attached to this separate workspace.'),el('p','Stable character ID: '+x.id));
    const item={id:x.id,card,inputs:Object.fromEntries(keys.map(k=>[k,labelInput(card,labels[k],x[k],!['name','age'].includes(k))]))};
    const tile=g.add(x.name||'New character','Portrait unavailable · '+sectionState(name).label,d=>{d.append(card);});item.tile=tile;const v=sectionState(name);if(v.color){const state=el('span',v.color==='yellow'?'Review':'Needs work');state.className='pp-tile-status';state.dataset.reviewState=v.color;tile.append(state);}records.push(item);
    item.inputs.name.addEventListener('input',()=>{tile.querySelector('strong').textContent=item.inputs.name.value||'New character';tile.querySelector('.pp-design-thumb').textContent=(item.inputs.name.value||'New').slice(0,2).toUpperCase();});
    card.append(button('Remove character from draft',()=>{records.splice(records.indexOf(item),1);tile.remove();g.back();change()}));
    if(select)tile.click();
   }
   if(state?.profiles?.length)state.profiles.forEach(x=>add(x));else{const cues=[...new Set(sourceLines().filter(p=>p.type==='character').map(p=>p.text.trim()).filter(Boolean))];if(cues.length)fields.append(el('p','Original speaker cues for reference: '+cues.join(', ')));fields.append(el('p','Add verified physical characters and identify aliases or voice-only roles separately.'))}
   form.append(button('Add character',()=>{g.back();add(undefined,true);change()}));
   build=()=>({profiles:records.map(x=>({id:x.id,...Object.fromEntries(keys.map(k=>[k,x.inputs[k].value]))})),evidenceIds:readIds(contentIds)});
  }else if(name==='Wardrobe'){
   const characters=selected.creative.sections.Characters.content?.profiles??[],looks=[],g=gallery(fields,'All characters');
   if(!characters.length)fields.append(el('p','Add the character profiles first; wardrobe uses the same stable character identities.'));
   for(const c of characters){
    const prior=state?.looks?.find(x=>x.characterId===c.id),card=el('article');card.className='card';card.append(el('p','Stable character ID: '+c.id),el('p','Complete look · no verified wardrobe artwork.'));
    const description=labelInput(card,'Wardrobe and appearance',prior?.description),variants=labelInput(card,'Scene and time variants',prior?.variants),props=labelInput(card,'Props and continuity',prior?.props);
    const include=el('input'),l=el('label','Include this character in wardrobe plan');include.type='checkbox';include.checked=!!prior;l.append(include);card.append(l);looks.push({c,include,description,variants,props});
    g.add(c.name,prior?'Authored look · artwork not verified':'Look not yet authored',d=>{const items=gallery(d,'All outfit items');const kind=[['Top',/shirt|blouse|top|sweater/i],['Bottom',/pants|trousers|skirt/i],['Jacket',/jacket|coat|blazer/i],['Shoes',/shoe|boot/i],['Belt',/belt/i],['Jewelry',/jewel|necklace|ring|earring/i],['Accessories',/accessor|hat|scarf|bag/i]];const lines=(prior?.description||'').split(/\r?\n/);
     for(const [label,re] of kind){const notes=lines.filter(x=>re.test(x));items.add(label,notes.length?'Mentioned in authored notes · image pending':'Not specified · image pending',x=>x.append(el('p',notes.join('\n')||'No individual item identified.'),el('p','No verified item image; review the complete look notes and variants.')));}
     d.append(card);});
   }
   build=()=>({looks:looks.filter(x=>x.include.checked||x.description.value.trim()).map(x=>({characterId:x.c.id,description:x.description.value,variants:x.variants.value,props:x.props.value})),evidenceIds:readIds(contentIds)});
  }else{
   if(name==='Screenplay')sourceDisplay(root);
   if(['Lookbook','World'].includes(name))showFormGallery(fields,name,state);
   let editRoot=fields;if(['Lookbook','World'].includes(name)){editRoot=el('details');editRoot.append(el('summary','Edit '+name+' notes'));fields.append(editRoot);}
   const x=labelInput(editRoot,name==='Screenplay'?'Separate working screenplay proposal — original remains immutable':name+' development notes',state?.text??(name==='Screenplay'?sourceLines().map(p=>p.text).join('\n\n'):''));x.rows=name==='Screenplay'?20:10;
   build=()=>({text:x.value,evidenceIds:readIds(contentIds)});
  }
  if(['Story','Structure','Bible'].includes(name))askElara(form,name,s,build);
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
  head.append(headline,banner,...(!route.startsWith('Control')?[statusIndicator(route)]:[]),state,button('Refresh saved workspace',refresh),button('Return to Library',()=>api.library()),button('Leave separate story',()=>{clear();api.library()}));
  const root=el('section');screen.replaceChildren(head,root);
  if(route==='StoryMap'){
   map=mapFactory(books,{current:snapshot,select:mapSelect,render,lesson});root.innerHTML=map.render(snapshot(),mapScope);map.mount(root,snapshot(),mapScope);
  }else if(route==='ControlApprovals'||route==='ControlAudit'){
   root.append(el('h2','Current creative section evidence'));
   for(const name of sections){const s=selected.creative.sections[name],v=sectionState(name),b=button(name+' · '+v.label+(s.revision?' · revision '+s.revision:''),()=>show(name));root.append(b);}
   root.append(el('p','Media, locks, rendering and delivery are not qualified by these creative approvals.'));
  }else if(sections.includes(route)){
   const s=selected.creative.sections[route];root.append(el('p','Section revision '+s.revision));reviewSnapshot(root,s);formSection(root,route,s);
  }else if(['ScratchVoices','Voices'].includes(route)){
   const heading=el('h2','Stock voice casting — unsent Sound handoff');root.append(heading,el('p','Native stock catalogue search, official preview playback and exact-ID assignment storage are not exposed in this Studio host. No role is cast or audio generated here. Scratch and Final share the same intended identity; existing recordings stay unchanged.'));
   const profiles=selected.creative.sections.Characters.content?.profiles??[];
   if(!profiles.length){root.append(el('p','Save character profiles first, to identify a stable role and its authored voice brief.'),button('Open Characters',()=>show('Characters')));return;}
   const label=el('label','Choose saved character'),select=el('select');label.append(select);root.append(label);
   for(const c of profiles){const option=el('option',c.name);option.value=c.id;select.append(option);}
   const brief=el('p'),draft=el('textarea'),notice=el('p');draft.readOnly=true;draft.rows=10;draft.setAttribute('aria-label','Unsent native Sound casting draft');notice.setAttribute('role','status');
   const confirm=el('input');confirm.type='checkbox';const consent=el('label','Composer is empty; stage only, do not send');consent.append(confirm);
   const routeAtOpen=route,token=epoch;let staged=false,inFlight=false;
   const current=()=>selected&&showing&&route===routeAtOpen&&token===epoch&&root.isConnected;
   const update=()=>{const x=castingDraft?.(selected,select.value,routeAtOpen);brief.textContent=x?'Saved voice brief: '+(x.role.voice||'Not authored')+' | Studio assignment: unverified':'Exact role unavailable';draft.value=x?.text??'';notice.textContent='Draft only; no provider called.';};
   select.onchange=()=>{confirm.checked=false;update();};
   const prepare=async stage=>{if(inFlight||(stage&&staged)||!current())return;const x=castingDraft?.(selected,select.value,routeAtOpen),p=sourcePin();if(!x)return;if(stage&&!confirm.checked){notice.textContent='Confirm empty composer first.';return;}inFlight=true;try{const fresh=await verify(await call('studio_read_separate_story_intake',p),p);const y=castingDraft?.(fresh,select.value,routeAtOpen);if(!current()||!y||JSON.stringify(x)!==JSON.stringify(y))throw Error('Source, character or workspace changed; refresh before handing off.');if(stage){const result=await api.stage(api.host(),{role:'user',content:[{type:'text',text:x.text}],_meta:{'openai/message':{target:'active',send:false}}},true);staged=result==='draft-staged';notice.textContent=staged?'Unsent draft staged in ChatGPT. Review before sending.':'Native stage unavailable; copy the unsent draft.';}else{await navigator.clipboard.writeText(x.text);notice.textContent='Copied verified unsent draft only.';}}catch(e){if(current())notice.textContent=e.message||'Handoff unavailable; nothing verified.';if(stage)staged=true;}finally{inFlight=false;}};
   root.append(brief,draft,consent,button('Copy verified draft',()=>prepare(false)),button('Stage in ChatGPT',()=>prepare(true)),notice);update();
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
export const separateWorkspaceStyles='.work.pp-in-separate > :is(header,#page,#storyWorkspace,#ppControlScreen){display:none!important}#ppSeparateWorkspace{min-width:0;overflow-wrap:anywhere}#ppSeparateWorkspace textarea,#ppSeparateWorkspace input:not([type=checkbox]){display:block;width:100%;max-width:100%;background:var(--surface);color:var(--text);border:1px solid var(--line);padding:8px;border-radius:6px;font:inherit}#ppSeparateWorkspace label{display:block;margin:10px 0}#ppSeparateWorkspace button{margin:4px}#ppSeparateWorkspace pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:32rem;overflow:auto}#nav [data-view]{display:flex;align-items:center;gap:8px}#nav [data-separate-dot]{flex:none;width:9px;height:9px;border-radius:50%;margin-left:auto;display:inline-block}#nav [data-separate-dot=yellow]{background:#e2b83b}#nav [data-separate-dot=red]{background:#d45656}#ppSeparateWorkspace table{width:100%}.pp-section-review{display:flex;gap:8px;align-items:center}.pp-section-review [data-separate-dot]{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none}.pp-section-review [data-separate-dot=yellow]{background:#e2b83b}.pp-section-review [data-separate-dot=red]{background:#d45656}.pp-design-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin:12px 0}.pp-design-gallery[hidden]{display:none}.pp-design-tile{display:flex;flex-direction:column;text-align:left;gap:5px;min-width:0;padding:8px;align-items:stretch;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:8px}.pp-design-tile:focus-visible{outline:2px solid var(--accent)}.pp-design-thumb{display:grid;place-items:center;aspect-ratio:4/3;background:var(--panel);border:1px solid var(--line);font-size:1.8em;color:var(--dim);border-radius:4px}.pp-design-tile small{font-size:.8em;color:var(--dim);white-space:normal}.pp-tile-status{font-size:.8em}.pp-tile-status:before{content:\"\";display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}.pp-tile-status[data-review-state=yellow]:before{background:#e2b83b}.pp-tile-status[data-review-state=red]:before{background:#d45656}';
