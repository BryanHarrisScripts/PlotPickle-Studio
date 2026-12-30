/** Read-only #294 candidate. No network, storage, project writes, scoring, or approval. */
export function normalize(s=''){return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
const includes=(s,a)=>(' '+normalize(s)+' ').includes(' '+normalize(a)+' ');
const stable=(a,b)=>(b.score-a.score)||a.node.id.localeCompare(b.node.id);
const LIMITS={lesson:5,skill:4,study:3,case:3,practice:2};
const ROUTES=new Set(['RECOMMENDS_LESSON','RECOMMENDS_SKILL','CONCEPT_MATCH','ILLUSTRATES_CONCEPT']);
function require(ok,msg){if(!ok)throw new Error(msg)}
export function selectKnowledge(graph,{query,stage=null,commit=null,limit=null}={}){
 require(graph?.schema==='plotpickle.learn-knowledge-graph.preview.v1'&&graph.mode==='read-only-private-qa','INVALID_GRAPH');
 require(!commit||commit===graph.commit,'STALE_GRAPH');
 require(typeof query==='string'&&query.trim()&&query.length<=600,'INVALID_QUERY');
 require(stage===null||['Design','Develop','Make','Edit','Share'].includes(stage),'INVALID_STAGE');
 const nq=normalize(query), byId=new Map(graph.nodes.map(x=>[x.id,x]));
 const concepts=graph.nodes.filter(x=>x.type==='concept').map(node=>{
   const hits=node.aliases.filter(a=>includes(nq,a));
   if(!hits.length)return null;
   // Specific terms and phrases beat general one-word tags. Do not force an Act or genre.
   const weight=hits.reduce((v,x)=>v+(normalize(x).includes(' ')?4:2)+(normalize(x)===normalize(node.title)?2:0),0);
   return {node,score:weight+(stage&&node.stages?.includes(stage)?.5:0),hits};
 }).filter(Boolean).sort(stable).slice(0,7);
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
