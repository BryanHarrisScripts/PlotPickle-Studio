/** Read-only #294 candidate. No network, storage, project writes, scoring, or approval. */
export function normalize(s=''){return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
const includes=(s,a)=>(' '+normalize(s)+' ').includes(' '+normalize(a)+' ');
const stable=(a,b)=>(b.score-a.score)||a.node.id.localeCompare(b.node.id);
// #340: one optional original reference, independent of the immutable base graph.
export const DECISION_REFERENCE_ID='optional-reference:behavioral-design-storytelling';
const DECISION_REFERENCE_PATH='docs/behavioral-design-storytelling-reference.md';
const DECISION_REFERENCE_SHA='80274c4492cadab80a1151eeed693214631443bf01da046f40a6ce5fef6ecb77';
const DECISION_REFERENCE_URL='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/15187b16a40d029b64e9e7592577e8a7c2d7512d/'+DECISION_REFERENCE_PATH;
const decisionSource={path:DECISION_REFERENCE_PATH,sha256:DECISION_REFERENCE_SHA,locator:'Edition 1.4 — optional decision reference'};
const decisionReference={id:DECISION_REFERENCE_ID,type:'optional-reference',title:'Behavioral design & dramatic choice — Edition 1.4',state:'optional-contextual-reference',
 summary:'Original PlotPickle behavioral-design, audience-attention, dramatic-choice, persuasion/dialogue, learning and fresh-read recall lenses for selective creative and product decisions; not a lesson, checklist, score, rule or audience prediction.',
 evidenceScope:'Original reference; read the relevant section before applying. Human and simulated feedback differ. No story or product changes authorized by retrieval.',
 source:decisionSource};
const decisionRoutes=[
 ['concept:workspace',['behavioral design','behavioural design','optional decision reference','decision reference','hick s law','hicks law','decision load','progressive disclosure','paradox of choice','cognitive fluency','default bias','endowment effect','ikea effect','creator ownership','graduated commitment','foot in the door','usability','friction','product design','user experience','ux','return to the work'],'Consider decision load, information hierarchy, reversible defaults and creator control.'],
 ['concept:motivation',['loss aversion','endowment effect','ikea effect','goal gradient','commitment and consistency','commitment consistency','scarcity and urgency','character stakes','pressured choice','calm and pressured choices','shared identity','unity and belonging','cost of belonging'],'Explore plausible fictional motivation and consequences; no diagnosis or universal claims.'],
 ['concept:audience',['curiosity gap','primacy effect','primacy','specificity effect','specificity','serial position','peak end','peak end rule','negativity bias','halo effect','audience attention','emotional payoff','emotional memory','generic recognition','specific recalled detail','self reference effect','audience self reference','generation effect','social proof','framing effect','picture superiority','watch time','retention metrics'],'Consider expectations, meaningful contrast and emotional memory, not a formula or audience prediction.'],
 ['concept:perspective',['framing effect','framing','anchoring','information hierarchy','progressive disclosure','curiosity gap','halo effect','contrast principle','unreliable speaker'],'Consider perspective, interpretation and selective revelation without distortions.'],
 ['concept:conflict',['commitment and consistency','commitment consistency','decoy effect','reciprocity','scarcity and urgency','loss aversion','dramatic choice','dramatic stakes','steelman','steelmanning','steelman rule','strongest opposing argument','competing beliefs','voluntary agreement'],'Consider dramatic choices, incompatible motives and credible consequences.'],
 ['concept:pacing',['dramatic momentum','opening promise','curiosity gap','serial position','peak end','peak end rule','chunking','pattern break','final consequence'],'Consider suspense, opening promises, consequence, meaningful variation and pauses.'],
 ['concept:visual',['picture superiority','visual specificity','von restorff effect','selective contrast','cognitive fluency','observable detail'],'Consider what an image, detail or contrast contributes without mere decoration.'],
 ['concept:research',['active recall','spaced recall','retrieval practice','feynman technique','question led learning','curiosity anchoring','learning through projects','project based learning','feedback cycles','learning cycles','70 30 rule','calibrate challenge','generation effect','interleaving','interleaved learning','second brain','external memory','knowledge retrieval','credible research','information diet','experienced practitioners','independent challenge','independent readers','learning methods','learning and application','learning strategy','spaced revisit','recall before rereading','independent recall'],'Choose an appropriate inquiry, credible evidence, explanation, challenge and real application.'],
 ['concept:revision',['contrasting versions','contrasting drafts','compare drafts','alternative approaches','test alternatives','creative risk','independent readers','active recall','reader lenses','fresh read','first impression','revision recall','familiar reader effect','counterbalanced order'],'Compare alternatives or hypotheses without assuming simulated feedback proves audience response.'],
 ['concept:responsible-ai',['labor illusion','labour illusion','truthful progress','verified progress','source verification','external knowledge repository','knowledge application','human model training'],'Distinguish retrieved, considered, applied and verified evidence; never fabricate progress or model improvement.'],
 ['concept:relationship',['reciprocity','commitment and consistency','commitment consistency','social proof','halo effect','tactical empathy','empathic listening','earned credibility','authority and credibility','shared identity','ethical persuasion','persuasion','persuasion and dialogue'],'Explore reciprocal agency, trust, social signals and conflicting interpretations.'],
 ['concept:pitch',['price anchoring','anchoring','decoy effect','social proof','scarcity and urgency','framing effect','opening promise','engagement evidence','fair comparison','ethical persuasion','earned credibility','authority and credibility','contrast principle'],'Use truthful scope, meaningful comparisons and authorized observations; avoid manipulative pressure.']
];
const decisionDisciplines=['plotpickle-creative','plotpickle-writer','plotpickle-director','plotpickle-cinematographer','plotpickle-creative-editor','plotpickle-creative-reviewer','plotpickle-elara','plotpickle-studio-design','plotpickle-character-psychology'];
// Same graph used by retrieval and browser projection; immutable original graph remains untouched.
export function withDecisionReference(graph){
 if(!graph||graph.nodes.some(n=>n.id===DECISION_REFERENCE_ID))return graph;
 const ids=new Set(graph.nodes.map(n=>n.id)),edges=[];
 for(const [from,,reason] of decisionRoutes)if(ids.has(from))edges.push({from,to:DECISION_REFERENCE_ID,type:'OPTIONAL_CONTEXT_REFERENCE',status:'proposed-original-mapping',reason,source:{...decisionSource}});
 for(const discipline of decisionDisciplines){const from='skill:'+discipline;if(ids.has(from))edges.push({from,to:DECISION_REFERENCE_ID,type:'OPTIONAL_DISCIPLINE_REFERENCE',status:'proposed-original-mapping',reason:'Optional contextual lenses; existing discipline remains authoritative.',source:{...decisionSource}})}
 const extraSources={...graph.sources,[DECISION_REFERENCE_PATH]:{sha256:DECISION_REFERENCE_SHA,url:DECISION_REFERENCE_URL}};
 return {...graph,nodes:[...graph.nodes,{...decisionReference,source:{...decisionSource}}],edges:[...graph.edges,...edges],
  sources:extraSources,coverage:{...graph.coverage,actual:{...graph.coverage.actual,'optional-reference':1},edgeCount:graph.edges.length+edges.length,sourceDocumentCount:Object.keys(extraSources).length}};
}
// #348: one additional optional context, not a lesson or a duplicated effect list.
export const EDITORIAL_REFERENCE_ID='optional-reference:editorial-attention';
const EDITORIAL_REFERENCE_PATH='docs/editorial-attention-reference.md';
const EDITORIAL_REFERENCE_SHA='c8799a63edc4791433ecb3a81a63705499f84bd9c1fb9d8299caf71ee6171971';
const EDITORIAL_REFERENCE_URL='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/7c0727ae35320faf0aa2da863009e8dc44ecfe57/'+EDITORIAL_REFERENCE_PATH;
const editorialSource={path:EDITORIAL_REFERENCE_PATH,sha256:EDITORIAL_REFERENCE_SHA,locator:'Editorial attention and expressive cuts - #348'};
const editorialReference={id:EDITORIAL_REFERENCE_ID,type:'optional-reference',title:'Editorial attention and expressive cuts',state:'optional-contextual-reference',
 summary:'Original contextual guidance for eye-trace, motivated holds and cuts, moving camera versus crop, graphic accents, accessible captions and short promotional loops versus film closure.',
 evidenceScope:'Original teaching, not a checklist, fixed pacing prescription, audience prediction or evidence of actual rendering. Read the relevant section before applying.',
 source:editorialSource};
const editorialRoutes=[
 ['concept:editing',['editorial attention','expressive cuts','eye trace','eye lock','attention at the join','spatial attention','motion graphic impact','screen punch','held thought','hold versus cut','zero dead air'],'Compare source-backed hold/cut and attention across the join; preserve continuity and pauses.'],
 ['concept:audience',['promotional loop','endless loop','short form retention','film closure','earned ending'],'Consider distinct film payoff and promotional objectives without forcing retention.'],
 ['concept:visual',['graphic easing','motion graphic easing','overshoot and settle','juicy pop','post crop versus camera move','physical push versus zoom','slow creep'],'Compare framing, optical movement and graphics with a simpler readable alternative.'],
 ['concept:delivery',['caption emphasis','karaoke captions','expressive captions','accessible film captions','stylized promotional typography'],'Preserve faithful intelligible captions; optional graphic emphasis is a separate creative choice.'],
 ['concept:sound',['picture and sound accent','impact accent'],'Separate visual emphasis and authorized sound perspective.'],
 ['concept:pacing',['selective pause','purposeful silence versus dead air'],'Judge silence by dramatic function, not duration rules.']
];
export function withEditorialReference(graph){
 if(!graph||graph.nodes.some(n=>n.id===EDITORIAL_REFERENCE_ID))return graph;
 const ids=new Set(graph.nodes.map(n=>n.id)),edges=[];
 for(const [from,,reason] of editorialRoutes)if(ids.has(from))edges.push({from,to:EDITORIAL_REFERENCE_ID,type:'OPTIONAL_CONTEXT_REFERENCE',status:'proposed-original-mapping',reason,source:{...editorialSource}});
 for(const discipline of ['plotpickle-creative-editor','plotpickle-editor','plotpickle-cinematographer','plotpickle-writer','plotpickle-elara','plotpickle-creative']){const from='skill:'+discipline;if(ids.has(from))edges.push({from,to:EDITORIAL_REFERENCE_ID,type:'OPTIONAL_DISCIPLINE_REFERENCE',status:'proposed-original-mapping',reason:'Optional decision context; existing discipline remains authoritative.',source:{...editorialSource}})}
 for(const from of ['lesson:hold-or-cut','lesson:dialogue-breath-test-lab','lesson:revision-loss-test-lab'])if(ids.has(from))edges.push({from,to:EDITORIAL_REFERENCE_ID,type:'OPTIONAL_CONTEXT_REFERENCE',status:'proposed-original-mapping',reason:'Existing lesson with optional original decision reference.',source:{...editorialSource}});
 const extraSources={...graph.sources,[EDITORIAL_REFERENCE_PATH]:{sha256:EDITORIAL_REFERENCE_SHA,url:EDITORIAL_REFERENCE_URL}};
 return {...graph,nodes:[...graph.nodes,{...editorialReference,source:{...editorialSource}}],edges:[...graph.edges,...edges],sources:extraSources,
 coverage:{...graph.coverage,actual:{...graph.coverage.actual,'optional-reference':(graph.coverage.actual['optional-reference']??0)+1},edgeCount:graph.edges.length+edges.length,sourceDocumentCount:Object.keys(extraSources).length}};
}
export const CINEMATIC_REFERENCE_ID='optional-reference:action-lines-to-cinematic-decisions';
const cinematicPath='skills/plotpickle-creative/references/action-lines-to-cinematic-decisions.md';
const cinematicSource={path:cinematicPath,sha256:'4fede2d32c30cb1f309ae8365964831cf8c7210fa6e8d8192487effb0af4c84c',locator:'Original practice: The evening announcement',sourceCommit:'43edd1154d21ab6ba933f2c0d17f72c9b9c000d0',url:null};
const cinematicRoutes=[
 ['concept:continuity',['wrist elbow shoulder','wrist to elbow to shoulder','hand ownership continuity','hand belongs to character','reaching hand continuity','sleeve and prop continuity'],'Follow the character and visible or reasonably inferred joint/prop continuity; keep the action and identity legible without invented hidden anatomy.'],
 ['concept:perspective',['withheld vantage','withheld viewpoint'],'Separate scripted vantage from inferred meaning and proposed framing.'],
 ['concept:visual',['practical light reveals information','motivated light as evidence','prop legibility','explanatory lettering','colored reel identification','unreadable denomination'],'Use established visual evidence, compare reversible prop emphasis, and preserve required readable clues.'],
 ['concept:dialogue',['deliberately direct dialogue','receiver s consequential choice','public announcement heard differently'],'Compare direct and indirect speech by the choice and cost it produces.'],
 ['concept:sound',['recorded evidence continuity','exact replay','recording as evidence'],'Pin the recorded source and distinguish trace, listener interpretation, claim and corroboration.'],
 ['concept:editing',['listener hold versus speaker cut','isolated editorial passes','listen without picture mute picture'],'Compare a held receiver and motivated cut; verify actual playback separately.'],
 ['concept:motion',['motion intent versus result','normal speed motion check'],'Separate required source action and flexible treatment; verify actual normal-speed evidence.'],
 ['concept:visual',['original look transfer','look across person prop environment'],'Test original look continuity alongside identity, not fixed tonal proportions.']
];
// Narrow retrieval-only aliases: reuse existing cinematic reference and Graph relationships.
const cinematicPerspectiveLocator='Optional perspective: what a listener is allowed to know';
const cinematicPerspectiveRoutes=[
 ['concept:perspective',['sound distance changes audience knowledge','recording viewpoint versus story truth','audience hears presence but not words'],'Distinguish real sound presence, intelligible words and audience access; preserve required evidence and avoid invented missing speech.',cinematicPerspectiveLocator],
 ['concept:sound',['sound bridge private cost public praise','prelap exposes private effort'],'Compare a motivated private/public sound juxtaposition without inventing simultaneous events or shared character hearing.',cinematicPerspectiveLocator],
 ['concept:dialogue',['direct dialogue boundary later violated','earned direct refusal after broken promise'],'An explicit earlier boundary can make a later direct refusal a consequential dramatic action; do not automatically rewrite direct dialogue.',cinematicPerspectiveLocator]
];
const cinematicReference={id:CINEMATIC_REFERENCE_ID,type:'optional-reference',title:'From action lines to a cinematic decision',state:'optional-contextual-reference',summary:'Original optional guidance connecting scripted facts, reasonable inference and proposed filmmaking decisions; purposeful directness, receiver agency, practical light, withheld vantage, recording evidence, prop legibility, visual identity without explanatory lettering person/hand action continuity, audience access to sound, motivated private/public sound bridges and earned direct refusal.',evidenceScope:'Original optional reference; read the bundled source. No automatic generation, edit, scoring or publication.',source:cinematicSource};
export function withCinematicReference(graph){
 if(!graph||graph.nodes.some(n=>n.id===CINEMATIC_REFERENCE_ID))return graph;
 const ids=new Set(graph.nodes.map(n=>n.id)),edges=[];
 const add=(from,type,reason)=>{if(ids.has(from))edges.push({from,to:CINEMATIC_REFERENCE_ID,type,status:'proposed-original-mapping',reason,source:{...cinematicSource}})};
 for(const [id,,reason] of cinematicRoutes)add(id,'OPTIONAL_CONTEXT_REFERENCE',reason);
 for(const name of ['plotpickle-writer','plotpickle-director','plotpickle-cinematographer','plotpickle-continuity','plotpickle-creative-editor','plotpickle-creative-reviewer','plotpickle-elara','plotpickle-design','plotpickle-editor'])add('skill:'+name,'OPTIONAL_DISCIPLINE_REFERENCE','Optional original decision context; existing discipline remains authoritative.');
 for(const id of ['mood-colour-visual-language','dialogue-action','dialogue-subtext','dialogue-speech-silence-action','essentials-screen-evidence','screenplay-reveals-and-causality','plan-the-move','precision-inference-lab','screen-evidence-lab','dialogue-breath-test-lab','stage-the-shot-check-the-clip','revision-loss-test-lab','early-visual-development','hold-or-cut'])add('lesson:'+id,'OPTIONAL_CONTEXT_REFERENCE','Existing lesson with optional source-linked original decision example.');
 // Exact private candidate source was independently byte-verified; no published URL until release.
 const sources={...graph.sources,[cinematicPath]:{sha256:cinematicSource.sha256,url:cinematicSource.url}};
 return {...graph,nodes:[...graph.nodes,{...cinematicReference,source:{...cinematicSource}}],edges:[...graph.edges,...edges],sources,coverage:{...graph.coverage,actual:{...graph.coverage.actual,'optional-reference':(graph.coverage.actual['optional-reference']??0)+1},edgeCount:graph.edges.length+edges.length,sourceDocumentCount:Object.keys(sources).length}};
}
export const withContextReferences=graph=>withEditorialReference(withDecisionReference(graph));

export const OPENING_TITLE_REFERENCE_ID='optional-reference:opening-titles-and-musical-identity';
const titlePath='skills/plotpickle-creative/references/opening-titles-and-musical-identity.md';
const titleSource={path:titlePath,sha256:'6276728a73d85885121e2697728eff01d3e9227244e67981bf81e7a2c36c4503',locator:'Opening titles and musical identity',sourceCommit:'69b03ec76cef37296ec880da027f97040ad26b32',url:null};
const titleRoutes=[
 ['concept:visual',['opening titles','opening title design','main title','title design','opening credits','integrated opening credits','main title montage','title card typography','title safe margins','opening title material detail','title sequence mechanical motif','opening title macro detail','opening title layered silhouette','opening title integrated wordmark'],'Compare the cold open, integrated title, card and montage; preserve readable original type, meaningful object detail and visual identity.'],
 ['concept:sound',['musical identity','title score','opening title music','title musical motif','music in opening credits','musical phrase title reveal'],'Compare authorized musical presence, identity and perspective; protect dialogue and consider silence.'],
 ['concept:editing',['opening title transition','title reveal timing','graphic reveal musical phrase','opening title spatial journey','title sequence visual journey','opening title geography'],'Compare timing, purposeful movement and spatial narrative transitions in the actual opening; no automatic replacement.'],
 ['concept:pacing',['cold open versus title card'],'Compare the first dramatic beat and title placement without a fixed duration.'],
 ['concept:delivery',['opening title readability'],'Test actual wording, credits, readability and safe margins at intended delivery size.']
];
const titleReference={id:OPENING_TITLE_REFERENCE_ID,type:'optional-reference',title:'Opening titles and musical identity',state:'optional-contextual-reference',summary:'Original contextual opening-title, material detail and thematic movement, spatial journey, visual motif, readable typography, authorized musical identity, score perspective, timing and silence; compare an optional non-destructive alternate in context.',evidenceScope:'Optional original creative reference, not a lesson, checklist, score or instruction to generate music or change an approved opening.',source:titleSource};
export function withOpeningTitleReference(graph){
 if(!graph||graph.nodes.some(n=>n.id===OPENING_TITLE_REFERENCE_ID))return graph;
 const ids=new Set(graph.nodes.map(n=>n.id)),edges=[];
 const add=(from,type,reason)=>{if(ids.has(from))edges.push({from,to:OPENING_TITLE_REFERENCE_ID,type,status:'proposed-original-mapping',reason,source:{...titleSource}})};
 for(const [id,,reason] of titleRoutes)add(id,'OPTIONAL_CONTEXT_REFERENCE',reason);
 for(const name of ['plotpickle-director','plotpickle-cinematographer','plotpickle-creative-editor','plotpickle-editor','plotpickle-design','plotpickle-elara','plotpickle-creative-reviewer'])add('skill:'+name,'OPTIONAL_DISCIPLINE_REFERENCE','Optional original title and score decision context; existing discipline remains authoritative.');
 const sources={...graph.sources,[titlePath]:{sha256:titleSource.sha256,url:titleSource.url}};
 return {...graph,nodes:[...graph.nodes,{...titleReference,source:{...titleSource}}],edges:[...graph.edges,...edges],sources,coverage:{...graph.coverage,actual:{...graph.coverage.actual,'optional-reference':(graph.coverage.actual['optional-reference']??0)+1},edgeCount:graph.edges.length+edges.length,sourceDocumentCount:Object.keys(sources).length}};
}
export const withCreativeReferenceContext=graph=>withOpeningTitleReference(withCinematicReference(withContextReferences(graph)));
const LIMITS={lesson:5,skill:4,study:3,case:3,practice:2,'optional-reference':1};
const ROUTES=new Set(['RECOMMENDS_LESSON','RECOMMENDS_SKILL','CONCEPT_MATCH','ILLUSTRATES_CONCEPT']);
function require(ok,msg){if(!ok)throw new Error(msg)}
export function selectKnowledge(graph,{query,stage=null,commit=null,limit=null}={}){
 require(graph?.schema==='plotpickle.learn-knowledge-graph.preview.v1'&&graph.mode==='read-only-private-qa','INVALID_GRAPH');
 require(!commit||commit===graph.commit,'STALE_GRAPH');
 require(typeof query==='string'&&query.trim()&&query.length<=600,'INVALID_QUERY');
 require(stage===null||['Design','Develop','Make','Edit','Share'].includes(stage),'INVALID_STAGE');
 graph=withCreativeReferenceContext(graph);
 const nq=normalize(query), byId=new Map(graph.nodes.map(x=>[x.id,x]));
 const relevant=decisionRoutes.map(([id,aliases,reason])=>({id,hits:aliases.filter(a=>includes(nq,a)),reason})).filter(x=>x.hits.length);
 const editorialRelevant=editorialRoutes.map(([id,aliases,reason])=>({id,hits:aliases.filter(a=>includes(nq,a)),reason})).filter(x=>x.hits.length);
 const cinematicRelevant=[...cinematicRoutes,...cinematicPerspectiveRoutes].map(([id,aliases,reason,locator])=>({id,hits:aliases.filter(a=>includes(nq,a)),reason,locator})).filter(x=>x.hits.length);
 const titleRelevant=titleRoutes.map(([id,aliases,reason])=>({id,hits:aliases.filter(a=>includes(nq,a)),reason})).filter(x=>x.hits.length);
 const concepts=graph.nodes.filter(x=>x.type==='concept').map(node=>{
   const hits=node.aliases.filter(a=>includes(nq,a));
   if(!hits.length)return null;
   // Specific terms and phrases beat general one-word tags. Do not force an Act or genre.
   const weight=hits.reduce((v,x)=>v+(normalize(x).includes(' ')?4:2)+(normalize(x)===normalize(node.title)?2:0),0);
   return {node,score:weight+(stage&&node.stages?.includes(stage)?.5:0),hits};
 }).filter(Boolean).sort(stable).slice(0,7);
 // If only an optional-reference phrase matched, expose its existing canonical concept links
 // as a fallback, without changing ranking of any prior matched concept/lesson.
 if(!concepts.length)for(const r of [...relevant,...editorialRelevant,...cinematicRelevant,...titleRelevant].filter((r,i,a)=>a.findIndex(x=>x.id===r.id)===i).slice(0,7)){
   const node=byId.get(r.id);if(node)concepts.push({node,score:2,hits:r.hits});
 }
 const cm=new Map(concepts.map(x=>[x.node.id,x])), ranked=new Map();
 for(const e of graph.edges){
   if(!ROUTES.has(e.type))continue;
   const c=cm.get(e.from)||cm.get(e.to);
   if(!c)continue;
   const n=byId.get(e.from===c.node.id?e.to:e.from);
   if(!n||!(n.type in LIMITS))continue;
   const w=e.type==='RECOMMENDS_LESSON'||e.type==='RECOMMENDS_SKILL'?3.5:e.type==='ILLUSTRATES_CONCEPT'?5:1.5;
   const prior=ranked.get(n.id)||{node:n,score:0,reasons:[]};
   const direct=(n.title&&includes(n.title,nq))?3:0;
   const titleHit=c.hits.some(a=>includes(n.title,a))?4:0; const sourceQuality=n.type==="study"&&n.state==="individual-original-report"?2.5:0; const evidenceHit=c.hits.some(a=>includes(e.reason??"",a))?1.5:0; const practiceHit=Array.isArray(e.matchAliases)&&e.matchAliases.some(a=>c.hits.includes(a))?100:0; prior.score+=c.score*w+direct+titleHit+sourceQuality+evidenceHit+practiceHit;
   prior.reasons.push({concept:c.node.title,status:e.status,reason:e.reason,source:e.source});
   ranked.set(n.id,prior);
 }
 // Literal title/id/number look-up also exposes a study with no inferred concept edges.
 for(const n of graph.nodes){
   if(!(n.type in LIMITS))continue;
   const exact=normalize(n.title)===nq||normalize(n.id)===nq||
    (n.type==='lesson'&&new RegExp('^(?:learn|lesson) ?#?'+n.number+'$').test(nq));
   if(exact){
      const p=ranked.get(n.id)||{node:n,score:0,reasons:[]};
      p.score+=70;p.reasons.unshift({concept:'Literal resource lookup',status:'canonical',reason:'Exact title or identifier match.',source:n.source});ranked.set(n.id,p);
   }
 }
 // Match only contextual phrases or the exact resource title/ID; do not inflate ordinary lesson rankings.
 const reference=byId.get(DECISION_REFERENCE_ID);

 if(reference&&relevant.length&&reference.source?.sha256===DECISION_REFERENCE_SHA){
   const prior=ranked.get(reference.id)||{node:reference,score:0,reasons:[]};
   prior.score+=relevant.reduce((sum,v)=>sum+v.hits.length*4,0);
   for(const r of relevant)prior.reasons.push({concept:byId.get(r.id)?.title||'Contextual lens',status:'optional-contextual-match',reason:r.reason,source:reference.source});
   ranked.set(reference.id,prior);
 }
 const editorial=byId.get(EDITORIAL_REFERENCE_ID);
 if(editorial&&editorialRelevant.length&&editorial.source?.sha256===EDITORIAL_REFERENCE_SHA){
   const prior=ranked.get(editorial.id)||{node:editorial,score:0,reasons:[]};
   prior.score+=editorialRelevant.reduce((sum,v)=>sum+v.hits.length*4,0);
   for(const r of editorialRelevant)prior.reasons.push({concept:byId.get(r.id)?.title||'Editorial context',status:'optional-contextual-match',reason:r.reason,source:editorial.source});
   ranked.set(editorial.id,prior);
 }
 const cinematic=byId.get(CINEMATIC_REFERENCE_ID);
 if(cinematic&&cinematicRelevant.length&&cinematic.source?.sha256===cinematicSource.sha256){
   const prior=ranked.get(cinematic.id)||{node:cinematic,score:0,reasons:[]};
   prior.score+=cinematicRelevant.reduce((sum,v)=>sum+v.hits.length*4,0);
   for(const r of cinematicRelevant)prior.reasons.push({concept:byId.get(r.id)?.title||'Cinematic decision context',status:'optional-contextual-match',reason:r.reason,source:r.locator?{...cinematic.source,locator:r.locator}:cinematic.source});
   ranked.set(cinematic.id,prior);
 }
 const openingTitle=byId.get(OPENING_TITLE_REFERENCE_ID);
 if(openingTitle&&titleRelevant.length&&openingTitle.source?.sha256===titleSource.sha256){
   const prior=ranked.get(openingTitle.id)||{node:openingTitle,score:0,reasons:[]};
   prior.score+=titleRelevant.reduce((sum,v)=>sum+v.hits.length*4,0);
   for(const r of titleRelevant)prior.reasons.push({concept:byId.get(r.id)?.title||'Opening title decision context',status:'optional-contextual-match',reason:r.reason,source:openingTitle.source});
   ranked.set(openingTitle.id,prior);
 }
 const max=Object.fromEntries(Object.entries(LIMITS).map(([k,v])=>[k,Math.min(v,Number.isSafeInteger(limit)&&limit>0?limit:v)]));
 const groups=Object.fromEntries(Object.keys(max).map(k=>[k,[]]));
 for(const r of [...ranked.values()].sort(stable)){
   const n=r.node, s=n.source, doc=s?.path&&graph.sources[s.path];
   if(!doc||doc.sha256!==s.sha256)continue; // unbound/corrupt index row cannot be retrieved
   if(groups[n.type].length>=max[n.type])continue;
   const why=r.reasons.slice(0,3);
   groups[n.type].push({id:n.id,type:n.type,title:n.title,number:n.number??null,summary:n.summary??null,objectives:n.objectives??[],practice:n.practice??null,state:n.state,sourceScope:n.evidenceScope??null,source:{...s,url:doc.url},reasons:why,trace:'candidate-retrieved-not-applied'});
 }
 const items=Object.values(groups).flat();
 return {schema:'plotpickle.knowledge-retrieval.preview.v1',commit:graph.commit,stage,
   status:items.length?'candidates-found':'no-matching-knowledge',query,
   concepts:concepts.map(c=>({id:c.node.id,title:c.node.title,matched:c.hits})),groups,
   trace:{available:graph.coverage.actual,candidateRetrieved:items.length,consulted:[],applied:[],reviewed:[]},
   note:'Candidates are references and bounded excerpts from canonical content, not evidence that Elara consulted or applied them. A creator-controlled coaching or drafting step must do that separately.'};
}
/** Only a host-supplied reader may access an authorized private project. No persistence or global cache. */
export async function retrieveForStory(graph,request,{readStoryGraph,host}={}){
 require(typeof readStoryGraph==='function'&&host,'HOST_REQUIRED');
 // Never trust account, grants, reviews, or resolver in the request. Delegate to existing #41 source guard.
 const {projectId,revision,sha256,annotations,sceneId,query,stage,commit}=request;
 const projection=await readStoryGraph({projectId,revision,sha256,annotations},host);
 require(projection?.mode==='read-only'&&projection.source?.id===projectId&&projection.source?.revision===revision&&projection.source?.sha256===sha256,'STALE_SOURCE');
 const scene=sceneId?projection.nodes.find(n=>n.type==='scene'&&n.sceneId===sceneId):null;
 if(sceneId)require(scene,'SCENE_NOT_EVIDENCED');
 // Keep private context segregated from shared index and do not store it.
 return {knowledge:selectKnowledge(graph,{query,stage,commit}),privateContext:{source:projection.source,state:projection.state,scene:scene?{sceneId:scene.sceneId,sceneNumber:scene.sceneNumber,evidenceIds:scene.passageIds??scene.evidenceIds??[]}:null,mode:'read-only',note:'Only exact source-bound evidence is returned; no new canon, asset approval or write.'}};
}
