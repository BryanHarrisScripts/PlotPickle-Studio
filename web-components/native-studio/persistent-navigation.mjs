import {mountEditorTimeline} from './editor-timeline.mjs';
import {mountOpeningReview} from './separate-opening-surface.mjs';
import {buildSeparateCastingDraft} from './native-sound-handoff.mjs';
import {readerLensLabels,buildReaderPanelDraft,createReaderPanelHandoff} from './reader-panel-handoff.mjs';
import {installSeparateWorkspace,separateWorkspaceStyles,buildNativeElaraProposal} from './isolated-workspace-panel.mjs';
import {creativeSections} from './isolated-workspace-record.mjs';
import {createStoryMap,bookLinks} from './storymap.mjs';
import {controlGroups,controlIconPaths,installControl,workspaceQuality,libraryVersion} from './control-shell.mjs';
import sharedKnowledgeGraph from './knowledge-data.mjs';
import {controlGraphProjection,packControlGraph,unpackControlGraph,controlGraphStyles,mountControlGraph} from './control-graph.mjs';
import {studioDesignSubtitles} from './studio-design-overlay.mjs';
/** #289: local navigation state only. No host access, storage or project actions. */
export function createPersistentNavigation(groups,api){
 const q=id=>document.getElementById(id);
 const valid=route=>['StoryMap','Storyboard','ControlAudioMix'].includes(route)||groups.some(([,children])=>children.includes(route));
 let pending=null,proposal=null,trigger=null,current={kind:'page',route:'Home'};
 const setExpanded=(button,open)=>{const body=q(button.getAttribute('aria-controls'));if(!body)return;button.setAttribute('aria-expanded',String(open));body.hidden=!open;const caret=button.querySelector('.pp-nav-caret');if(caret)caret.textContent=open?'▾':'▸';};
 const heading=key=>document.querySelector('[data-pp-nav-group="'+key+'"]');
 const phaseFor=route=>["StoryMap","Storyboard"].includes(route)?undefined:groups.find(([,children])=>children.includes(route))?.[0];
 function mark(){
  for(const button of document.querySelectorAll('[data-pp-nav-group]')){
   const key=button.dataset.ppNavGroup,active=key==='Studio'?current.kind==='page':key==='Workspace'?current.kind==='view'&&phaseFor(current.route)!=='Share':key==='Control'?current.kind==='view'&&phaseFor(current.route)==='Share':current.kind==='view'&&phaseFor(current.route)===key;
   const node=button.querySelector('.pp-nav-current');node.textContent='';node.hidden=true;
   if(active)button.dataset.ppRouteActive='true';else delete button.dataset.ppRouteActive;
  }
 }
 function sync(kind,route,pin,activate=false){
  if((kind==='page'||kind==='view')&&route){
   const changed=current.kind!==kind||current.route!==route;current={kind,route};
   if(activate&&changed){const group=heading(kind==='page'?'Studio':phaseFor(route)==='Share'?'Control':'Workspace');if(group)setExpanded(group,true);const phase=kind==='view'&&phaseFor(route);if(phase&&heading(phase))setExpanded(heading(phase),true);}
  }
  const status=q('ppWorkspaceStatus');
  if(status){q('ppSelectStory').classList.toggle('pp-select-needed',!pin);status.textContent=pin&&typeof pin.title==='string'&&Number.isSafeInteger(pin.sourceRevision)&&Number.isSafeInteger(pin.studioRevision)?'Active story: '+pin.title+' · PPF revision '+pin.sourceRevision+' · Studio revision '+pin.studioRevision+(current.kind==='page'?' · recheck on return':''):'No story selected';}
  mark();
 }
 function dismiss(){
  proposal=null;
  const dialog=q('ppWorkspaceChoice');
  if(dialog?.open)dialog.close();
  if(trigger?.isConnected)trigger.focus();
  trigger=null;
 }
 function ask(route,button,origin){
  if(!valid(route))return;
  proposal={route,origin:pending?.origin??origin};trigger=button??null;
  const dialog=q('ppWorkspaceChoice');
  q('ppWorkspaceChoiceRoute').textContent=route==='StoryMap'?'Storyboard':route==='Lookbook'?'Style':route==='ScratchVoices'?'Casting':route==='Screenplay'?'Script':route.replace(/^Control/,'');
  if(!dialog.open){if(typeof dialog.showModal!=='function'){q('ppWorkspaceStatus').textContent='Select a saved story in Library, or start one with Elara.';proposal=null;trigger=null;return;}dialog.showModal();}
  q('ppWorkspaceChooseResume').focus();
 }
 function choose(choice){
  if(!proposal||!['resume','new'].includes(choice))return;
  pending={...proposal};dismiss();
  api.goGlobal(choice==='resume'?'Library':'Elara');
 }
 function onGlobal(page){
  if(pending&&!['Library','Elara','Storyboard'].includes(page))pending=null;
 }
 function pendingRoute(){return pending?.route??null;}
 function consume(fallback){const route=pending?.route;pending=null;return valid(route)?route:fallback;}
 function clear(){pending=null;dismiss();}
 function banner(root,page){
  if(!pending||!['Library','Elara','Storyboard'].includes(page))return;
  const box=document.createElement('section');box.className='card pp-workspace-intent';box.setAttribute('aria-label','Pending workspace destination');
  const text=document.createElement('p');text.textContent='After you explicitly select and verify a story, open '+(pending.route==='StoryMap'?'Storyboard':pending.route==='Lookbook'?'Style':pending.route==='ScratchVoices'?'Casting':pending.route==='Screenplay'?'Script':pending.route.replace(/^Control/,''))+'. No story is created or selected by this message.';
  const btn=document.createElement('button');btn.type='button';btn.textContent='Cancel workspace selection';
  btn.addEventListener('click',()=>{if(api.busy()){text.textContent='An explicitly selected story is still being verified. Wait for that operation to finish.';return;}const origin=pending?.origin??'Home';pending=null;if(origin===page)box.remove();else api.goGlobal(origin);});
  box.append(text,btn);root.prepend(box);
 }
 document.addEventListener('click',event=>{if(event.target.closest?.('[data-pp-terminology]'))q('ppTerminology').showModal();const ref=event.target.closest?.('[data-pp-term-route]');if(ref){q('ppTerminology').close();api.workspace(ref.dataset.ppTermRoute,ref);return;}const button=event.target.closest?.('[data-pp-nav-group]');if(!button)return;setExpanded(button,button.getAttribute('aria-expanded')!=='true');mark();});
 const dialog=q('ppWorkspaceChoice');
 q('ppWorkspaceChooseResume').addEventListener('click',()=>choose('resume'));
 q('ppWorkspaceChooseNew').addEventListener('click',()=>choose('new'));
 q('ppWorkspaceChooseCancel').addEventListener('click',dismiss);
 dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
 return {ask,onGlobal,pendingRoute,consume,clear,banner,sync,valid};
}
export const persistentNavigationStyles='.home-shell{grid-template-columns:minmax(176px,218px) minmax(0,1fr)}.home-shell .side{display:block}@media(max-width:640px){.home-shell{grid-template-columns:1fr}}#nav .pp-nav-section{display:flex;align-items:center;justify-content:space-between;gap:5px;width:100%;min-height:34px;padding:4px 8px;font-size:14px;font-weight:600;border-color:transparent;background:transparent;text-align:left;white-space:normal;overflow-wrap:anywhere}#nav .pp-nav-section span:first-child{min-width:0}#nav .pp-nav-current{display:none!important}#nav .pp-nav-section[data-pp-route-active=true]{color:var(--highlight)}#nav .pp-nav-caret{flex:none}#nav .pp-nav-phase{margin-top:2px;font-size:14px}#nav .pp-nav-body{display:grid;gap:1px;padding-left:3px;min-width:0}#nav .nav{gap:1px}#nav :is([data-page],[data-view],[data-control]){min-height:34px;min-width:0;font-size:14px;line-height:1.25;padding:4px 8px;overflow-wrap:anywhere}#nav .home{margin:2px 0}#nav :is(#ppWorkspaceStatus,#ppControlStatus){font-size:13px;line-height:1.35;margin:3px 0 5px;overflow-wrap:anywhere} :is(#ppWorkspaceChoice,#ppTerminology){width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;color:var(--text);background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px;box-sizing:border-box}:is(#ppWorkspaceChoice,#ppTerminology)::backdrop{background:#0009}#ppSelectStory.pp-select-needed{background:var(--accent);color:#18131f;font-weight:700}#ppSelectStory:focus-visible,#ppSelectStory:hover{outline:2px solid var(--accent);outline-offset:2px}#ppWorkspaceChoice .bar{display:flex;gap:8px;flex-wrap:wrap}#ppWorkspaceChoice button,.pp-workspace-intent button{min-height:44px}#nav .pp-nav-section:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.side{position:static}@media(max-width:640px),(pointer:coarse){#nav :is(.pp-nav-section,[data-page],[data-view],[data-control]){min-height:44px}#nav .pp-nav-body{padding-left:0}#ppWorkspaceChoice .bar button{flex:1 1 140px}}';
/** Only replaces authenticated app's existing single sidebar and narrow route glue. Existing renderers and guards remain authoritative. */
export function augmentPersistentNavigation(html){
 const one=(a,b)=>{if(html.split(a).length!==2)throw Error('Persistent navigation anchor changed: '+a.slice(0,100));html=html.replace(a,()=>b);};
 const header=(label,id,body,expanded,phase=false)=>'<button type="button" class="pp-nav-section'+(phase?' pp-nav-phase':'')+'" data-pp-nav-group="'+id+'" aria-expanded="'+expanded+'" aria-controls="'+body+'"><span>'+label+'<small class="pp-nav-current" hidden></small></span><span class="pp-nav-caret" aria-hidden="true">'+(expanded?'▾':'▸')+'</span></button>';
 one('<button class="home" data-page="Home" aria-current="true">Home</button><div class="group">Workspace</div><div id="homeNav" class="nav"></div><div id="storyNav" hidden></div>',header('Studio','Studio','ppStudioBody',true)+'<div id="ppStudioBody" class="pp-nav-body"><button class="home" data-page="Home" aria-current="true">Home</button><div id="homeNav" class="nav"></div></div>'+header('Workspace','Workspace','ppWorkspaceBody',true)+'<div id="ppWorkspaceBody" class="pp-nav-body"><p id="ppWorkspaceStatus" class="dim">No story selected</p><button type="button" id="ppSelectStory" class="pp-select-needed" data-page="Library" aria-label="Select active story">Select story</button><div id="storyNav"></div></div>'+header('Oversight','Control','ppControlBody',false)+'<div id="ppControlBody" class="pp-nav-body" hidden><p id="ppControlStatus" class="dim"></p></div>');
 one('<main class="work">','<main class="work"><section id="ppSeparateWorkspace" class="card" tabindex="-1" hidden aria-label="Separate story workspace"></section><section id="ppControlScreen" class="card" tabindex="-1" hidden aria-label="Oversight"></section>');
 one('</head>','<style>.work.pp-in-control> :is(header,#page,#storyWorkspace){display:none!important}#nav .pp-selected{box-shadow:inset 3px 0 var(--accent);font-weight:800}#nav :is([data-control],[data-view]) small{display:none!important}#nav [data-control]{display:flex;align-items:center;gap:9px;text-align:left}#nav [data-control] span{min-width:0}#ppControlScreen{overflow-wrap:anywhere;max-width:100%}#ppControlScreen h1{margin:.25em 0}</style><style id="pp-control-graph-style">'+controlGraphStyles+'</style></head>');
 one('</nav></aside>','</nav></aside><dialog id="ppWorkspaceChoice" aria-labelledby="ppWorkspaceChoiceTitle" aria-describedby="ppWorkspaceChoiceDescription"><h2 id="ppWorkspaceChoiceTitle">Choose a story</h2><p id="ppWorkspaceChoiceDescription">Opening <strong id="ppWorkspaceChoiceRoute"></strong> requires a selected, verified story. Choose whether to resume a saved story or start a new one with Elara. Nothing is opened or created automatically.</p><div class="bar"><button type="button" id="ppWorkspaceChooseResume">Resume story</button><button type="button" id="ppWorkspaceChooseNew">New story</button><button type="button" id="ppWorkspaceChooseCancel">Cancel</button></div></dialog><dialog id="ppTerminology" aria-labelledby="ppTermTitle"><h2 id="ppTermTitle">Screenplay terminology</h2><p>Writers can enter any stage. Keep one shared beat map; use the stages to deepen it, not duplicate it.</p><p><button data-pp-term-route="Story">Outline</button> Premise, dramatic question, core characters and beats: what happens and why.</p><p><button data-pp-term-route="Structure">Structure</button> Organize those beats into acts, sequences and turning points: causal and emotional architecture.</p><p><button data-pp-term-route="Treatment">Treatment</button> Tell the film in prose, expanding beats into scenes and choices.</p><p><button data-pp-term-route="Screenplay">Script</button> Formatted scenes, action and dialogue; source for production and revisions.</p><form method="dialog"><button>Close</button></form></dialog>');
 const source=`F("#storyNav").innerHTML='<div class="nav"><button data-view="StoryMap">'+eh("StoryMap")+'<span>StoryMap</span></button></div>'+Dh.map(([e,t])=>'<div class="group">'+ir(e)+'</div><div class="nav">'+t.map(r=>'<button data-view="'+ir(r)+'">'+eh(r)+"<span>"+ir(r)+"</span></button>").join("")+"</div>").join("");`;
 one('F("#homeNav").innerHTML=Nh.map(([e])=>','F("#homeNav").innerHTML=Nh.filter(([e])=>e!=="Storyboard").sort(([a],[b])=>["Library","Learn","Elara","Plugins","Reports"].indexOf(a)-["Library","Learn","Elara","Plugins","Reports"].indexOf(b)).map(([e])=>');
 const sharedGraphJSON=JSON.stringify(packControlGraph(controlGraphProjection(sharedKnowledgeGraph))).replace(/<\/script/gi,'<\\/script');
 const compact=fn=>fn.toString().replace(/^ +/gm,'');
 const target=`F("#storyNav").innerHTML='<div class="nav"><button data-view="StoryMap">'+eh("StoryMap")+'<span>Storyboard</span></button></div>'+Dh.map(([e,t],i)=>'<button type="button" class="pp-nav-section pp-nav-phase" data-pp-nav-group="'+ir(e)+'" aria-expanded="false" aria-controls="ppPhase'+i+'"><span>'+ir(e==="Quality Control"?"Control":e==="Create"?"Screenplay":e)+'<small class="pp-nav-current" hidden></small></span><span class="pp-nav-caret" aria-hidden="true">▸</span></button><div id="ppPhase'+i+'" class="nav" hidden>'+t.map(r=>r.startsWith("Control")?'<button data-control="'+ir(r)+'"><span>'+ir(r.slice(7))+'</span></button>':'<button data-view="'+ir(r)+'">'+eh(r)+"<span>"+ir(r==="ScratchVoices"?"Casting":r==="Lookbook"?"Style":r==="Screenplay"?"Script":r)+"</span></button>").join("")+"</div>").join("");const __ppNav=(${compact(createPersistentNavigation)})(Dh,{workspace:(route,button)=>__ppOpenWorkspace(route,button),goGlobal:page=>nc(page),busy:()=>Fg||Boolean(__ppResumeInFlight)});const __ppIsolated=(${compact(installSeparateWorkspace)})({host:()=>Z,sync:(route,pin)=>__ppNav.sync("view",route,pin,true),pending:()=>__ppNav.consume("StoryMap"),library:()=>nc("Library"),legacyBusy:()=>Fg||Ar||Qg||Boolean(__ppResumeInFlight),decodeVideo:async(c,d,a,m)=>{const z=await I6(d);if(z.audio||z.width!==m.width||z.height!==m.height||z.samples.length!==m.frames||Math.abs(z.duration-m.frames/24)>1/240)throw Error("Decoded motion metadata differs");return xg(c,d,a)},decodeAudio:(c,d,a)=>G2(c,d,a,"original"),leaveControl:r=>__ppControl.leave(["Bible","Pitch","Export"].includes(r)?"Control":"Workspace"),stage:_b},${JSON.stringify(creativeSections)},(${createStoryMap.toString()}),${JSON.stringify(bookLinks)},(${buildSeparateCastingDraft.toString()}),(${buildNativeElaraProposal.toString()}),(${compact(mountOpeningReview)}),(${compact(mountEditorTimeline)}));const __ppReaderPanel=(${createReaderPanelHandoff.toString()})({host:()=>Z,stage:_b},${JSON.stringify(readerLensLabels)},(${buildReaderPanelDraft.toString()}));const __ppControl=(${compact(installControl)})(${JSON.stringify(controlGroups)},${JSON.stringify(studioDesignSubtitles)},()=>Fg||Ar||Boolean(__ppResumeInFlight),root=>(${mountControlGraph.toString()})(root,(${unpackControlGraph.toString()})(${sharedGraphJSON}),async({query,stage})=>{const response=await Z.callServerTool({name:"studio_learn_in_action",arguments:{query,stage}});if(response?.isError||!response?.structuredContent)throw Error("Reference retrieval unavailable");return response.structuredContent}),${JSON.stringify(controlIconPaths)},root=>__ppReaderPanel.mount(root),{library:()=>nc("Library"),graph:()=>{},workspace:route=>__ppOpenWorkspace(route),active:()=>__ppIsolated.active()?__ppIsolated.pin():J&&Bt?J.pin:null,overview:()=>__ppIsolated.active()?__ppIsolated.overview?.():J&&Bt?J.counts:null},${JSON.stringify(workspaceQuality)},${JSON.stringify(libraryVersion)});const share=document.querySelector('[data-pp-nav-group="Share"]');F("#ppControlBody").append(share,document.getElementById(share.getAttribute("aria-controls")));F("#ppPhase0").insertAdjacentHTML("afterbegin",'<button data-pp-terminology type="button">Terminology</button>');`;
 one(source,target);
 one('F("#homeNav").hidden=true;F("#storyNav").hidden=false;','F("#homeNav").hidden=false;F("#storyNav").hidden=false;');
 one('F("#homeNav").hidden=!1,F("#storyNav").hidden=!0,','F("#homeNav").hidden=!1,F("#storyNav").hidden=!1,');
 const two='F("#homeNav").hidden=!0,F("#storyNav").hidden=!1,';if(html.split(two).length!==3)throw Error('Unexpected direct resume/open anchors');html=html.replaceAll(two,'F("#homeNav").hidden=!1,F("#storyNav").hidden=!1,');
 one('function AP(e,t){document.querySelectorAll("[data-view],[data-page]").forEach(r=>{r.dataset[e]===t?r.setAttribute("aria-current","true"):r.removeAttribute("aria-current")})}','function AP(e,t){document.querySelectorAll("[data-view],[data-page]").forEach(r=>{(r.dataset[e]===t||(e==="view"&&t==="Storyboard"&&r.dataset.view==="StoryMap"))?r.setAttribute("aria-current","true"):r.removeAttribute("aria-current")});__ppNav.sync(e,t,J&&Bt?J.pin:null,true)}');
 one('oe=!1,ue=!1,Re=e,Ms++,','oe=!1,ue=!1,Re=e,__ppIsolated.suspend(),__ppNav.onGlobal(e),Ms++,');
 one('function br(e){let t=F("#page");','function br(e){let t=F("#page");__ppNav.sync("page",e,J&&Bt?J.pin:null,false);');
 one('__ppReader.mount(t,e,Ae?.catalogue?.projects?.find(p=>p.active))','__ppReader.mount(t,e,Ae?.catalogue?.projects?.find(p=>p.active));__ppNav.banner(t,e);if(e==="Reports")__ppIsolated.sourceReport(t);__ppIsolated.mark()');
 one('async function __ppResumeCached(catalogId){\n   const old=J,epoch=Ms,page=Re,view=sc;\n   if(!old||!Bt||!Ae||!["Library","Storyboard"].includes(page))return false;\n   if(__ppResumeInFlight?.epoch===epoch)return __ppResumeInFlight.promise;','async function __ppResumeCached(catalogId,route,button){\n   const old=J,epoch=Ms,page=Re,view=route??__ppNav.pendingRoute()??sc;\n   if(!old||!Bt||!Ae||(!route&&!["Library","Storyboard"].includes(page)))return false;\n   if(__ppResumeInFlight?.epoch===epoch){if(route){__ppResumeInFlight.view=route;__ppResumeInFlight.requested=true;__ppResumeInFlight.button=button;}return __ppResumeInFlight.promise;}');
 one('const token={epoch,promise:null};__ppResumeInFlight=token;','const token={epoch,promise:null,view,requested:Boolean(route),button};__ppResumeInFlight=token;');
 one('__ppDiscardWorkspace();br(Re);message("The active story or revision changed. Resume the verified story to continue.");return false;','__ppDiscardWorkspace();if(token.requested){__ppNav.sync("page",Re,null,false);__ppNav.ask(token.view,token.button,Re)}else{br(Re);message("The active story or revision changed. Resume the verified story to continue.");}return false;');
 one('Tt=old.pin;__ppShowLoaded(view==="StoryMap"||Dh.some(([,items])=>items.includes(view))?view:"StoryMap");','Tt=old.pin;__ppNav.consume(null);__ppShowLoaded(__ppNav.valid(token.view)?token.view:"StoryMap");');
 one('if(visible()){__ppDiscardWorkspace();br(Re);message("Could not verify the active story. Refresh stories to continue safely.");}','if(visible()){__ppDiscardWorkspace();if(token.requested){__ppNav.sync("page",Re,null,false);__ppNav.ask(token.view,token.button,Re)}else{br(Re);message("Could not verify the active story. Refresh stories to continue safely.");}}');
 one('F("#storyWorkspace").hidden=!1,Ns("StoryMap");return','F("#storyWorkspace").hidden=!1,Ns(__ppNav.consume("StoryMap"));return');
 one('!!e.view)try{Ae??=zn(Z,{includeTestFixtures:!1});let t=await Ae.refresh(),r=t.projects.find(a=>a.active);if(!r||oe||Re!=="Storyboard")return;let i=await Ae.resume(r.catalogId);if(oe||Re!=="Storyboard")return;','!!e.view)try{if(__ppIsolated.active()){__ppIsolated.show(e.view);return;}if(J&&Bt&&Ae){await __ppResumeCached(undefined,__ppNav.pendingRoute()??e.view);return;}const ppLaunchEpoch=Ms;Ae??=zn(Z,{includeTestFixtures:!1});let t=await Ae.refresh(),r=t.projects.find(a=>a.active);if(!r||oe||Re!=="Storyboard"||Ms!==ppLaunchEpoch)return;let i=await Ae.resume(r.catalogId);if(oe||Re!=="Storyboard"||Ms!==ppLaunchEpoch)return;');
 one('e==="Storyboard"&&J&&Bt&&Ae?__ppResumeCached():Zg()','e==="Storyboard"&&J&&Bt&&Ae&&!__ppIsolated.active()?__ppResumeCached():Zg()');
 one('F("#storyWorkspace").hidden=!1,Ns(e.view)}catch','F("#storyWorkspace").hidden=!1,Ns(__ppNav.consume(e.view))}catch');

 one('if(t.dataset.page&&nc(t.dataset.page),','if(t.dataset.page&&(t.dataset.page==="Storyboard"?__ppOpenWorkspace("StoryMap",t):nc(t.dataset.page)),');
 one('if(t.dataset.view&&(oe?Ns(t.dataset.view):(t.dataset.view,void 0)),','if(t.dataset.view&&__ppOpenWorkspace(t.dataset.view,t),');
 one('function K6(){','function __ppOpenWorkspace(route,button){if(__ppIsolated.active()){if(!__ppIsolated.busy())__ppIsolated.show(route);return;}if(!__ppNav.valid(route)||Ar||Qg||Fg)return;if(oe&&ue){Ns(route);return;}if(J&&Bt&&Ae){__ppResumeCached(undefined,route,button);return;}__ppNav.ask(route,button,Re)}function K6(){');
 one('__ppStudioDesign.closeDrawer();__ppReader.remember(null);','__ppStudioDesign.closeDrawer();__ppIsolated.clear();__ppReader.remember(null);');
 one('</head>','<style id="pp-separate-workspace-style">'+separateWorkspaceStyles+'</style><style id="pp-persistent-navigation-style">'+persistentNavigationStyles+'</style></head>');
 return html;
}
