// Owner runtime integration. Keep existing Home/Study/Storyboard controls and
// read-only engine, no new tool, no app binding change and no project mutation.
import {INTEGRATED_LEARN_TOPICS,OVERNIGHT_BENCHMARK_REPORTS,PRODUCTION_CRAFT_LABS,CINEMATIC_LOOK_LABS,DESIGN_REFINEMENT_LABS,INDUSTRY_LABS,OVERNIGHT_BENCHMARK_68_LABS,LONG_MONOLOGUE_LABS,LONG_MONOLOGUE_CASES} from './integrated-learn-lessons.mjs';
import {SCREENPLAY_SCOREBOARD} from './screenplay-scoreboard-data.mjs';
import {mountScreenplayScoreboard,screenplayScoreboardModel} from './screenplay-scoreboard.mjs';
const LESSONS=INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons);
const YESC=['story','screenplay','block','mini-block','act','sequence'];
export function scopeSnapshot(d,s,view){
 const p=d?.pin;
 if(!p||typeof p.title!=='string'||!p.title||typeof p.projectId!=='string'||!p.projectId||
 !/^[a-f0-9]{64}$/i.test(p.ppfSha256||'')||!Number.isInteger(p.sourceRevision)||p.sourceRevision<0||!Number.isInteger(p.studioRevision)||p.studioRevision<0||p.sourceBytesVerified!==true)return null;
 if(!s||!YESC.includes(s.scope))return null;
 if(!Number.isInteger(s.block)||s.block<1||s.block>24)return null;
 if(s.miniBlock!==null&&(!Number.isInteger(s.miniBlock)||s.miniBlock<1||s.miniBlock>4))return null;
 if(s.act!=null&&s.act!==Math.ceil(s.block/6)||s.sequence!=null&&s.sequence!==Math.ceil(s.block/2))return null;
 return Object.freeze({pin:Object.freeze({title:p.title,projectId:p.projectId,ppfSha256:p.ppfSha256,sourceRevision:p.sourceRevision,expectedRevision:p.studioRevision}),scope:Object.freeze({scope:s.miniBlock===null?'block':'mini-block',block:s.block,miniBlock:s.miniBlock}),view});
}
export function verifyCraftState(saved,state){
 if(!saved||!state?.project)return false;
 const p=saved.pin;
 return state.project.id===p.projectId&&state.project.ppfSha256===p.ppfSha256&&state.project.sourceRevision===p.sourceRevision&&state.revision===p.expectedRevision;
}
export function craftPrompt(lesson,saved){
 if(!lesson||!Number.isInteger(lesson.number)||lesson.number<103||lesson.number>116)return null;
 const revision=saved?.view==='MotionRevision';
 if(revision&&(lesson.number!==105||!lesson.motionRevisionContext?.prompt))return null;
 const header=revision?'Elara, help me plan a controlled clip revision (prompt only). ':'Elara, coach me through PlotPickle Learn lesson #'+lesson.number+' '+lesson.title+'. ';
 const soundLens={Voices:'Plan exact authorized narration/dialogue, clean separate speech, stock or already approved voices, emotion, pacing and intelligibility.',Foley:'Plan source-linked effects, ambient room tone and listening perspective; distinguish indoor and outdoor sound.',Music:'Plan original score purpose, instruments, rhythm, dynamics, space for words and purposeful silence; do not reproduce protected music.',Editor:'Plan separate speech, Foley, ambience and original music stems, sync, level, ducking and fades; preserve the existing cut.'};
 const soundContext=lesson.number===107&&saved&&soundLens[saved.view]?'OpenAI-first Sound readiness. Check actual native generation, speech and retrieval capabilities first, not just a skill or card. '+soundLens[saved.view]+' If Sound is unavailable, say so and keep this a cue plan only. No automatic generation, external provider, charges, media changes or placement. Use Learn #107 Optional Sound Lab: Direct the listening perspective; compare dry, crowded and balanced cue plans, prioritize intelligibility, foreground effects, ambience, silence and original music, and preserve approved takes.':null;
 const productionContext=!revision&&saved&&((saved.view==='Motion'&&lesson.number===105)
   ?'Use Learn #95/#100 Optional Motion Lab: Motivate the move. Compare static framing and a deliberate movement; preserve source, blocking, eyeline, start/reveal/stop and approved duration. Identify one evidence-based difference, not a forced move.'
   :(saved.view==='Editor'&&lesson.number===109)
   ?'Use Learn #97 Optional Editing Lab: Cut for a change in meaning. Compare hold, action, reaction or a sound bridge at exact 24 fps frame bounds, identify adjacent shots and verified handles, and ask which option to audition. No committed trim or rendered claim.'
   :null);
 const question=productionContext||soundContext||(saved?.view==='Characters'&&lesson.number===105?'Use PicklePsyche Personality and Motivation; ask which character and one specific choice or relationship to explore. Use flexible personality lenses, wants, deeper values, pressure, observable tactics and consequences. No ranking, fixed type or diagnosis.':revision?lesson.motionRevisionContext.prompt:lesson.storyboardContext?.prompt)||lesson.sections?.find(x=>x.heading==='Coach me')?.paragraphs?.[0]||'Ask one evidence-grounded question.';
 const audienceDiscovery=lesson.number===110?' If the writer chooses the optional Audience Discovery Lab, use the Discover, Promise, Prove, Learn practice in #110 and the shared Elara reference audience-discovery-lab.md. Start from one viewer hypothesis and a source-grounded promise, then label proof assets approved, draft, planned or unknown. Propose one accessible, rights-checked experiment before sharing; interpret only authorized aggregate measurements with actual denominators and comparable observation windows. Missing is not zero; no fabricated results, universal reach claims, outreach, account connection, posting, scraping, or automatic publishing. Ask whether they want the optional lab; keep the original Pitch Lab exercise available.':'';
 const refinement=lesson.number===110?' Separately, if the writer chooses the optional Design Refinement Lab, use the same approved story promise and compare two original poster or pitch hierarchies; check the smallest crop, caption, source, asset rights and one intended action. Keep conceptual mockups distinct from real approved stills; no fabricated screenshots or results. Use design-refinement-labs.md. Do not substitute this for the Audience Discovery evidence exercise.':'';
 const evening=(lesson.number===103?' Optional evening practice: separate observation, reported claim, inference, corroboration, contradiction and unknown; repeated copies of a claim are not independent evidence.':lesson.number===106?' Optional evening practice: distinguish immediate want and deeper need, protective belief, choice, cost, relational change and later consequence; offer plausible readings without diagnosis.':!revision&&lesson.number===105&&saved?.view==='Motion'?' Optional evening practice: distinguish actor and camera movement, fixed comparator, trigger, motivated hold/reveal and audience knowledge before/after. Retain exact source and duration.':lesson.number===107?' Optional evening practice: identify sound source, intended listener, diegetic status, information before/after, intelligibility, foreground/background and intentional silence. Check native OpenAI capability only if actual generation is authorized; no protected material.':lesson.number===109&&saved?.view==='Editor'?' Optional evening practice: label before/after audience knowledge and evidence status; compare chronological baseline against associative paper edit, exact frame ranges and verified handles, no replacement.':'');
 const overnight68=lesson.number===107?' If the learner chooses optional overnight viewing and listening states, use overnight-benchmark-68-practice.md; compare one source-pinned hold/cut or sound-access change and retain the effective original.':lesson.number===110?' If the learner chooses optional overnight creative and production gates, use overnight-benchmark-68-practice.md; separate creative accomplishment, audience hypothesis, verified attachment/funding, approval and actual release. No market-derived score.':'';
 const characterDynamics=(!revision&&(lesson.number===106||(saved?.view==='Characters'&&lesson.number===105)||saved?.view==='Bible'))?' If the writer chooses optional PicklePsyche Character Dynamics, consult character-dynamics.md and Learn #106/#62. Compare context, want, inferred need, protective belief, pressure, visible choice and relational impact; distinguish observed, creator-confirmed, possible interpretation and unknown. Use one or two relevant dimensions, a playable alternative and one focused question; never assign a type or alter pages/assets.':'';
 const secondViewing=lesson.number===104?' If the learner chooses optional Second Viewing practice, use second-viewing.md: compare exact earlier and authorized later evidence, keep first-pass knowledge distinct, label ambiguity or unwritten alternatives, and retain the effective original. Do not invent audience reception or change scores.':'';
 const longMonologue=lesson.number===107?' If the learner chooses optional Long Monologue practice, review the authorized original film or published screenplay through the source links in Learn #69/#107 before opening analysis. Use long-monologue-lab.md, distinguish known passage from proposed performance, and never infer speech length, pauses, shots or audience reaction. Compare the effective original with one optional fictional shorter version. No transcript, scoring or automatic source change.':'';
 const scoreboard=[104,110].includes(lesson.number)?' If the learner chooses the Expanded screenplay scoreboard in Learn > Overnight screenplay benchmarks, compare our frozen screenplay craft score with independently consulted linked film sources. External ratings and commercial figures are not bundled. Do not infer missing values, compare streaming and box office, or treat gross as profit. Distinguish screenplay craft from a possible adaptation or market hypothesis and identify missing evidence before advising. Ask one question and do not adjust the craft grade.':'';
 const dramaticInference=[104,105,106,109].includes(lesson.number)?' For optional dramatic inference and originality practice, use dramatic-inference.md. Separate source evidence from interpretation, test alternate choices and audience knowledge, keep emotional trajectories hypothetical, and preserve distinctive creator voice. Do not automatically rewrite, score or save.':'';
 const opticalEditorial=[105,107,109].includes(lesson.number)?' For optional PickleLens, PickleGrade, observable performance and PickleCut practice, use optical-editorial.md. Separate camera viewpoint from angle of view, actual from proposed optical settings, observed behavior from interpretation, and exact frame plans from verified exports. No automatic edits, saves, provider calls or score changes.':'';
 const boundary=audienceDiscovery+refinement+evening+overnight68+characterDynamics+secondViewing+longMonologue+scoreboard+dramaticInference+opticalEditorial+' Ask one question at a time. Critique or coach read-only. No replacement text, rewrite, Save, Lock, generation, provider spend or source changes without separate explicit instruction.';
 if(!saved){
  const example=lesson.topic==='writing-craft-lab'&&typeof lesson.example?.text==='string'&&lesson.example.text.trim()? 'Original fictional practice case: '+lesson.example.text+'\nExercise: ' : 'Use this original fictional exercise only: ';
  const exercise=String(lesson.exercise??'').trim();
  return header+example+exercise+(/[.!?]$/.test(exercise)?' ':'. ')+'Do not open a saved story. '+question+boundary;
 }
 const p=saved.pin,s=saved.scope,scope='Block '+s.block+(s.miniBlock===null?'':' · Mini-Block '+s.miniBlock);
 // Metadata only. No screenplay or art data gets transferred by this route.
 // On send, ChatGPT must reverify pin via authorized read or ask for an excerpt.
 return header+'Use only the exact authorized selected story '+p.title+', project '+p.projectId+', PPF SHA-256 '+p.ppfSha256+', source revision '+p.sourceRevision+', Studio revision '+p.expectedRevision+', '+scope+'. Reverify the source and selected scope before reading; if unavailable or stale, ask for an authorized excerpt or use the fictional exercise with consent. '+question+boundary;
}
export async function prepareCraftDraft(host,lesson,saved,{confirmed=false,stage,stillCurrent=()=>true}={}){
 if(!confirmed)return 'confirmation-required';
 if(!stillCurrent())return 'stale';
 if(saved){
  if(!host?.callServerTool)return 'source-unverified';
  const state=await host.callServerTool({name:'studio_get_state',arguments:{}});
  if(state?.isError||!verifyCraftState(saved,state?.structuredContent)||!stillCurrent())return 'stale';
 }
 const text=craftPrompt(lesson,saved);if(!text)return 'unknown-lesson';
 if(!stillCurrent())return 'stale';
 if(typeof stage!=='function')return 'copy-only';
 return stage(host,{role:'user',content:[{type:'text',text}],_meta:{'openai/message':{target:'active',send:false}}},true);
}
export function installIntegratedLearn(api){
 const $=s=>document.querySelector(s),text=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
 const ids=['precision-inference-lab','reader-expectation-lab','screen-evidence-lab','scene-hinge-lab','dialogue-breath-test-lab','draft-momentum-lab','revision-loss-test-lab','pitch-promise-lab'];
 const selectByView={Story:[1,5,7],Structure:[1,3,5],Bible:[1,5],Treatment:[3,5],Screenplay:[0,3,4,5,6],Characters:[2],Storyboard:[2,3,6],Motion:[2,6],Editor:[6,4],Voices:[4],Foley:[4],Music:[4],Pitch:[7]};
 let bound=null,epoch=0;
 function reset(){bound=null;epoch++}
 function capture(d,s,v,id){
  const p=api.snapshot(d,s,v);if(!p)return false;
  bound=p;epoch++;api.openLesson('writing-craft-lab',id);return true;
 }
 function mountStoryboard(d,s,v){
  if(!(v in selectByView))return;
  const root=$('#workSurface');if(!root)return;
  const card=document.createElement('article');card.className='card pp-craft-entry';
  const button=text('button','Craft Lab');button.type='button';button.dataset.ppCraftEntry='1';
  const options=document.createElement('select');options.setAttribute('aria-label','Writing Craft Lab exercise');
  for(const index of selectByView[v]){const lesson=api.lessons.find(l=>l.id===ids[index]);const opt=document.createElement('option');opt.value=lesson.id;opt.textContent='#'+lesson.number+' '+(v==='Characters'&&lesson.number===105?'PicklePsyche / Personality and Motivation':['Editor','Voices','Foley','Music'].includes(v)&&lesson.number===107?'OpenAI-first Sound planning':lesson.number===108?'Long-form Story Integrity Check / '+lesson.title:lesson.title);options.append(opt)}
  const p=api.snapshot(d,s,v),note=text('p',p?'Open a practice lesson for this selected scope. No screenplay transferred.':'Select an exact Block or Mini-block before opening contextual practice.');note.className='dim';
  button.disabled=!p;button.onclick=()=>{if(!capture(d,s,v,options.value))note.textContent='Selection invalid or stale. Select a current Block or Mini-block first.'};
  card.append(text('h2',['Story','Structure','Bible','Treatment','Screenplay'].includes(v)?v:'Writing Craft Lab'),options,button,note);
  if(v==='Motion'){
   const revise=text('button','Revise clip (prompt only)');revise.type='button';revise.dataset.ppMotionRevision='1';revise.disabled=!p;
   revise.onclick=()=>{if(!capture(d,s,'MotionRevision','screen-evidence-lab'))note.textContent='Selection invalid or stale. Select a current Block or Mini-block first.'};
   card.append(revise,text('p','Prepare a controlled revision brief. Elara will verify the exact original clip and ask what to change. No media is generated.'));
  }
  root.prepend(card);
 }
 function learnAction(content,lesson){
  content.querySelector('[data-learn-action]')?.remove();
  const panel=document.createElement('details');
  panel.dataset.learnAction='';panel.className='card';
  const input=document.createElement('input');input.maxLength=600;
  input.value=lesson.title;input.setAttribute('aria-label','Craft question or lesson title');
  input.style.maxWidth='100%';
  const stage=document.createElement('select');stage.setAttribute('aria-label','Creative stage');
  for(const name of ['Design','Develop','Make','Edit','Share'])stage.append(new Option(name,name));
  stage.value=({Pitch:'Share',Editor:'Edit',Storyboard:'Make',Motion:'Make',Characters:'Design'})[bound?.view]||'Develop';
  const check=document.createElement('input');check.type='checkbox';
  const label=text('label','');label.hidden=!bound;
  if(bound)label.append(check,' Verify Block '+bound.scope.block+' against '+bound.pin.title+' · revision '+bound.pin.sourceRevision);
  const find=text('button','Find references'),out=text('div','');
  find.type='button';out.setAttribute('role','status');
  panel.append(text('summary','Learn in Action'),text('p','Enter a craft question or a lesson title. Leave story text out.'),input,stage,label,find,out);
  content.prepend(panel);
  let seq=0;
  const clear=()=>{seq++;out.replaceChildren();find.disabled=false};
  for(const el of [input,stage,check])el.oninput=clear;
  find.onclick=async()=>{
   const ticket=++seq,when=epoch,query=input.value.trim(),args={query,stage:stage.value};
   if(!query){out.textContent='Enter a question first.';return}
   if(check.checked&&bound){
    const {title,...pin}=bound.pin;
    args.scope={...pin,block:bound.scope.block,miniBlock:bound.scope.miniBlock,confirmed:true};
   }
   const live=()=>when===epoch&&panel.isConnected&&ticket===seq;
   find.disabled=true;out.textContent='Finding references…';
   try{
    const response=await api.host().callServerTool({name:'studio_learn_in_action',arguments:args});
    if(!live())return;
    const data=response?.structuredContent;
    if(response?.isError||!data?.groups||args.scope&&!data.context)throw Error();
    const items=Object.values(data.groups).flat();
    out.textContent=items.length?'Retrieved only. Elara has not yet consulted, applied or reviewed these here.':'No match. Try a term like dialogue or sound.';
    if(data.context)out.append(text('p','Verified Block '+data.context.block+' · '+data.context.passageCount+' passages. No screenplay text included.'));
    for(const item of items){
     const link=item.type==='lesson'?'Lesson '+item.number:item.type;
     out.append(text('h4',link+' · '+item.title),text('p',item.reasons[0]?.reason||item.state),
       text('small',item.source.path+' · '+(item.source.locator||'')+' · '+item.source.sha256.slice(0,12)));
     if(item.id==='optional-reference:behavioral-design-storytelling'&&item.type==='optional-reference'&&item.source.sha256==='80274c4492cadab80a1151eeed693214631443bf01da046f40a6ce5fef6ecb77'&&item.source.url==='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/15187b16a40d029b64e9e7592577e8a7c2d7512d/docs/behavioral-design-storytelling-reference.md'){
       const a=text('a','Read optional decision reference (Edition 1.4)');a.href=item.source.url;a.target='_blank';a.rel='noopener noreferrer';out.append(a);
     }
    }
    if(!items.length)return;
    const draft=document.createElement('textarea');draft.readOnly=true;draft.rows=4;draft.style.width='100%';
    draft.setAttribute('aria-label','Optional prompt for Elara');
    draft.value='Elara, use Learn in Action for '+args.stage+' on “'+query+'”. Check these references before recommending one practical exercise: '+items.map(i=>i.id).join(', ')+'. Tell me which sources you actually consulted. Do not edit or save my story.';
    out.append(text('p','Optional prompt to copy into chat. Nothing sent.'),draft);
   }catch{if(live())out.textContent=args.scope?'Could not verify this block. Reopen the current story or clear the selection.':'References unavailable. Please try again.'}
   finally{if(live())find.disabled=false}
  };
 }
 function lessonRendered(lesson){
  epoch++;if(bound?.view==='MotionRevision'&&lesson?.number!==105)reset();const target=$('#lessonContent');if(target)learnAction(target,lesson);if(!api.lessons.some(l=>l.id===lesson?.id))return;
  const content=$('#lessonContent');if(!content)return;
  const archive=content.querySelector('[data-benchmark-reader]'),filter=archive?.querySelector('[data-benchmark-filter]');if(filter)filter.oninput=()=>api.filterBenchmark(archive,filter.value);if(archive)api.mountScoreboard(archive);
  const card=document.createElement('article');card.className='card pp-craft-context';card.append(text('h3',bound?.view==='MotionRevision'?'Revise clip · prompt only':'Read-only coaching'));
  const p=bound;card.append(text('p',p?p.pin.title+' · PPF revision '+p.pin.sourceRevision+' · Studio revision '+p.pin.expectedRevision+' · Block '+p.scope.block+(p.scope.miniBlock===null?'':' · Mini-block '+p.scope.miniBlock):'No story is selected for this exercise. Use the original fictional case. No saved story will be opened.'));
  const detach=text('button','Use fictional exercise instead');detach.type='button';detach.hidden=!p;detach.onclick=()=>{reset();card.remove();lessonRendered(lesson)};
  const box=document.createElement('textarea');box.readOnly=true;box.rows=7;box.value=api.prompt(lesson,p);
  const copy=text('button','Copy prompt only');copy.type='button';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.id='pp-craft-consent';const label=document.createElement('label');label.htmlFor=checkbox.id;label.append(checkbox,document.createTextNode(' I confirm my ChatGPT composer is empty; prepare an editable unsent draft only.'));
  const button=text('button','Prepare editable draft');button.type='button';button.disabled=true;
  const status=text('p','Nothing sent.');status.setAttribute('role','status');
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(box.value);status.textContent='Copied only. Nothing sent.'}catch{box.focus();box.select();status.textContent='Select and copy the text manually.'}};
  checkbox.onchange=()=>button.disabled=!checkbox.checked;
  button.onclick=async()=>{const stamp=epoch;const stillCurrent=()=>card.isConnected&&stamp===epoch&&api.currentLearn()===lesson.id&&bound===p;button.disabled=true;try{
    const result=await api.prepare(api.host(),lesson,p,{confirmed:checkbox.checked,stage:api.stage,stillCurrent});
    if(stillCurrent())status.textContent=result==='draft-staged'?'Editable draft staged. Nothing auto-sent.':result==='stale'?'Source changed. Return to Storyboard and reselect the current source.':result==='copy-only'?'Native stage unavailable; copy manually.':result==='source-unverified'?'Source could not be verified. Return to Storyboard or choose the fictional exercise.':'Nothing sent: '+result;
   }catch(err){if(stillCurrent())status.textContent='Source or draft could not be verified. Nothing sent.'}finally{if(stillCurrent()){checkbox.checked=false;button.disabled=true}}};
  card.append(detach,box,copy,label,button,status);content.prepend(card);
 }
 return {reset,mountStoryboard,lessonRendered};
}
export function renderBenchmarkReader(reports,escape){
 const attr=s=>escape(String(s)).replaceAll('"','&quot;');
 const titles=r=>{const body=String(r.markdown??'').split(/## (?:Ranked|Complete) scorecard/)[1]?.split('\n## ')[0]??'';const names=[...body.matchAll(/^\|\s*\d+\s*\|\s*([^|]+?)\s*\|/gm)].map(m=>m[1].trim());return names.length?names:[r.title]};
 const document=(r,kind='summary')=>'<details class="card pp-benchmark-document" data-benchmark-document="'+kind+'" data-benchmark-item-title="'+attr(r.title)+'"><summary>'+escape(r.title)+'</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;max-width:100%;margin-top:1rem">'+escape(r.markdown)+'</pre></details>';
 const report=(r)=>'<div data-benchmark-batch data-benchmark-titles="'+attr(JSON.stringify(titles(r)))+'">'+(Array.isArray(r.studies)&&r.studies.length?'<details class="card pp-benchmark-batch"><summary>'+escape(r.title)+'</summary>'+document({title:"Consolidated scorecard and craft synthesis",markdown:r.markdown})+r.studies.map(s=>document(s,'individual')).join("")+'</details>':document(r))+'</div>';
 return '<section class="card" data-benchmark-reader aria-label="Overnight screenplay benchmarks"><h2>Overnight screenplay benchmarks</h2><p>'+escape(String(reports.reduce((sum,r)=>sum+(r.scoredDrafts||0),0)))+' scored drafts across '+escape(String(reports.length))+' dated studies. Read the original PlotPickle analyses, scorecards and practice exercises. These are familiar-reader craft judgments, not commercial ratings or proof of model superiority. Spoilers follow.</p><label>Find a screenplay title <input type="search" data-benchmark-filter placeholder="e.g. Aftersun" autocomplete="off" style="max-width:100%;width:100%;box-sizing:border-box"></label><p data-benchmark-result aria-live="polite">All studies shown.</p>'+reports.map(report).join('')+'</section>';
}
export function applyBenchmarkFilter(root,raw){
 if(!root)return 0;
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").trim().toLowerCase();const q=norm(raw);let count=0;
 const visibility=(el,show)=>{el.hidden=!show;el.style.display=show?'':'none'};
 for(const group of root.querySelectorAll('[data-benchmark-batch]')){
  let titles=[];try{titles=JSON.parse(group.dataset.benchmarkTitles)}catch{}if(!Array.isArray(titles))titles=[];
  const matched=titles.filter(t=>!q||norm(t).includes(q));count+=matched.length;visibility(group,!!matched.length);
  const items=group.querySelectorAll('[data-benchmark-document="individual"]');for(const item of items)visibility(item,!q||norm(item.dataset.benchmarkItemTitle).includes(q));
  const top=group.querySelector('details');if(top){if(q&&top.dataset.ppPreviousOpen===undefined)top.dataset.ppPreviousOpen=top.open?'yes':'no';if(q&&matched.length)top.open=true;else if(!q&&top.dataset.ppPreviousOpen!==undefined){top.open=top.dataset.ppPreviousOpen==='yes';delete top.dataset.ppPreviousOpen;}}
 }
 const status=root.querySelector('[data-benchmark-result]');if(status)status.textContent=q?count+' matching screenplay '+(count===1?'title':'titles')+(count?' — open the relevant report or study.':' — try a shorter title.'):'All studies shown.';return count;
}

export function withProductionCraftSection(lesson,sections={...PRODUCTION_CRAFT_LABS,...CINEMATIC_LOOK_LABS,...DESIGN_REFINEMENT_LABS,...INDUSTRY_LABS,...OVERNIGHT_BENCHMARK_68_LABS,...LONG_MONOLOGUE_LABS},topicId=lesson?.topic){
 if(!lesson)return lesson;
 const section=sections[topicId+'/'+lesson.id];
 if(!section)return lesson;
 const prior=lesson.sections??[];
 return {...lesson,sections:prior.some(row=>row.heading===section.heading)
   ? prior.map(row=>row.heading===section.heading?section:row)
   : [...prior,section]};
}
export function renderLongMonologueLab(lesson,cases,escape){
 if(!lesson||!['dialogue-speech-silence-action','dialogue-breath-test-lab'].includes(lesson.id)||!Array.isArray(cases))return '';
 const esc=v=>escape(String(v??''));
 const attr=v=>esc(v).replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const safe=url=>typeof url==='string'&&/^https:\/\/(?:groveatlantic\.com|www\.criterionchannel\.com|www\.criterion\.com|search\.worldcat\.org|www\.filmlinc\.org|www\.youtube\.com|www\.universalpicturesathome\.com|www\.nationalww2museum\.org|www\.miramax\.com|www\.swank\.com|www\.gauntletpress\.com|www\.oscars\.org|www\.faber\.co\.uk)\/[^\s"'<>\\]+$/.test(url);
 const p=v=>'<p>'+esc(v)+'</p>';
 const item=c=>'<article class="card" data-monologue-case="'+attr(c.id)+'"><h3>'+esc(c.title)+'</h3>'+p(c.credit)+'<h4>Review the original</h4><ul>'+
 (c.reviewSources??[]).filter(s=>safe(s.url)).map(s=>'<li><a href="'+attr(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a> — '+esc(s.access)+'</li>').join('')+'</ul>'+
 '<h4>Find the scene</h4>'+p(c.location)+p(c.evidence)+'<p><strong>Exact speech timing:</strong> Not independently measured. Clip duration and speaking time are distinct.</p>'+
 '<details data-monologue-breakdown><summary>Open PlotPickle’s original craft breakdown and fictional exercise</summary><h4>What makes the speech work</h4><ul>'+
 (c.mechanism??[]).map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul><h4>Performance and editing</h4>'+p(c.performance)+'<h4>Original fictional exercise</h4>'+p(c.exercise)+'</details></article>';
 return '<section class="card" data-long-monologue-lab aria-label="Long Monologue Lab original film review"><h2>Long Monologue Lab — original case studies</h2><p>Review an authorized original before opening PlotPickle’s craft breakdown. Links may require rental, purchase, subscription or library access. No film, dialogue or performance is reproduced here.</p><p>Five optional case studies; the original source is separate from interpretive craft analysis. Read-only; no project changes.</p>'+cases.map(item).join('')+'</section>';
}

// Preserve independent values while avoiding a second serialization of identical lesson sections.
// Lossless native-only literal packing: repeated long strings are immutable primitives.
export function packedTopicData(topics){
 const data=JSON.parse(JSON.stringify(topics)),counts=new Map();
 const visit=v=>{if(typeof v==='string'&&v.length>70)counts.set(v,(counts.get(v)??0)+1);else if(v&&typeof v==='object')Object.values(v).forEach(visit);};visit(data);
 const repeated=[...counts].filter(([,n])=>n>1).map(([v])=>v),index=new Map(repeated.map((v,i)=>[v,i]));
 const emit=v=>typeof v==='string'&&index.has(v)?'s['+index.get(v)+']':Array.isArray(v)?'['+v.map(emit).join(',')+']':v&&typeof v==='object'?'{'+Object.entries(v).map(([k,x])=>(k==='__proto__'?'["__proto__"]':JSON.stringify(k))+':'+emit(x)).join(',')+'}':JSON.stringify(v);
 return '(()=>{const s='+JSON.stringify(repeated)+';return '+emit(data)+'})()';
}
export function packedProductionLabs(labs,topics){
 const seen=new Map();
 topics.forEach((t,i)=>t.lessons.forEach((l,j)=>(l.sections??[]).forEach((v,k)=>{seen.set(JSON.stringify(v),'['+i+'].lessons['+j+'].sections['+k+']')})));
 return '{'+Object.entries(labs).map(([id,v])=>{const raw=JSON.stringify(v),path=seen.get(raw);return JSON.stringify(id)+':'+(path?'JSON.parse(JSON.stringify(__ppIntegratedTopics'+path+'))':raw)}).join(',')+'}';
}
export function augmentIntegratedLearnPanel(html){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Integrated Learn anchor changed: '+from.slice(0,80));html=html.replace(from,()=>to)};
 replace('102 lessons \\xB7 15 topics. Read here and ask Elara questions in your ChatGPT conversation.','116 lessons \\xB7 17 topics. Read here and ask Elara questions in your ChatGPT conversation.');
 // Existing rendering path; no second app and no new top-level Home menu.
 replace('__ppWorkflow.mount(J,e,ne,G);return','__ppWorkflow.mount(J,e,ne,G);__ppIntegrated.mountStoryboard(J,e,ne);return');
 replace('function nc(e){let t=F("#footerWorkspaceStatus");','function nc(e){if(e!=="Learn")__ppIntegrated.reset();let t=F("#footerWorkspaceStatus");');
 replace('(_h=a,i.innerHTML=mP(a))','(a=__ppWithProductionLab(a,__ppProductionLabs,e),_h=a,i.innerHTML=mP(a),__ppIntegrated.lessonRendered(a))');
 // New lessons have explicit draft controls rather than old Coach me auto-request.
 const data=packedTopicData(INTEGRATED_LEARN_TOPICS).replace(/<\/script/gi,'<\\/script');
 const benchmarkData=JSON.stringify(OVERNIGHT_BENCHMARK_REPORTS).replace(/<\/script/gi,'<\\/script');
 const scoreboardData=JSON.stringify(SCREENPLAY_SCOREBOARD).replace(/<\/script/gi,'<\\/script');
 const scoreboardInjection='const __ppScoreboardData='+scoreboardData+';const __ppScoreboardModel=('+screenplayScoreboardModel.toString()+');const __ppMountScoreboard=('+mountScreenplayScoreboard.toString()+');';
 const benchmarkInjection='const __ppBenchmarkReports='+benchmarkData+';const __ppBenchmarkReader=('+renderBenchmarkReader.toString()+');const __ppBenchmarkFilter=('+applyBenchmarkFilter.toString()+');const __ppOriginalLearnNav=pP;pP=function(e,t){return __ppOriginalLearnNav(e,t).replace(\'</nav>\',\'<button type="button" data-topic="writing-craft-lab" data-lesson="precision-inference-lab">Overnight screenplay benchmarks</button></nav>\')};';
 const labData=packedProductionLabs({...PRODUCTION_CRAFT_LABS,...CINEMATIC_LOOK_LABS,...DESIGN_REFINEMENT_LABS,...INDUSTRY_LABS,...OVERNIGHT_BENCHMARK_68_LABS,...LONG_MONOLOGUE_LABS},INTEGRATED_LEARN_TOPICS).replace(/<\/script/gi,'<\\/script');
 const labInjection='const __ppProductionLabs='+labData+';const __ppWithProductionLab=('+withProductionCraftSection.toString()+');const __ppOriginalLessonRender=mP;mP=function(e){return __ppOriginalLessonRender(__ppWithProductionLab(e,__ppProductionLabs))};';
 const injection=benchmarkInjection+scoreboardInjection+'const __ppIntegratedTopics='+data+';'+labInjection+'const __ppIntegratedLessons=__ppIntegratedTopics.flatMap(t=>t.lessons);for(const t of __ppIntegratedTopics){if(aP.some(x=>x.id===t.topic.id))throw Error("Integrated Learn topic collision");aP.push({...t.topic,lessons:t.lessons.map(({id,number,title,duration,overview})=>({id,number,title,duration,overview}))})}const __ppIntegratedBase=fP;fP=async function(topic,id){return __ppIntegratedLessons.find(x=>x.topic===topic&&x.id===id)??__ppIntegratedBase(topic,id)};const __ppIntegratedRenderer=mP;mP=function(l){if(!__ppIntegratedLessons.some(x=>x.id===l?.id))return __ppIntegratedRenderer(l);const safe={...l};if(l.topic==="writers-through-history"){safe.sections=l.sections.filter(x=>x.heading!=="Original practice exercise");delete safe.example}return (l.id==="precision-inference-lab"?__ppBenchmarkReader(__ppBenchmarkReports,he):"")+__ppIntegratedRenderer(safe).replace(\'<button data-coach-lesson>Coach me in chat</button><p id="coachLessonStatus" role="status"></p>\',"").replace("Verified packaged public curriculum \\xB7 2.1.35. No project writes.","PlotPickle Learn · Original practice. No project writes.")};const __ppScopeSnapshot=('+scopeSnapshot.toString()+');const YESC='+JSON.stringify(YESC)+';const __ppVerifyCraftState=('+verifyCraftState.toString()+');const __ppCraftPrompt=('+craftPrompt.toString()+');const __ppPrepare=('+prepareCraftDraft.toString().replace('verifyCraftState(saved','__ppVerifyCraftState(saved').replace('craftPrompt(lesson','__ppCraftPrompt(lesson')+');const __ppIntegrated=('+installIntegratedLearn.toString()+')({lessons:__ppIntegratedLessons,filterBenchmark:__ppBenchmarkFilter,mountScoreboard:root=>__ppMountScoreboard(root,__ppScoreboardData,__ppScoreboardModel),snapshot:__ppScopeSnapshot,prompt:__ppCraftPrompt,prepare:__ppPrepare,host:()=>Z,stage:_b,currentLearn:()=>Re==="Learn"&&!oe?_h?.id:null,openLesson:(topic,id)=>{vP=topic;kP=id;nc("Learn")}});';
 const monoData=JSON.stringify(LONG_MONOLOGUE_CASES).replace(/<\/script/gi,'<\\/script');
 const monoInjection='const __ppLongMonologueCases='+monoData+';const __ppLongMonologueRenderer=('+renderLongMonologueLab.toString()+');const __ppBeforeMonologueRender=mP;mP=function(l){return __ppBeforeMonologueRender(l)+__ppLongMonologueRenderer(l,__ppLongMonologueCases,he)};';
 replace('nc("Home");if(window.parent',injection+monoInjection+'nc("Home");if(window.parent');
 return html;
}
