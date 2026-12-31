import {createStoryMap,bookLinks,mapStyles} from './storymap.mjs';
import {CINEMATIC_LOOK_RECIPES,FILM_RESPONSE_RECIPES,EDITORIAL_DECISIONS,ILLUSTRATION_FAMILIES} from './integrated-learn-lessons.mjs';
import {sameActiveWorkspace} from './workspace-resume.mjs';
// Owner-approved loaded-story information architecture; existing Home and
// sixteen original surfaces remain in the native panel, no new chatbot.
import {buildPrivateExportZip} from './private-export-zip.mjs';
import {installContinueFilm,planFilmSegments} from './continue-film-overlay.mjs';

export const studioDesignGroups=Object.freeze([
 ['Create',['Story','Structure','Treatment','Screenplay']],
 ['Design',['Lookbook','Characters','Wardrobe','World']],
 ['Assets',['ScratchVoices','Motion','Foley','Music','Posters']],
 ['Edit',['Editor','Voices','ControlGrade']],
 ['Quality Control',['ControlShots','ControlCamera']],
 ['Share',['Bible','Pitch','Export']]
]);

export const studioDesignSubtitles=Object.freeze({"StoryMap": "PickleMap", "Story": "PickleStory", "Structure": "PicklePlot", "Bible": "PickleBible", "Treatment": "PickleTreat", "Screenplay": "PicklePlay", "Lookbook": "PicklePalette", "Characters": "PicklePsyche", "Wardrobe": "PickleStyle", "World": "PickleWorld", "Storyboard": "PickleFrame", "ScratchVoices": "PickleScratch", "Motion": "PickleMotion", "Editor": "PickleCut", "Voices": "PickleFinal", "Foley": "PickleEffects", "Music": "PickleGroove", "Posters": "PickleArt", "Pitch": "PicklePitch", "Export": "PicklePack"});
export function studioDesignSubtitle(view,loaded){return loaded===true?studioDesignSubtitles[view]??'':'';}


/** Pure existing-Lookbook proposal. Selecting a recipe never saves or changes a reference. */
export function prepareLookRecipeDraft(values,recipeId,recipes=CINEMATIC_LOOK_RECIPES){
 const row=recipes.find(r=>r.id===recipeId);
 if(!row)throw Error('Choose a known cinematic look recipe.');
 if(!values||!['palette','lighting','camera','notes'].every(k=>typeof values[k]==='string'&&values[k].length<=3000)||!Array.isArray(values.references))throw Error('Exact Lookbook fields required.');
 const markers=[...values.notes.matchAll(/\[PP-LOOK:([a-z0-9-]+)\]/g)].map(m=>m[1]);
 if(markers.length>1||markers.some(x=>x!==recipeId))throw Error('Another recipe is documented. Review and edit the existing notes before selecting a different recipe; nothing is overwritten.');
 if(markers.length===1)return {values:{...values,references:values.references.map(r=>({...r}))},changed:false,preserved:['palette','lighting','camera','notes','references']};
 const proposal={palette:row.palette,lighting:row.lighting,camera:row.optics},next={...values,references:values.references.map(r=>({...r}))},preserved=[];
 for(const key of ['palette','lighting','camera']){
  if(values[key].trim())preserved.push(key);else next[key]=proposal[key];
 }
 const lines=['[PP-LOOK:'+row.id+'] '+row.title,'Goal: '+row.intent,'Environment proposal: '+row.environment,'Performance proposal: '+row.performance,'Continuity intent: '+row.continuity,'Motion proposal: '+row.motion,'Sound / edit handoff: '+row.handoff,'These are design intentions, not approved shots or evidence of camera equipment. Existing source, creator-approved references, and nonempty fields take priority. Recheck exact source before adapting a shot.'];
 next.notes=(values.notes?values.notes+'\n\n':'')+lines.join('\n');
 if(next.notes.length>3000)throw Error('Recipe would exceed the existing Lookbook notes limit. Shorten your notes deliberately before trying again.');
 if(values.notes)preserved.push('notes');
 preserved.push('references');
 return {values:next,changed:true,preserved};
}
export function lookRecipePreview(row,esc){
 if(!row)return '<p class="dim">Choose a recipe to review its intention. Nothing is applied or saved.</p>';
 const details=[['Goal','intent'],['Palette','palette'],['Motivated light','lighting'],['Optics and framing','optics'],['Environment','environment'],['Performance','performance'],['Continuity','continuity'],['Motion','motion'],['Sound / edit handoff','handoff'],['Student practice','exercise'],['Avoid','pitfall']];
 return '<h3>'+esc(row.title)+'</h3><p class="dim">Recipe ID: '+esc(row.id)+' — original practice, not source imagery.</p><dl class="pp-design-readonly">'+details.map(([label,key])=>'<dt>'+esc(label)+'</dt><dd>'+esc(row[key])+'</dd>').join('')+'</dl>';
}
export function lookRecipePicker(recipes,esc){
 return '<fieldset class="pp-design-refs pp-cinematic-looks"><legend>Optional cinematic look recipes</legend><p>Thirteen original teaching looks. Preview only; use as draft fills empty palette, lighting and camera fields and appends a labelled note. Existing fields and references stay intact. Save only after review.</p><label for="ppLookRecipe">Choose a dramatic intention</label><select id="ppLookRecipe" style="width:100%;max-width:100%;min-width:0"><option value="">Choose a recipe</option>'+recipes.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.title)+'</option>').join('')+'</select><div id="ppLookPreview" aria-live="polite" style="overflow-wrap:anywhere">'+lookRecipePreview(null,esc)+'</div><button type="button" data-pp-look="apply" disabled>Use as editable draft</button><p role="status" data-pp-look-status>Nothing applied or saved.</p></fieldset>';
}

/** Film response is an independent, optional design intent. No field or reference replacement. */
export function prepareFilmResponseDraft(values,responseId,responses=FILM_RESPONSE_RECIPES){
 const row=responses.find(r=>r.id===responseId);
 if(!row)throw Error('Choose a known film response.');
 if(!values||!['palette','lighting','camera','notes'].every(k=>typeof values[k]==='string'&&values[k].length<=3000)||!Array.isArray(values.references))throw Error('Exact Lookbook fields required.');
 const markers=[...values.notes.matchAll(/\[PP-RESPONSE:([a-z0-9-]+)\]/g)].map(m=>m[1]);
 const occurrences=values.notes.split('[PP-RESPONSE:').length-1;
 if(markers.length!==occurrences||markers.length>1||markers.some(x=>x!==responseId))throw Error('Another or ambiguous response is documented. Review and edit the existing notes before choosing a different response; nothing is overwritten.');
 const next={...values,references:values.references.map(r=>({...r}))};
 if(markers.length===1)return {values:next,changed:false};
 const lines=['[PP-RESPONSE:'+row.id+'] '+row.title,'Purpose: '+row.intent,'Contrast: '+row.contrast,'Color: '+row.color,'Highlights/shadows: '+row.highlights,'Texture: '+row.texture,'Motion: '+row.motion,'Continuity: '+row.continuity,'Sound/edit: '+row.handoff,'Optional presentation intent, not physical stock, LUT, approved shot or new reference. Existing authored fields and approved evidence take priority; verify source and scope before inheritance.'];
 next.notes=(values.notes?values.notes+'\n\n':'')+lines.join('\n');
 if(next.notes.length>3000)throw Error('Response would exceed the existing Lookbook notes limit. Shorten your notes deliberately before trying again.');
 return {values:next,changed:true};
}
export function filmResponsePreview(row,esc){
 if(!row)return '<p class="dim">Choose a response to compare. Nothing applied or saved.</p>';
 const details=[['Purpose','intent'],['Tonal contrast','contrast'],['Color tendency','color'],['Highlight/shadow handling','highlights'],['Texture','texture'],['Motion','motion'],['Continuity','continuity'],['Sound / edit','handoff'],['Student practice','exercise'],['Avoid','pitfall']];
 return '<h3>'+esc(row.title)+'</h3><p class="dim">Response ID: '+esc(row.id)+' - original creative intention, not measured film-stock reproduction.</p><dl class="pp-design-readonly">'+details.map(([label,key])=>'<dt>'+esc(label)+'</dt><dd>'+esc(row[key])+'</dd>').join('')+'</dl>';
}
export function filmResponsePicker(responses,esc,values,preview=filmResponsePreview){
 const notes=String(values?.notes??'');
 const markers=[...notes.matchAll(/\[PP-RESPONSE:([a-z0-9-]+)\]/g)].map(m=>m[1]);
 const count=notes.split('[PP-RESPONSE:').length-1;
 const row=count===1&&markers.length===1?responses.find(r=>r.id===markers[0]):null;
 const status=row?'Response documented in current notes: '+row.title+'. Review saved or unsaved state above.':count?'Unknown or competing response notes. Review before selecting another.':'Nothing applied or saved.';
 return '<details class="pp-design-refs pp-film-response"'+(count?' open':'')+'><summary>Optional film response and finish</summary><p>Compare tonal contrast, color and texture without changing the narrative look or any approved asset. An editable note only; no film emulation, LUT, media generation or automatic Save.</p><label for="ppFilmResponse">Choose a response</label><select id="ppFilmResponse" style="width:100%;max-width:100%;min-width:0"><option value="">Choose a response</option>'+responses.map(r=>'<option value="'+esc(r.id)+'"'+(row?.id===r.id?' selected':'')+'>'+esc(r.title)+'</option>').join('')+'</select><div id="ppFilmResponsePreview" aria-live="polite" style="overflow-wrap:anywhere">'+preview(row,esc)+'</div><button type="button" data-pp-response="apply"'+(row?'':' disabled')+'>Add response as editable draft</button><p role="status" data-pp-response-status>'+esc(status)+'</p></details>';
}

/** Closed-by-default, read-only craft reference. No action, media, source or project write is attached. */
export function renderPracticeGuide(rows,kind,esc){
 const edit=kind==='editing';
 if(!edit&&kind!=='illustration')return '';
 const title=edit?'Optional PickleCut · editorial decisions':'Optional PicklePalette · illustration families';
 const context=edit?'Choose a story purpose. Compare two paper edits. Verify source, handles, consent and existing timing; no media is edited. See Learn #97.':'Compare three consecutive shot proposals for visual continuity. Existing saved references outrank these read-only design lenses. See Learn #17.';
 const fields=edit?[['Purpose','intent'],['Avoid','avoid'],['A/B paper exercise','exercise'],['Source prerequisites','evidence']]:[['Purpose','intent'],['Motivated light','light'],['Palette','palette'],['Texture','texture'],['Depth and framing','depth'],['Three-shot exercise','exercise'],['Avoid','avoid']];
 return '<details class="pp-design-refs pp-optional-practice"><summary>'+esc(title)+'</summary><p>'+esc(context)+'</p>'+rows.map(row=>'<details><summary>'+esc(row.title)+'</summary><dl class="pp-design-readonly">'+fields.map(([label,key])=>'<dt>'+esc(label)+'</dt><dd>'+esc(row[key])+'</dd>').join('')+'</dl></details>').join('')+'</details>';
}

export function installStudioDesign(api,zipBuilder,continueFilmFactory,segmentPlanner,lookRecipes=CINEMATIC_LOOK_RECIPES,prepareLook=prepareLookRecipeDraft,renderLookPreview=lookRecipePreview,renderLookPicker=lookRecipePicker,responses=FILM_RESPONSE_RECIPES,prepareResponse=prepareFilmResponseDraft,renderResponsePreview=filmResponsePreview,renderResponsePicker=filmResponsePicker,editorial=EDITORIAL_DECISIONS,illustration=ILLUSTRATION_FAMILIES,renderPractice=renderPracticeGuide){
 const film=continueFilmFactory(api,segmentPlanner);
 const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const storyFields=[['title','Title (Studio presentation title)'],['logline','Logline'],['hook','Hook'],['tone','Tone'],['comps','Comps'],['targetAudience','Target audience'],['whyNow','Why now']];
 const lookFields=[['palette','Palette'],['lighting','Lighting'],['camera','Camera reference / language'],['notes','Notes']];
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const pin=d=>({projectId:d.pin.projectId,ppfSha256:d.pin.ppfSha256,sourceRevision:d.pin.sourceRevision,expectedRevision:d.pin.studioRevision});
 const key=d=>d?JSON.stringify(pin(d)):'';
 const same=(a,b)=>a&&b&&a.projectId===b.projectId&&a.ppfSha256===b.ppfSha256&&a.sourceRevision===b.sourceRevision;
 const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
 const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 let stateKey='',record=null,loading=false,notice='',draft={},exportResult=null,exportBusy=false,exportIncludeDraft=false,lookAttempted=false,lastSaveKey='',drawerEpoch=0,drawerUrl=null,drawerReturn=null,drawerEntries=[],checkpointDraft=null,checkpointBusy=false;
 const call=async(name,args)=>{const host=api.host();if(!host?.callServerTool)throw Error('Native Studio connection unavailable');const r=await host.callServerTool({name,arguments:args});if(r.isError||!r.structuredContent)throw Error(r.content?.[0]?.text||'Exact source request failed');return r.structuredContent};
 const current=()=>api.snapshot();
 function reset(d){const k=key(d);if(k!==stateKey){stateKey=k;record=null;loading=false;notice='';draft={};exportResult=null;exportBusy=false;exportIncludeDraft=false;lookAttempted=false;closeDrawer();}}
 function validRead(r,d){const p=pin(d),s=r.source;return same(p,s)&&(s?.expectedRevision??s?.studioRevision)===p.expectedRevision&&r.nativePpfModified===false&&r.story&&r.lookbook}
 const refOptions=r=>r?.eligibleReferences??r?.references??[];
 function sectionCard(d,section,readonly=false){
  const title=section==='story'?(readonly?'Shared story foundation · read-only' :'Outline foundation'):'Lookbook';
  if(!record)return '<article class="card" data-design-card><h2>'+title+'</h2><p role="status">'+esc(notice||'Read the exact saved source fields.')+'</p><button type="button" data-pp-design="read">Read saved '+(section==='story'?'foundation':'lookbook')+'</button></article>';
  const vals=readonly?record[section]:draft[section]??record[section],fields=section==='story'?storyFields:lookFields;
  let html='<article class="card pp-design-card" data-design-card><h2>'+title+'</h2><p class="dim">'+(section==='story'?'One stored Studio foundation, used by Outline and Pitch. Original PPF title and screenplay remain unchanged.':'Exact source-backed visual notes; empty fields remain unfilled. Referenced originals are not new shot assignments or approvals.')+'</p>';
  if(readonly){
   html+='<dl class="pp-design-readonly">'+fields.map(([k,label])=>'<dt>'+esc(label)+'</dt><dd>'+esc(Array.isArray(vals[k])?vals[k].join(', '):vals[k]||'Not saved')+'</dd>').join('')+'</dl><button type="button" data-view="Story">Edit in Outline</button>';
  }else{
   html+='<div class="pp-design-fields">'+fields.map(([k,label])=>'<label>'+esc(label)+'<textarea rows="'+(k==='title'||k==='tone'||k==='palette'?2:3)+'" maxlength="'+(k==='title'?240:3000)+'" data-design-field="'+k+'">'+esc(Array.isArray(vals[k])?vals[k].join('\n'):vals[k]??'')+'</textarea></label>').join('')+'</div>';
   if(section==='lookbook'){
    html+=renderLookPicker(lookRecipes,esc)+renderResponsePicker(responses,esc,vals,renderResponsePreview)+renderPractice(illustration,"illustration",esc);
    const entries=refOptions(record),selected=vals.references??[];if(record.referenceInventory&&!record.referenceInventory.complete)html+='<p class="dim">Showing '+esc(record.referenceInventory.examined)+' of '+esc(record.referenceInventory.total)+' eligible-source inventory records; only verified originals are selectable.</p>';
    html+='<fieldset class="pp-design-refs"><legend>Reuse verified references</legend>'+ (entries.length?entries.map((r,i)=>'<label><input type="checkbox" data-design-ref="'+i+'" '+(selected.some(x=>x.id===r.id&&x.sha256===r.sha256)?'checked':'')+'> '+esc(r.label??r.id)+' · '+esc(r.kind??r.type??'reference')+' · '+(r.creatorApproved?'creator reviewed':'review only')+' · '+esc(r.sha256?.slice(0,16))+'</label>').join(''):'<p>No independently verified reference originals exposed for this source.</p>')+'</fieldset>';
    if(selected.some(r=>!entries.some(x=>x.id===r.id&&x.sha256===r.sha256)))html+='<p role="status">A previously selected reference is unavailable. Reopen it before saving; nothing is silently removed.</p>';
   }
   html+='<div class="bar"><label><input type="checkbox" data-design-confirm> I approve these exact '+(section==='story'?'foundation values':'Lookbook notes and references')+'</label><button type="button" data-pp-design="save" disabled>Save '+(section==='story'?'foundation':'Lookbook')+'</button><button type="button" data-pp-design="reset">Discard unsaved changes</button></div>';
  }
  return html+'<button type="button" data-pp-design="read">Refresh saved values</button><p role="status" data-design-notice>'+esc(notice||'Saved source only. No automatic update.')+'</p></article>';
 }
 function exportCard(d){
  const r=exportResult;
  return '<article class="card pp-design-card" data-design-card><h2>Export</h2><p>Prepare a private downloadable ZIP from exact verified existing story evidence. Missing and unapproved items remain listed; no file is created merely because a label exists.</p><label><input type="checkbox" id="ppExportDraft" '+(exportIncludeDraft?'checked':'')+'> Include current editorial draft reel if available (not an approved master)</label><div class="bar"><button type="button" data-pp-export="prepare" '+(exportBusy?'disabled':'')+'>Prepare private package</button>'+(r?'<button type="button" data-pp-export="download">Download verified ZIP</button>':'')+'</div><p role="status" data-export-notice>'+esc(exportBusy?'Checking exact originals…':r?'Private ZIP prepared · '+r.zip.bytes.length+' bytes · SHA-256 '+r.zip.sha256:notice||'Nothing prepared yet.')+'</p>'+(r?'<ul class="pp-export-items">'+r.pkg.manifest.items.map(i=>'<li><strong>'+esc(i.label)+'</strong> · '+esc(i.status)+'<br><small>'+esc(i.reason)+(i.filename?' · '+esc(i.filename):'')+'</small></li>').join('')+'</ul>':'')+'<p class="dim">Private local download only. No remote link, password, expiration or revocation is claimed. Public sharing needs a separate explicit creator decision.</p></article>';
 }
 function legacyBeatMap(d){
  const scenes=(Array.isArray(d.pages)?d.pages:[]).filter(p=>p.type==='scene-heading');
  const blocks=Array.isArray(d.blocks)?d.blocks:[];
  return '<details class="card" open><summary>Shared beat map / source structure</summary><p>Exact saved source structure; no invented beats or duplicate records.</p>'+ (blocks.length?'<ul>'+blocks.map(b=>'<li>'+esc(b.title??b.label??b.name??('Block '+(b.block??b.number??'')))+'</li>').join('')+'</ul>':'<p>No separate block records in this snapshot.</p>')+(scenes.length?'<details><summary>Original scene sequence</summary>'+scenes.map(p=>'<p>'+esc(p.text)+'</p>').join('')+'</details>':'')+'<button data-view="Structure">Open Structure</button><button data-view="Treatment">Open Treatment</button></details>';
 }
 function legacyBible(d){
  const group=(title,value)=>'<details class="card"><summary>'+esc(title)+'</summary>'+ (value&&((typeof value==='string'&&value.trim())||(typeof value==='object'&&Object.keys(value).length))?'<pre class="readable" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(typeof value==='string'?value:JSON.stringify(value,null,2))+'</pre>':'<p>No separate saved record in this snapshot.</p>')+'</details>';
  const f=d.foundation??{},profile=d.profile??{};
  return '<article class="card"><h2>Production Bible</h2><p>Compiled from the current pinned source and saved reference notes. Nothing is saved, approved or exported by opening this reference.</p>'+group('Outline / foundation',f)+group('Character reference records',profile.characters)+group('Existing Bible notes',profile.bible)+group('Saved wardrobe',profile.wardrobe)+group('Saved treatment',profile.treatment)+group('World / visual language',f.world)+legacyBeatMap(d)+'<button data-view="Screenplay">Read exact screenplay extracts</button><button data-view="Lookbook">Open saved Style</button><button data-view="Characters">Open Characters</button><button data-view="Wardrobe">Open Wardrobe</button><button data-view="World">Open World</button><p>Existing source-backed Bible records remain visible below. Separate creative assets are not automatically approved.</p></article>';
 }
 function render(d,view){
  reset(d);if(view!=='Editor'||!d)film.leave();if(!d)return '';
  if(view==='Editor')return film.render(d,view)+renderPractice(editorial,'editing',esc);
  if(view==='Story')return sectionCard(d,'story')+legacyBeatMap(d);
  if(view==='Bible')return legacyBible(d);
  if(view==='Treatment')return legacyBeatMap(d);
  if(view==='Pitch')return sectionCard(d,'story',true);
  if(view==='Lookbook')return sectionCard(d,'lookbook');
  if(view==='ScratchVoices')return '<article class="card"><p>'+esc(d.pin.title)+'</p><p>Plan temporary dialogue and performance timing before motion. Draft a native ChatGPT Sound request below.</p></article>';
  if(view==='Export')return exportCard(d);
  if(view==='Structure')return legacyBeatMap(d)+'<article class="card"><h2>Story structure lens</h2><p>Four acts · twelve sequences · twenty-four blocks remain the source system.</p><details><summary>Optional three-act lens</summary><p>Discuss setup, escalating conflict and payoff with Elara as a craft perspective only. No remapping, renumbering, rewrite or save occurs; the original four-act structure remains intact.</p></details></article>';
  return '';
 }
 async function read(d,refresh=false){
  if(!d||loading||record&&!refresh)return;
  const k=key(d);loading=true;if(api.view()==='Lookbook')lookAttempted=true;notice='Reading exact saved Studio design…';
  try{const r=await call('studio_native_read_story_design',{...pin(d),...(api.view()==='Lookbook'?{includeReferences:true}:{})});if(key(current())!==k||stateKey!==k)return;if(!validRead(r,d))throw Error('Exact saved design source did not match');record=r;notice=lastSaveKey===k?'Saved and independently reopened. Original PPF, media and timeline preserved.':'Saved fields reopened. Unsaved changes are not used by Pitch.';}
  catch(e){if(key(current())===k)notice=e.message}
  finally{if(stateKey===k){loading=false;if(['Story','Pitch','Lookbook'].includes(api.view()))api.render();}}
 }
 function fieldValues(section){
  const original=draft[section]??record?.[section];if(!original)throw Error('Read saved design before editing');
  const values={...original};document.querySelectorAll('[data-design-field]').forEach(el=>{values[el.dataset.designField]=el.value;});
  if(section==='lookbook'){const choices=refOptions(record),checked=[...document.querySelectorAll('[data-design-ref]:checked')].map(el=>choices[Number(el.dataset.designRef)]).filter(Boolean).map(({id,sha256})=>({id,sha256}));const unknown=(original.references??[]).filter(r=>!choices.some(x=>x.id===r.id&&x.sha256===r.sha256));values.references=[...checked,...unknown];}
  return values;
 }
 async function save(d,section,button){
  if(!button.isConnected||!$('[data-design-confirm]')?.checked||!record||!validRead(record,d))return;
  const k=key(d),values=fieldValues(section);button.disabled=true;const status=$('[data-design-notice]');status.textContent='Saving exact explicitly approved values…';
  try{
   const r=await call('studio_native_save_story_design',{...pin(d),section,values,confirmed:true});
   if(key(current())!==k)return;
   const s=r.source;if(r.nativePpfModified!==false||!same(s,pin(d))||!Number.isSafeInteger(s.expectedRevision??s.studioRevision)||(s.expectedRevision??s.studioRevision)<=d.pin.studioRevision||r.receipt?.readbackVerified!==true)throw Error('Save not independently verified; reopen before retrying');
   await api.reload(d);lastSaveKey=key(current());notice='Saved and independently reopened. Original PPF, media and timeline preserved.';if(current()){await read(current(),true);api.render();}
  }catch(e){if(key(current())===k&&status.isConnected)status.textContent=e.message}
  finally{if(button.isConnected)button.disabled=false}
 }
 function mount(d,view){
  reset(d);const header=$('#ppAssetsButton');if(header)header.hidden=!d;
  if(!d)return;
  if(view==='Editor'){film.mount(d,view);return;}
  const card=$('[data-design-card]');if(!card)return;
  if(['Story','Pitch','Lookbook'].includes(view)){
   const section=view==='Lookbook'?'lookbook':'story';
   card.querySelector('[data-pp-design="read"]')?.addEventListener('click',()=>read(d,true));
   card.querySelectorAll('[data-design-field],[data-design-ref]').forEach(el=>el.addEventListener('input',()=>{draft[section]=fieldValues(section);const status=$('[data-design-notice]');if(status)status.textContent='Unsaved draft. Pitch still uses the last saved values.';const check=$('[data-design-confirm]'),saveButton=$('[data-pp-design="save"]');if(check)check.checked=false;if(saveButton)saveButton.disabled=true;}));
   if(section==='lookbook'){
    const select=card.querySelector('#ppLookRecipe'),preview=card.querySelector('#ppLookPreview'),use=card.querySelector('[data-pp-look="apply"]'),status=card.querySelector('[data-pp-look-status]');
    select?.addEventListener('change',()=>{const row=lookRecipes.find(r=>r.id===select.value);if(preview)preview.innerHTML=renderLookPreview(row,esc);if(use)use.disabled=!row;if(status)status.textContent='Preview only. Nothing applied or saved.'});
    use?.addEventListener('click',()=>{
     if(!use.isConnected||key(current())!==key(d)||api.view()!=='Lookbook'||!record||!validRead(record,d))return;
     try{const result=prepareLook(fieldValues(section),select.value,lookRecipes);if(!result.changed){status.textContent='This recipe is already documented; no duplicate note added.';return;}
      draft[section]=result.values;notice='Unsaved cinematic look draft. Existing values and references preserved; review fields and approve the ordinary Lookbook Save separately.';api.render();
     }catch(e){if(status?.isConnected)status.textContent=e.message;}
    });
    const responseSelect=card.querySelector('#ppFilmResponse'),responsePreview=card.querySelector('#ppFilmResponsePreview'),responseUse=card.querySelector('[data-pp-response="apply"]'),responseStatus=card.querySelector('[data-pp-response-status]');
    responseSelect?.addEventListener('change',()=>{const row=responses.find(r=>r.id===responseSelect.value);if(responsePreview)responsePreview.innerHTML=renderResponsePreview(row,esc);if(responseUse)responseUse.disabled=!row;if(responseStatus)responseStatus.textContent='Preview only. Nothing applied or saved.'});
    responseUse?.addEventListener('click',()=>{
     if(!responseUse.isConnected||key(current())!==key(d)||api.view()!=='Lookbook'||!record||!validRead(record,d))return;
     try{const result=prepareResponse(fieldValues(section),responseSelect.value,responses);if(!result.changed){responseStatus.textContent='This response is already documented; no duplicate note added.';return;}
      draft[section]=result.values;notice='Unsaved film response draft. Existing fields, recipe and references preserved; separately approve the ordinary Lookbook Save.';api.render();
     }catch(e){if(responseStatus?.isConnected)responseStatus.textContent=e.message;}
    });
   }
   card.querySelector('[data-design-confirm]')?.addEventListener('change',e=>{$('[data-pp-design="save"]').disabled=!e.target.checked});
   card.querySelector('[data-pp-design="save"]')?.addEventListener('click',e=>save(d,section,e.currentTarget));
   card.querySelector('[data-pp-design="reset"]')?.addEventListener('click',()=>{delete draft[section];notice='Unsaved changes discarded.';api.render()});
   if(!loading&&(!record&&!notice||view==='Lookbook'&&record&&!record.referenceInventory&&!lookAttempted))read(d,view==='Lookbook');
  }else if(view==='Export'){
   card.querySelector('[data-pp-export="prepare"]')?.addEventListener('click',()=>prepareExport(d));
   card.querySelector('[data-pp-export="download"]')?.addEventListener('click',e=>downloadExport(d,e.currentTarget));
   card.querySelector('#ppExportDraft')?.addEventListener('change',()=>{exportIncludeDraft=$('#ppExportDraft').checked;exportResult=null;notice='Scope changed. Prepare a fresh package before download.';api.render()});
  }
 }
 async function prepareExport(d){
  if(exportBusy)return;const k=key(d),includeDraft=exportIncludeDraft;
  exportBusy=true;exportResult=null;notice='';api.render();
  try{const pkg=await call('studio_native_export_package',{...pin(d),includeDraftReel:includeDraft}),zip=await zipBuilder(pkg,pin(d));if(key(current())!==k||api.view()!=='Export')return;exportResult={pkg,zip,includeDraft};}
  catch(e){if(key(current())===k)notice=e.message}
  finally{if(key(current())===k){exportBusy=false;if(api.view()==='Export')api.render()}}
 }
 async function downloadExport(d,btn){
  const r=exportResult,k=key(d),status=$('[data-export-notice]');if(!r||!status)return;
  const host=api.host();if(!host?.capabilities?.downloadFile||typeof host.downloadFile!=='function'){status.textContent='This client does not support native private download. The package was prepared, but no file was delivered.';return}
  btn.disabled=true;
  try{
   const checked=await call('studio_native_export_package',{...pin(d),includeDraftReel:r.includeDraft}),zip=await zipBuilder(checked,pin(d));
   if(key(current())!==k||api.view()!=='Export'||zip.sha256!==r.zip.sha256)throw Error('Source or package changed; prepare again.');
   let binary='';for(let i=0;i<zip.bytes.length;i+=32766)binary+=String.fromCharCode(...zip.bytes.subarray(i,i+32766));
   const ack=await host.downloadFile({contents:[{type:'resource',resource:{uri:'file:///'+zip.filename,mimeType:'application/zip',blob:btoa(binary)}}]});
   if(status.isConnected)status.textContent=ack?.isError?'Private download not confirmed.':'Private ZIP download request accepted. No remote sharing.';
  }catch(e){if(status.isConnected)status.textContent=e.message}
  finally{if(btn.isConnected)btn.disabled=false}
 }
 function closeDrawer(){
  drawerEpoch++;if(drawerUrl){URL.revokeObjectURL(drawerUrl);drawerUrl=null}const dialog=$('#ppAssetsDrawer');if(dialog?.open)dialog.close();drawerEntries=[];checkpointDraft=null;checkpointBusy=false;if(drawerReturn?.isConnected)drawerReturn.focus();drawerReturn=null;
 }
 const row=(r,i)=>'<li><strong>'+esc(r.label)+'</strong><small>'+esc(r.info)+' · '+esc(r.sha256.slice(0,16))+'</small><div class="bar"><button data-drawer-open="'+i+'" type="button">Open original</button><button type="button" data-drawer-copy="'+i+'">Use exact reference</button></div></li>';
 function storageCard(d,ready=true){
  const s=d?.storageSummary,p=s?.pin;
  const valid=s?.schema==='plotpickle.native-storage-readback.v1'&&p?.projectId===d.pin.projectId&&p.ppfSha256===d.pin.ppfSha256&&p.sourceRevision===d.pin.sourceRevision&&p.studioRevision===d.pin.studioRevision&&p.timelineRevision===d.timeline?.revision&&s.noWrites===true;
  if(!valid)return '<section class="card" data-storage-summary><h3>Storage</h3><p>Current verified storage summary unavailable. You can continue developing your story.</p></section>';
  const rows=[['Registered',s.registered],['Original bytes verified',s.verified],['Creator locked',s.creatorLocked],['Timeline placed',s.timelinePlaced]];
  if(!rows.every(([,r])=>r&&Number.isSafeInteger(r.records)&&r.records>=0&&Number.isSafeInteger(r.verifiedUniqueBytes)&&r.verifiedUniqueBytes>=0&&Number.isSafeInteger(r.unknownByteRecords)&&r.unknownByteRecords>=0))return '<section class="card" data-storage-summary><h3>Storage</h3><p>Storage metadata could not be verified.</p></section>';
  return '<section class="card" data-storage-summary><h3>Storage</h3><p>Verified pictures and audio only. Other assets and locations may add storage.</p><dl>'+rows.map(([label,r])=>'<dt>'+esc(label)+'</dt><dd>'+esc(r.records)+' records · '+esc((r.verifiedUniqueBytes/1048576).toFixed(2))+' MiB unique verified bytes'+(r.unknownByteRecords?' · '+esc(r.unknownByteRecords)+' records with unknown bytes':'')+'</dd>').join('')+'</dl><p>Available capacity: ChatGPT Space — unknown · PlotPickle Studio — unknown · My computer — unknown. Archive not yet verified.</p><p>No files moved, deleted, locked or exported.</p>'+(ready?checkpointControls():'')+'</section>';
 }
 function checkpointControls(){
  return '<div data-checkpoint-controls><h4>Private checkpoint</h4><p>Keep exact source, timeline and selected original identities. No automatic archive or restore.</p><label>Selection <select id="ppCheckpointSelection"><option value="placed">Placed picture and audio originals</option><option value="all">All verified registered picture and audio originals</option><option value="source">Source and timeline metadata only</option></select></label><label>Destination <select id="ppCheckpointDestination"><option value="chatgpt-space">My ChatGPT Space (authorized relay)</option><option value="my-computer">My computer (optional archive)</option></select></label><button type="button" data-checkpoint-action="preview">Review checkpoint</button><div id="ppCheckpointResult" role="status">Nothing saved yet.</div></div>';
 }
 function checkpointArgs(d){
  const selection=$('#ppCheckpointSelection')?.value,destination=$('#ppCheckpointDestination')?.value;
  if(!['placed','all','source'].includes(selection)||!['chatgpt-space','my-computer'].includes(destination)||!Number.isSafeInteger(d.timeline?.revision))throw Error('Choose exact selection and destination');
  const placedPicture=new Set((d.clips?.video??[]).map(c=>c.engineShot));
  const placedAudio=new Set(Object.entries(d.clips??{}).filter(([k])=>k!=='video').flatMap(([,rows])=>rows.map(c=>c.audioAssetId)));
  const pictures=selection==='source'?[]:d.shots.filter(s=>s.storageVerified&&hex(s.sha256)&&(selection==='all'||placedPicture.has(s.engineShot))).map(s=>s.engineShot).sort((a,b)=>a-b);
  const audioIds=selection==='source'?[]:d.audio.filter(a=>hex(a.sha256)&&(selection==='all'||placedAudio.has(a.id))).map(a=>a.id).sort();
  return {...pin(d),expectedTimelineRevision:d.timeline.revision,pictures,audioIds,destination};
 }
 async function checkpointAction(action){
  const d=current(),area=$('#ppCheckpointResult'),epoch=drawerEpoch,k=key(d);
  if(!d||!area||checkpointBusy)return;
  const active=()=>epoch===drawerEpoch&&key(current())===k&&area.isConnected&&$('#ppAssetsDrawer')?.open;
  let args;try{args=checkpointArgs(d)}catch(e){area.textContent=e.message;return}
  if(action==='create'&&(!checkpointDraft||JSON.stringify(args)!==JSON.stringify(checkpointDraft.args)||$('#ppCheckpointConfirm')?.checked!==true)){area.textContent='Selection changed or not confirmed. Review the exact checkpoint again.';checkpointDraft=null;return}
  checkpointBusy=true;const preview=checkpointDraft;area.textContent=action==='preview'?'Reviewing exact source and selected original identities…':'Saving immutable metadata checkpoint…';
  try{
   if(action==='preview'){
    const out=await call('studio_preview_storage_checkpoint',args);if(!active())return;
    if(out.readOnly!==true||!hex(out.previewFingerprint)||!out.manifest||out.manifest.pin.ppfSha256!==args.ppfSha256||out.manifest.pin.expectedRevision!==args.expectedRevision||out.manifest.pin.expectedTimelineRevision!==args.expectedTimelineRevision||out.manifest.destination!==args.destination)throw Error('Checkpoint preview source changed');
    checkpointDraft={args,fingerprint:out.previewFingerprint};const m=out.manifest;
    area.innerHTML='<p>'+esc(m.assets.length)+' selected original associations · '+esc(m.files.length)+' exact files (including source PPF) · '+esc((m.expectedBytes/1048576).toFixed(2))+' MiB planned transfer. '+esc(m.missingPlacements.length)+' timeline placements not included. Destination capacity unknown. Metadata checkpoint only.</p><label><input type="checkbox" id="ppCheckpointConfirm"> I approve saving this exact metadata checkpoint.</label><button type="button" data-checkpoint-action="create">Create checkpoint</button>';
   }else{
    const out=await call('studio_create_storage_checkpoint',{...args,previewFingerprint:preview.fingerprint,confirmed:true});if(!active())return;
    if(out.checkpointId!==preview.fingerprint||out.checkpointStored!==true||out.readbackVerified!==true||out.externalArchiveVerified!==false||out.noStoryWrites!==true)throw Error('Checkpoint storage receipt not verified');
    checkpointDraft=null;area.textContent='Saved and reopened private checkpoint '+out.checkpointId+'. No external archive or native restore verified. Copy the receipt below to Elara for an authorized bounded relay.';
    const text=document.createElement('textarea');text.readOnly=true;text.rows=4;text.value=JSON.stringify(out);text.setAttribute('aria-label','Private checkpoint receipt JSON');area.append(text);
   }
  }catch(e){if(active()){checkpointDraft=null;area.textContent=e.message}}finally{if(epoch===drawerEpoch)checkpointBusy=false}
 }
 async function openDrawer(button){
  const d=current();if(!d)return;const dialog=$('#ppAssetsDrawer');if(!dialog?.showModal)return;
  closeDrawer();drawerReturn=button;const epoch=drawerEpoch,k=key(d);
  const entries=[...d.shots.filter(s=>s.storageVerified&&hex(s.sha256)).map(s=>({kind:'shot',item:s,label:s.label,sha256:s.sha256,info:'Block '+s.block+' · Mini '+s.mini+' · Shot '+s.shot+' · '+(s.verifiedHumanApproval?'creator reviewed':'review only')})),...d.audio.filter(a=>hex(a.sha256)).map(a=>({kind:'audio',item:a,label:a.label,sha256:a.sha256,info:'Registered audio · original check on open'})),...(d.media??[]).filter(m=>m.playback&&hex(m.playback.sha256)).map(m=>({kind:'library',item:m.playback,label:m.name,sha256:m.playback.sha256,info:'Detached Library copy · no approval claimed'}))];
  drawerEntries=entries;dialog.showModal();$('#ppDrawerBody').innerHTML='<p role="status">Checking current project reference gallery…</p>'+storageCard(d,false)+entriesHtml(entries);
  try{const r=await call('studio_native_reference_catalog',pin(d));if(epoch!==drawerEpoch||k!==key(current()))return;if(!same(r.source,pin(d))||r.source.expectedRevision!==pin(d).expectedRevision)throw Error('Reference source changed');drawerEntries=[...entries,...r.references.filter(x=>hex(x.sha256)).map(x=>({kind:'reference',item:x,label:x.label,sha256:x.sha256,info:x.kind==='registered'?'Approved visual reference, not shot lock':'Detached review reference'}))];$('#ppDrawerBody').innerHTML=storageCard(d)+entriesHtml(drawerEntries)}
  catch(e){if(epoch===drawerEpoch&&k===key(current()))$('#ppDrawerBody').innerHTML='<p role="status">'+esc(e.message)+'</p>'+storageCard(d)+entriesHtml(entries)}
 }
 function entriesHtml(entries){return (entries.length?'<ul class="pp-drawer-list">'+entries.map(row).join('')+'</ul>':'<p>No exact registered media in this active story.</p>')+'<div id="ppDrawerPreview" role="status">Choose an original. Nothing will be linked or approved automatically.</div>'}
 async function previewDrawer(index){
  const r=drawerEntries[index],d=current(),area=$('#ppDrawerPreview'),epoch=++drawerEpoch,k=key(d);if(!r||!d||!area)return;
  if(drawerUrl){URL.revokeObjectURL(drawerUrl);drawerUrl=null}area.textContent='Reopening exact bytes…';
  const active=()=>epoch===drawerEpoch&&key(current())===k&&area.isConnected&&$('#ppAssetsDrawer')?.open;
  try{
   let bytes,mime;
   if(r.kind==='shot'){const data=await api.image(r.item);mime=data.slice(5,data.indexOf(';'));bytes=from64(data.split(',')[1]);}
   else if(r.kind==='audio'){const result=await call('studio_get_audio',{audioAssetId:r.item.id});if(result.asset?.sha256!==r.sha256||result.asset?.ppfSha256!==d.pin.ppfSha256||result.asset?.projectId!==d.pin.projectId||result.asset?.sourceRevision!==d.pin.sourceRevision||result.readbackVerified!==true)throw Error('Audio source mismatch');bytes=from64(result.dataUrl.split(',')[1]);if(bytes.length!==result.asset.bytes)throw Error('Audio length changed');mime=result.asset.mime;}
   else if(r.kind==='reference'){const result=await call('studio_native_read_reference',{...pin(d),id:r.item.id,kind:r.item.kind,sha256:r.sha256});if(!same(result.source,pin(d))||result.source.expectedRevision!==pin(d).expectedRevision||result.reference?.sha256!==r.sha256)throw Error('Reference source mismatch');bytes=from64(result.reference.base64);mime='image/png';}
   else{const item=r.item;if(!Number.isSafeInteger(item.bytes)||item.bytes<1||item.bytes>16000000)throw Error('Playback exceeds supported bound');bytes=new Uint8Array(item.bytes);mime=item.mime;for(let offset=0;offset<item.bytes;offset+=262144){if(!active())return;const request={...pin(d),name:item.name,sha256:item.sha256,offset,length:Math.min(262144,item.bytes-offset)},result=await call('studio_native_read_library_chunk',request);if(Object.keys(request).some(key=>result[key]!==request[key])||result.totalBytes!==item.bytes||result.mime!==mime)throw Error('Original range mismatch');const piece=from64(result.base64);if(piece.length!==request.length)throw Error('Range length mismatch');bytes.set(piece,offset);}}
   if(!active())return;if(await hash(bytes)!==r.sha256||!active())throw Error('Original hash mismatch');
   const img=/^image\/(png|webp)$/.test(mime),sound=/^audio\/(wav|mpeg|mp3)$/.test(mime),video=mime==='video/mp4';if(!img&&!sound&&!video)throw Error('Unsupported original format');
   drawerUrl=URL.createObjectURL(new Blob([bytes],{type:mime}));area.textContent='Exact original verified · SHA-256 '+r.sha256;const el=document.createElement(img?'img':sound?'audio':'video');if(img)el.alt=r.label;else{el.controls=true;el.preload='metadata';el.playsInline=true;}el.src=drawerUrl;area.append(el);
  }catch(e){if(active())area.textContent=e.message}
 }
 function copyDrawer(index){
  const r=drawerEntries[index],d=current(),area=$('#ppDrawerPreview');if(!r||!d||!area)return;
  const text='Existing PlotPickle original reference only: '+d.pin.title+' | project '+d.pin.projectId+' | PPF rev '+d.pin.sourceRevision+' | source SHA-256 '+d.pin.ppfSha256+' | '+r.label+' | '+r.info+' | original SHA-256 '+r.sha256+'. Reopen exact bytes before any reuse. No automatic assignment, generation, save or lock.';
  area.textContent='Copy into Elara conversation to discuss reuse. Nothing sent or saved.';const input=document.createElement('textarea');input.readOnly=true;input.value=text;input.rows=5;area.append(input);input.focus();input.select();
 }
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.checkpointAction!==undefined)checkpointAction(b.dataset.checkpointAction);else if(b.id==='ppAssetsButton')openDrawer(b);else if(b.id==='ppDrawerClose')closeDrawer();else if(b.dataset.drawerOpen!==undefined)previewDrawer(Number(b.dataset.drawerOpen));else if(b.dataset.drawerCopy!==undefined)copyDrawer(Number(b.dataset.drawerCopy));});
 document.addEventListener('change',e=>{if(['ppCheckpointSelection','ppCheckpointDestination'].includes(e.target.id)){checkpointDraft=null;const area=$('#ppCheckpointResult');if(area)area.textContent='Selection changed. Review again before saving.'}});
 $('#ppAssetsDrawer')?.addEventListener('cancel',e=>{e.preventDefault();closeDrawer()});
 return {render,mount,closeDrawer:()=>{film.leave();closeDrawer()}};
}

export function augmentStudioDesignPanel(html){
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error('Studio Design anchor changed: '+a.slice(0,100));html=html.replace(a,()=>b)};
 // Workspace already labels the loaded sidebar. Keep the 18 feature routes intact.
 replace('F("#storyNav").innerHTML=Dh.map',`F("#storyNav").innerHTML='<div class="nav"><button data-view="StoryMap">'+eh("StoryMap")+'<span>StoryMap</span></button></div>'+Dh.map`);
 replace('Ar||!Dh.some','Ar||!["StoryMap","Storyboard"].includes(e)&&!Dh.some');
 replace('storyboard:{page:"Storyboard",view:"Story"},map:{page:"Storyboard",view:"Structure"}','storyboard:{page:"Storyboard",view:"StoryMap"},map:{page:"Storyboard",view:"StoryMap"}');
 replace('Ns("Story");return}br(Re)','Ns("StoryMap");return}br(Re)');
 replace('function Ve(){let e=ye();if(ue){',`function Ve(){let e=ye();if(ue){
  if(ne==="StoryMap"){
   F("#scopeLabel").textContent="Working on · "+be(e);
   const root=F("#workSurface");
   root.innerHTML=__ppStudioDesign.render(J,ne)+'<button type="button" data-view="Storyboard">Open shot planning</button>'+__ppMap.render(J,e);
   __ppStudioDesign.mount(J,ne);
   __ppMap.mount(root,J,e);
   return;
  }`);
 replace('r==="resume"||r==="open"','r==="resume"||r==="open"||r==="resume-saved"');
 replace('function Ns(e){__ppReader.remember(null);',`
 const __ppMap=(${createStoryMap.toString()})(${JSON.stringify(bookLinks)},{
  current:()=>oe&&ue&&ne==="StoryMap"?J:null,render:()=>Ve(),
  lesson:async id=>{
   const extra=typeof __ppIntegratedLessons!=="undefined"&&__ppIntegratedLessons.find(l=>l.id===id);
   return extra||(await j6()).topics.flatMap(t=>t.lessons).find(l=>l.id===id);
  },
  select:(kind,n)=>{
   if(Ar)return;
   if(kind==="p"){G.shot=n;G.directImageReview=null;G.directBeat=null;G.beatDraft={};Ns("Storyboard");return}
   const block=kind==="m"?ye().block:kind==="b"?n:null;
   const seq=block?Math.ceil(block/2):kind==="s"?n:null;
   const act=seq?Math.ceil(seq/3):kind==="a"?n:null;
   Qt.value=act??"";Ls();gr.value=seq??"";
   if(seq)yr(Wt,"All blocks",ar(2,seq*2-1),"Block");
   Wt.value=block??"";
   if(block){yr(Ot,"All mini-blocks",ar(4),"Mini-block");Ot.disabled=false;}
   Ot.value=kind==="m"?n:"";ci();
  }
 });
 function Ns(e){__ppReader.remember(null);`);
 replace('</head>','<style>'+mapStyles+'</style></head>');
 replace('Dh=Object.freeze([["Develop",["Story","Structure","Bible","Treatment","Screenplay"]],["Make",["Characters","Wardrobe","World","Storyboard","Motion","Posters"]],["Edit",["Editor","Voices","Foley","Music"]],["Share",["Pitch"]]])','Dh=Object.freeze('+JSON.stringify(studioDesignGroups)+')');
 replace("var fM=Object.freeze({Home:","var fM=Object.freeze({ScratchVoices:'<circle cx=\"12\" cy=\"7\" r=\"3\"/><path d=\"M5 21v-2a7 7 0 0 1 14 0v2\"/>',StoryMap:'<path d=\"m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15\"/>',Lookbook:'<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8\" cy=\"8\" r=\"2\"/><path d=\"m4 18 6-7 4 4 3-3 3 4\"/>','Export':'<path d=\"M3 7h18v14H3zM3 7l3-4h12l3 4M8 12h8M12 10v7m-3-3 3 3 3-3\"/>',Home:");
 replace('Pinned, read-only story source. No poster asset linked in this QA view.','Pinned, read-only story source. Existing verified originals can be reviewed from Assets; no poster approval is inferred.');
 replace('case"Pitch":return db(e,t)','case"ScratchVoices":case"Lookbook":case"Export":return "";case"Pitch":return db(e,t)');
 replace('<h1 id="title">What will you create today?</h1>','<h1 id="title">What will you create today?</h1><p id="ppDesignSubtitle" class="pp-design-subtitle" hidden></p>');
 replace('function Gg(e,t){F("#title").textContent=e,F("#eyebrow").textContent=t}','function Gg(e,t){F("#title").textContent=e==="ScratchVoices"?"Voices":e==="StoryMap"?"Storyboard":e==="Story"?"Outline":e==="Screenplay"?"Script":e,F("#eyebrow").textContent=t;const subtitle=('+JSON.stringify(studioDesignSubtitles)+')[e]||"",node=F("#ppDesignSubtitle");node.textContent=oe&&ue?subtitle:"";node.hidden=!node.textContent}');
 replace('<span class="flag studio-version">','<div class="pp-top-actions"><button id="ppAssetsButton" type="button" hidden aria-haspopup="dialog">Assets</button><span class="flag studio-version">');
 replace('</span></header><section id="page"','</span></div></header><section id="page"');
 replace('<section id="workSurface" aria-live="polite"></section>','<section id="workSurface" aria-live="polite"></section><dialog id="ppAssetsDrawer" aria-label="Active story assets"><header class="pp-drawer-head"><h2>Story assets</h2><button type="button" id="ppDrawerClose" autofocus>Close</button></header><p class="dim">Current story only. Verified originals and separate review copies, never a personal Space scan.</p><div id="ppDrawerBody"></div></dialog>');
 // Retain separate original renderer and workflow mounts.
 const anchor='__ppWorkflow.mount(J,e,ne,G);return';
 replace(anchor,'F("#workSurface").insertAdjacentHTML("afterbegin",__ppStudioDesign.render(J,ne));__ppStudioDesign.mount(J,ne);__ppWorkflow.mount(J,e,ne,G);return');
 // A verified, in-memory workspace survives Home navigation. No persisted private snapshot.
 replace('function nc(e){let t=F("#footerWorkspaceStatus");',`
 const __ppSameActiveWorkspace=(${sameActiveWorkspace.toString()});
 let __ppResumeInFlight=null;
 function __ppDiscardWorkspace(){
   Bt=null;J=null;Tt=null;sc="StoryMap";G={page:0,shot:1,filter:"all",scopeKey:"",thumbnails:[],thumbLoading:!1};Qt.value="";Ls();
 }
 function __ppShowLoaded(view){
   ue=true;oe=true;F(".shell").classList.remove("home-shell");
   F("#homeNav").hidden=true;F("#storyNav").hidden=false;F("#page").hidden=true;F("#storyWorkspace").hidden=false;Ns(view);
 }
 async function __ppResumeCached(catalogId){
   const old=J,epoch=Ms,page=Re,view=sc;
   if(!old||!Bt||!Ae||!["Library","Storyboard"].includes(page))return false;
   if(__ppResumeInFlight?.epoch===epoch)return __ppResumeInFlight.promise;
   const visible=()=>Ms===epoch&&!oe&&Re===page&&J===old;
   const message=text=>{const node=F("#prodCatalogStatus");if(node)node.textContent=text};
   message("Verifying active story and restoring your workspace…");
   const token={epoch,promise:null};__ppResumeInFlight=token;
   token.promise=(async()=>{
     try{
       const catalogue=await Ae.refresh();
       if(!visible())return false;
       if(!__ppSameActiveWorkspace(old.pin,catalogue,catalogId)){
         __ppDiscardWorkspace();br(Re);message("The active story or revision changed. Resume the verified story to continue.");return false;
       }
       Tt=old.pin;__ppShowLoaded(view==="StoryMap"||Dh.some(([,items])=>items.includes(view))?view:"StoryMap");
       return true;
     }catch{
       if(visible()){__ppDiscardWorkspace();br(Re);message("Could not verify the active story. Refresh stories to continue safely.");}
       return false;
     }finally{if(__ppResumeInFlight===token)__ppResumeInFlight=null;}
   })();
   return token.promise;
 }
 function nc(e){let t=F("#footerWorkspaceStatus");if(!oe&&Re===e&&e==="Storyboard"&&__ppResumeInFlight?.epoch===Ms)return;__ppStudioDesign.closeDrawer();F("#ppAssetsButton").hidden=true;`);
 replace('["Library","Storyboard"].includes(e)&&Zg(),','["Library","Storyboard"].includes(e)&&(e==="Storyboard"&&J&&Bt&&Ae?__ppResumeCached():Zg()),');
 replace('let r=e.dataset.prodCatalog,i=e.dataset.prodId;if(r==="refresh")','let r=e.dataset.prodCatalog,i=e.dataset.prodId,ppResumeEpoch=Ms;if(r==="refresh")');
 replace('await Ae.close(),Bt=null,J=null,Tt=null','await Ae.close(),__ppDiscardWorkspace()');
 replace('t.textContent="Checking original Studio\\u2026"','t.textContent="Loading and verifying story workspace…"');
 replace('J=r==="resume"?await Ae.resume(i):await Ae.open(i,{confirmed:!0}),Bt={kind:"real",...J.pin}','if(r==="resume"||r==="resume-saved"){await Ae.refresh();if(Ms!==ppResumeEpoch||!["Library","Storyboard"].includes(Re)||oe)return;const target=Ae.catalogue?.projects.find(p=>p.catalogId===i);if(!target||String(target.sourceRevision)!==e.dataset.prodSourceRevision||target.ppfSha256!==e.dataset.prodSourceSha)throw Error("Saved story changed or unavailable; refresh Library.");if(target.active)r="resume";else{await Ae.verify(i);if(Ms!==ppResumeEpoch||!["Library","Storyboard"].includes(Re)||oe)return;r="open";}}const ppCandidate=r==="resume"?await Ae.resume(i):await Ae.open(i,{confirmed:!0});if(Ms!==ppResumeEpoch||!["Library","Storyboard"].includes(Re)||oe)return;__ppNav.consume("StoryMap");J=ppCandidate,Bt={kind:"real",...J.pin}');

 replace('r==="resume"||r==="open"','r==="resume"||r==="open"||r==="resume-saved"');
 replace('function Ns(e){__ppReader.remember(null);','function Ns(e){if(e==="Export / Package")e="Export";if(e==="Outline")e="Story";if(e==="Style")e="Lookbook";if(e==="Casting")e="ScratchVoices";__ppStudioDesign.closeDrawer();__ppReader.remember(null);');
 replace('+" \\xB7 PPF revision "+J.pin.sourceRevision+" \\xB7 "+J.pin.sourceUpdatedAt.slice(0,10)', '+" \\xB7 PPF revision "+J.pin.sourceRevision+" \\xB7 Studio revision "+J.pin.studioRevision+" \\xB7 "+J.pin.sourceUpdatedAt.slice(0,10)');
 // Reuse the existing bounded, exact-byte MP4 decoder when the ChatGPT host blocks native blob playback.
 replace('async function xg(e,t,r=()=>!0){','async function xg(e,t,r=()=>!0,onSegmentEnded=()=>{}){');
 replace('if(Ue>=i.duration||T===i.samples.length-1){Ee();return}','if(Ue>=i.duration||T===i.samples.length-1){Ee();onSegmentEnded();return}');
 replace('if(Ue>=i.duration){Ee();return}E=setTimeout(()=>sr(me),12)','if(Ue>=i.duration){Ee();onSegmentEnded();return}E=setTimeout(()=>sr(me),12)');
 const recipeData=JSON.stringify(CINEMATIC_LOOK_RECIPES).replace(/<\/script/gi,'<\\/script');
 const responseData=JSON.stringify(FILM_RESPONSE_RECIPES).replace(/<\/script/gi,'<\\/script');
 const editorialData=JSON.stringify(EDITORIAL_DECISIONS).replace(/<\/script/gi,'<\\/script');
 const illustrationData=JSON.stringify(ILLUSTRATION_FAMILIES).replace(/<\/script/gi,'<\\/script');
 const inject='const __ppEditorRows='+editorialData+';const __ppIllustrationRows='+illustrationData+';const __ppPracticeGuide=('+renderPracticeGuide.toString()+');const __ppResponseRows='+responseData+';const __ppResponseDraft=('+prepareFilmResponseDraft.toString()+');const __ppResponsePreview=('+filmResponsePreview.toString()+');const __ppResponsePicker=('+filmResponsePicker.toString()+');const __ppLookRows='+recipeData+';const __ppLookDraft=('+prepareLookRecipeDraft.toString()+');const __ppLookPreview=('+lookRecipePreview.toString()+');const __ppLookPicker=('+lookRecipePicker.toString().replace('lookRecipePreview(null,esc)','__ppLookPreview(null,esc)')+');const __ppStudioDesign=('+installStudioDesign.toString()+')({host:()=>Z,snapshot:()=>oe&&ue?J:null,view:()=>ne,render:()=>Ve(),image:r=>Ae.image(r),decodeVideo:(container,bytes,active,ended)=>xg(container,bytes,active,ended),reload:async old=>{const cat=await Ae.refresh(),selected=cat.projects.find(p=>p.active);if(!selected||selected.projectId!==old.pin.projectId||selected.ppfSha256!==old.pin.ppfSha256||selected.sourceRevision!==old.pin.sourceRevision)throw Error("Active source changed; reopen story");const fresh=await Ae.resume(selected.catalogId);if(J!==old)throw Error("View changed; reopen story");J=fresh;Bt={kind:"real",...fresh.pin};Tt=fresh.pin;Ns(ne);}},('+zipBuilderString()+'),('+installContinueFilm.toString()+'),('+planFilmSegments.toString()+'),__ppLookRows,__ppLookDraft,__ppLookPreview,__ppLookPicker,__ppResponseRows,__ppResponseDraft,__ppResponsePreview,__ppResponsePicker,__ppEditorRows,__ppIllustrationRows,__ppPracticeGuide);';
 replace('nc("Home");if(window.parent',inject+'nc("Home");if(window.parent');
 replace('</head>','<style id="pp-studio-design-style">.pp-design-subtitle{margin:3px 0 0;color:var(--accent);font-size:.95rem;font-weight:600;overflow-wrap:anywhere}.pp-design-subtitle[hidden]{display:none!important}.pp-top-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pp-top-actions [hidden]{display:none!important}.pp-design-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.pp-design-fields label{display:grid;gap:5px;min-width:0}.pp-design-fields textarea{width:100%;min-width:0;resize:vertical}.pp-design-readonly{display:grid;grid-template-columns:minmax(100px,1fr) 2fr;gap:8px;overflow-wrap:anywhere}.pp-design-readonly dd{margin:0;white-space:pre-wrap}.pp-design-refs{border:1px solid var(--line);margin-block:12px;padding:12px}.pp-design-refs label{display:block;overflow-wrap:anywhere}.pp-export-items li,.pp-drawer-list li{margin:8px 0;padding:8px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.pp-drawer-list{list-style:none;padding:0}.pp-drawer-list small{display:block}.pp-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.pp-drawer-head h2{margin:0}#ppAssetsDrawer{z-index:9;margin:0 0 0 auto;height:100%;max-height:100vh;width:min(440px,100%);max-width:100%;overflow:auto;border:1px solid var(--line);background:#19151f;color:inherit;padding:16px;box-sizing:border-box}#ppAssetsDrawer::backdrop{background:#0008}#ppDrawerPreview img,#ppDrawerPreview video,#ppDrawerPreview audio,#ppDrawerPreview textarea{width:100%;max-width:100%;max-height:420px;object-fit:contain}#ppDrawerPreview{overflow-wrap:anywhere}@media(max-width:640px){.work select,.work input,.work textarea{max-width:100%;min-width:0}.pp-design-fields{grid-template-columns:minmax(0,1fr)}.pp-design-readonly{grid-template-columns:minmax(0,1fr)}#ppAssetsDrawer{height:100%;width:100%}}</style></head>');
 html=html.replace('</head>','<style>.pp-film-candidates{display:grid;gap:8px}.pp-film-candidate{border:1px solid var(--line);border-radius:8px;padding:10px;display:grid;gap:5px;overflow-wrap:anywhere}.pp-film-candidate input[type=number]{max-width:9rem}.pp-continue-film details{margin-top:10px}.pp-continue-film code{overflow-wrap:anywhere}.pp-continue-film textarea{width:100%}.pp-continue-film select{max-width:100%}</style></head>');
 return html;
}
const zipBuilderString=()=>buildPrivateExportZip.toString();
