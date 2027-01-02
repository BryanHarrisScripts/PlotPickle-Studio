/** Compact, shared production graph index for read-only native Control > Graph. */
import {withCreativeReferenceContext} from './knowledge-retrieval.mjs';
export function controlGraphProjection(graph) {
  graph=withCreativeReferenceContext(graph);
  const src = s => s ? {path:s.path,locator:s.locator,sha256:s.sha256} : undefined;
  const coverage = graph.coverage || {};
  return {
    schema:graph.schema,commit:graph.commit,
    coverage:Object.fromEntries(['actual','bookLinks','conceptCoverage','distinctCatalogueBlobs','edgeCount','gaps','sourceDocumentCount','sourceReferenceCount','studyIndividual','studySynthesisOnly','unverifiedCatalogueLinks'].map(k=>[k,coverage[k]])),
    books:(graph.books||[]).map(b=>({id:b.id,block:b.block,lesson:b.lesson})),
    nodes:(graph.nodes||[]).map(n=>({id:n.id,type:n.type,title:n.title,number:n.number,act:n.act,state:n.state,source:src(n.source),status:n.status})),
    edges:(graph.edges||[]).map(e=>({from:e.from,to:e.to,type:e.type,status:e.status})),
    sources:Object.fromEntries(Object.entries(graph.sources||{}).map(([k,s])=>[k,{sha256:s.sha256,url:s.url}]))
  };
}
/** Lossless dictionary packing of the already-public projection. Decode only when Graph opens. */
export function packControlGraph(projected){
 const dict=[],indexes=new Map(),none=65535,absent=65534;
 const intern=value=>{if(value===undefined)return none;if(!indexes.has(value)){if(dict.length>=absent)throw Error('Graph dictionary exceeds compact format');indexes.set(value,dict.length);dict.push(value)}return indexes.get(value)};
 const fields=['id','type','title','number','act','state','status'];
 const nodes=projected.nodes.map(n=>[...fields.map(k=>intern(n[k])),...(n.source?[intern(n.source.path),intern(n.source.locator),intern(n.source.sha256)]:[absent,absent,absent])]);
 const edges=projected.edges.map(e=>['from','to','type','status'].map(k=>intern(e[k])));
 const sources=Object.entries(projected.sources).map(([k,v])=>[intern(k),intern(v.sha256),intern(v.url)]);
 // Sort interned strings for better prefix compression; remap indices, never row order or values.
 const order=dict.map((value,i)=>({value,i})).sort((a,b)=>Number(typeof a.value==='string')-Number(typeof b.value==='string')||(typeof a.value==='string'?(a.value<b.value?-1:a.value>b.value?1:0):a.i-b.i)),remap=new Map(order.map((v,i)=>[v.i,i]));dict.splice(0,dict.length,...order.map(x=>x.value));for(const rows of [nodes,edges,sources])for(const row of rows)for(let i=0;i<row.length;i++)if(row[i]!==none&&row[i]!==absent)row[i]=remap.get(row[i]);
 const width=Math.max(8,Math.ceil(Math.log2(dict.length+2))),mask=(1<<width)-1;
 const encode=rows=>{let bytes='',acc=0,bits=0;for(const row of rows)for(const n of row){acc=(acc<<width)|(n===none?mask:n===absent?mask-1:n);bits+=width;while(bits>=8){bits-=8;bytes+=String.fromCharCode((acc>>>bits)&255);}}if(bits)bytes+=String.fromCharCode((acc<<(8-bits))&255);return btoa(bytes)};
 // Front-code only consecutive string prefixes; dictionary indices and decoded values are identical.
 let previous='';const compact=dict.map(value=>{if(typeof value!=='string')return value;let n=0;while(n<previous.length&&previous[n]===value[n])n++;previous=value;return n>5?[n,value.slice(n)]:value;});
 return {schema:projected.schema,commit:projected.commit,coverage:projected.coverage,books:projected.books,width,prefixes:true,nodes:encode(nodes),edges:encode(edges),sources:encode(sources),dict:compact};
}
export function unpackControlGraph(packed){
 let previous='';const dict=packed.prefixes?packed.dict.map(value=>{if(Array.isArray(value)){const [n,s]=value;if(value.length!==2||!Number.isInteger(n)||n<0||n>previous.length||typeof s!=='string')throw Error('Malformed graph prefix');value=previous.slice(0,n)+s;}if(typeof value==='string')previous=value;return value;}):packed.dict;
 const get=i=>i===65535?undefined:dict[i];
 const fields=['id','type','title','number','act','state','status'];
 const decode=(keys,row)=>Object.fromEntries(keys.map((k,i)=>[k,get(row[i])]).filter(([,v])=>v!==undefined));
 const width=packed.width??16,mask=(1<<width)-1;
 if(!Number.isInteger(width)||width<8||width>16||packed.dict.length>mask-1)throw Error('Malformed graph dictionary');
 const rows=(str,columns)=>{const b=atob(str),out=[];let acc=0,bits=0,row=[];for(let i=0;i<b.length;i++){acc=(acc<<8)|b.charCodeAt(i);bits+=8;while(bits>=width){bits-=width;const x=(acc>>>bits)&mask;row.push(x===mask?65535:x===mask-1?65534:x);if(row.length===columns){out.push(row);row=[];}}}if(row.length||(bits&&(acc&((1<<bits)-1))))throw Error('Malformed graph data');return out};
 return {schema:packed.schema,commit:packed.commit,coverage:packed.coverage,books:packed.books,
  nodes:rows(packed.nodes,10).map(n=>({...decode(fields,n),...(n[7]===65534?{}:{source:decode(['path','locator','sha256'],n.slice(7))})})),
  edges:rows(packed.edges,4).map(e=>decode(['from','to','type','status'],e)),
  sources:Object.fromEntries(rows(packed.sources,3).map(([k,h,u])=>[get(k),decode(['sha256','url'],[h,u])]))};
}
export const controlGraphStyles = `
.pp-graph{color:var(--text,#eeedf2);background:var(--bg,#111113);min-width:0;font-size:14px;line-height:1.45}
.pp-graph *{box-sizing:border-box}
.pp-graph h2,.pp-graph h3{margin:0 0 8px;color:var(--text,#eeedf2)}
.pp-graph p{margin:8px 0;color:var(--dim,#aba8b3)}
.pp-graph .ppg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:8px}
.pp-graph .ppg-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:6px;margin:12px 0}
.pp-graph .ppg-card,.pp-graph .ppg-metric{border:1px solid var(--line,#44444a);border-radius:8px;padding:10px;background:var(--panel,#1b1b1e);overflow-wrap:anywhere}
.pp-graph .ppg-metric strong{font-size:18px;display:block;color:var(--highlight,#d9ccef)}
.pp-graph .ppg-tabs,.pp-graph .ppg-controls,.pp-graph .ppg-links{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0}
.pp-graph button,.pp-graph input,.pp-graph select{font:inherit;color:var(--text,#eeedf2);border:1px solid var(--line,#44444a);border-radius:6px;background:var(--surface,#242427);padding:6px 9px;min-width:0;max-width:100%}
.pp-graph button{cursor:pointer;text-align:left;overflow-wrap:anywhere}
.pp-graph button:hover,.pp-graph button[aria-selected="true"],.pp-graph button[aria-pressed="true"]{border-color:var(--accent,#b69bd9);color:var(--highlight,#d9ccef);background:var(--panel,#1b1b1e)}
.pp-graph button:focus-visible,.pp-graph input:focus-visible,.pp-graph select:focus-visible,.pp-graph a:focus-visible{outline:2px solid var(--accent,#b69bd9);outline-offset:2px}
.pp-graph input{flex:1 1 185px}
.pp-graph a{color:var(--highlight,#d9ccef);overflow-wrap:anywhere}
.pp-graph .ppg-scroll{max-height:23rem;overflow:auto;display:grid;gap:5px}
.pp-graph .ppg-node{display:block;width:100%;text-align:left}
.pp-graph .ppg-detail{margin-top:10px}
.pp-graph .ppg-flow{margin:12px 0}
.pp-graph .ppg-origin{border:1px solid var(--accent,#b69bd9);border-radius:8px;text-align:center;padding:10px;color:var(--highlight,#d9ccef);background:var(--surface,#242427);font-weight:600}
.pp-graph .ppg-stem{height:12px;border-left:2px solid var(--accent,#b69bd9);width:0;margin:auto}
.pp-graph .ppg-branches{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:7px}
.pp-graph .ppg-branch{border-top:2px solid var(--accent,#b69bd9);background:var(--panel,#1b1b1e);padding:8px;border-radius:5px}
.pp-graph .ppg-branch button{display:block;width:100%;margin:4px 0}
.pp-graph progress{width:100%;accent-color:var(--accent,#b69bd9)}
.pp-graph small{color:var(--dim,#aba8b3)}
.pp-graph .ppg-act{border-left:3px solid var(--accent,#b69bd9)}
.pp-graph .ppg-act[data-act="1"]{border-left-color:#72d6a3}
.pp-graph .ppg-act[data-act="2"]{border-left-color:#88bffa}
.pp-graph .ppg-act[data-act="3"]{border-left-color:#ffbe69}
.pp-graph .ppg-act[data-act="4"]{border-left-color:#d0a2ff}
`;

/** Stringifiable: all browser helpers are scoped inside this mount. No network/storage. */
export function mountControlGraph(root, graph, retrieve) {
  const doc=root.ownerDocument;
  const e=(tag,text,cls)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=String(text);if(cls)x.className=cls;return x};
  const append=(p,...items)=>{p.append(...items);return p};
  const button=(title,fn)=>{const b=e('button',title);b.type='button';b.addEventListener('click',fn);return b};
  const box=(cls='ppg-card')=>e('div',undefined,cls);
  const nodes=Array.isArray(graph?.nodes)?graph.nodes:[];
  const edges=Array.isArray(graph?.edges)?graph.edges:[];
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const count=graph?.coverage?.actual||{};
  const section=e('section',undefined,'pp-graph'), detail=box('ppg-card ppg-detail');
  const tabs=box('ppg-tabs'), pane=e('div');let selected='find',request=0;
  const title=n=>n?.title||n?.id||'Unknown resource';
  const source=(p,n)=>{
    const s=n?.source;
    if(!s?.path)return;
    const resolved=graph.sources?.[s.path];const url=resolved?.url;
    const prefix='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/'+graph.commit+'/';
    const path=e('small',s.path+(s.locator?' · '+s.locator:''));
    append(p,path);
    const decisionUrl='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/15187b16a40d029b64e9e7592577e8a7c2d7512d/docs/behavioral-design-storytelling-reference.md';
    const editorialUrl='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/7c0727ae35320faf0aa2da863009e8dc44ecfe57/docs/editorial-attention-reference.md';
    const optional=n.type==='optional-reference'&&((n.id==='optional-reference:behavioral-design-storytelling'&&s.path==='docs/behavioral-design-storytelling-reference.md'&&url===decisionUrl&&s.sha256==='80274c4492cadab80a1151eeed693214631443bf01da046f40a6ce5fef6ecb77')||(n.id==='optional-reference:editorial-attention'&&s.path==='docs/editorial-attention-reference.md'&&url===editorialUrl&&s.sha256==='c8799a63edc4791433ecb3a81a63705499f84bd9c1fb9d8299caf71ee6171971'));
    if(typeof url==='string'&&(optional||url.startsWith(prefix)&&graph.commit)&&resolved?.sha256&&s.sha256===resolved.sha256){
      const link=e('a','Open source');link.href=url;link.target='_blank';link.rel='noopener noreferrer';append(p,e('br'),link);
    }
  };
  function selectNode(n){
    if(!n)return;
    detail.replaceChildren(e('h3',title(n)),e('p',[n.type,n.state||n.status].filter(Boolean).join(' · ')));
    if(n.summary)append(detail,e('p',n.summary));
    if(n.type==='optional-reference')append(detail,e('p','Use selectively alongside source evidence and existing craft lessons. Not a required checklist, score or story change.'))
    if(Array.isArray(n.objectives)&&n.objectives.length){const list=e('ul');for(const objective of n.objectives)append(list,e('li',objective));append(detail,e('h3','Learning objectives'),list)}
    if(n.sourceScope)append(detail,e('p',n.sourceScope));
    if(n.practice)append(detail,e('p',Array.isArray(n.practice)?n.practice.join(' · '):String(n.practice)));
    source(detail,n);
    if(Array.isArray(n.reasons))for(const reason of n.reasons)append(detail,e('p',[reason.concept,reason.status,reason.reason].filter(Boolean).join(' · ')));
    const relations=edges.filter(x=>x.from===n.id||x.to===n.id);
    append(detail,e('h3','Relationships · '+relations.length));
    if(!relations.length)append(detail,e('p','No indexed relationships in this view.'));
    if(relations.length){
      // A focused, interactive relationship map. Each branch is a real indexed edge.
      const flow=box('ppg-flow'),branches=box('ppg-branches'),groups=new Map();
      append(flow,e('div',title(n),'ppg-origin'),box('ppg-stem'));
      flow.setAttribute('aria-label','Connected resources for '+title(n));
      for(const edge of relations){
        const target=byId.get(edge.from===n.id?edge.to:edge.from);
        if(!target)continue;
        const dir=edge.from===n.id?'outgoing':'incoming';
        const label=target.type+' · '+dir;
        if(!groups.has(label))groups.set(label,[]);
        groups.get(label).push({edge,target});
      }
      for(const [label,items] of groups){
        const branch=box('ppg-branch'),list=box('ppg-scroll');append(branch,e('strong',label+' · '+items.length));
        for(const {edge,target} of items)append(list,button(title(target)+' · '+edge.type+(edge.status?' · '+edge.status:''),()=>selectNode(target)));
        append(branch,list);append(branches,branch);
      }
      append(flow,branches);append(detail,flow);
    }
    detail.hidden=false;detail.scrollIntoView?.({block:"nearest",behavior:"instant"});
  }
  const nodeBtn=n=>{const b=button(title(n)+(n.type?' · '+n.type:''),()=>selectNode(n));b.className='ppg-node';return b};
  const metrics=box('ppg-metrics');
  for(const [label,val] of [['Lessons',count.lesson],['Skills',count.skill],['Studies',count.study],['Books',graph?.coverage?.bookLinks],['Concepts',count.concept],['Relationships',graph?.coverage?.edgeCount]])if(Number.isFinite(val))append(metrics,append(box('ppg-metric'),e('strong',val),e('small',label)));
  append(section,e('h2','Knowledge Graph'),e('p','Explore shared Learn resources, their relationships, and candidate craft references. Retrieved references are not proof of application to a story.'),metrics,tabs,pane,detail);
  const tabNames=[['find','Find knowledge'],['browse','Browse resources'],['books','24 Books / StoryMap'],['coverage','Coverage']];
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Knowledge Graph views');
  pane.setAttribute('role','tabpanel');
  const tabButtons=[];
  function concepts(){
    append(pane,e('h3','Explore concepts'));
    const list=box('ppg-grid');
    for(const n of nodes.filter(x=>x.type==='concept'))append(list,nodeBtn(n));
    append(pane,list);
  }
  function find(){
    const controls=box('ppg-controls'),input=e('input'),stage=e('select'),results=box();
    input.type='search';input.maxLength=600;input.placeholder='Describe a craft question…';input.setAttribute('aria-label','Craft question');
    stage.setAttribute('aria-label','Production stage');
    for(const name of ['Develop','Design','Make','Edit','Share']){const opt=e('option',name);opt.value=name;append(stage,opt)}
    const run=async()=>{
      const query=input.value.trim();if(!query){results.replaceChildren(e('p','Enter a craft question first.'));return}
      const id=++request;
      results.replaceChildren(e('p','Finding candidate references…'));
      try{
        if(typeof retrieve!=='function')throw new Error('Unavailable');
        const r=await retrieve({query,stage:stage.value});
        if(id!==request||selected!=='find')return;
        if(!r||r.commit!==graph.commit||!r.groups)throw new Error('Unverified response');
        results.replaceChildren(e('h3','Candidate references'),e('p','Retrieved for consideration only. Not applied to any story.'));
        let found=0;
        if(Array.isArray(r.concepts)&&r.concepts.length){append(results,e('h3','Matched concepts'));const matches=box('ppg-links');for(const c of r.concepts){const n=byId.get(c.id);if(n)append(matches,nodeBtn(n))}append(results,matches)}
        for(const [type,group] of Object.entries(r.groups))if(Array.isArray(group)&&group.length){
          found+=group.length;append(results,e('h3',type));
          for(const n of group)append(results,nodeBtn(n));
        }
        if(!found)append(results,e('p','No candidates returned for this question.'));
      }catch{if(id===request&&selected==='find')results.replaceChildren(e('p','Reference retrieval unavailable or could not be verified. Browse the shared graph instead.'))}
    };
    input.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();run()}});
    results.setAttribute('aria-live','polite');
    append(controls,input,stage,button('Find references',run));
    const examples=box('ppg-links');for(const [name,q,s] of [['Monologue','long monologue with subtext and emotional payoff','Develop'],['Character','character motivation under pressure','Develop'],['Visual','cinematic lighting composition','Design'],['Motion','motivated camera movement motion clip','Make'],['Sound','sound Foley ambience listening','Edit'],['Editing','editing rhythm hold or cut','Edit'],['Pitch','pitch audience promise','Share']])append(examples,button(name,()=>{input.value=q;stage.value=s;run()}));
    append(pane,controls,examples,results);
    concepts();
  }
  function browse(){
    const controls=box('ppg-controls'),query=e('input'),type=e('select'),list=box('ppg-scroll'),summary=e('p');
    query.type='search';query.placeholder='Search titles or resource IDs…';query.setAttribute('aria-label','Search graph resources');
    type.setAttribute('aria-label','Resource type');
    for(const name of ['All',...new Set(nodes.map(n=>n.type).filter(Boolean))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b))){const opt=e('option',name);opt.value=name;append(type,opt)}
    let page=0;
    const update=()=>{
      const term=query.value.trim().toLowerCase();
      const matched=nodes.filter(n=>(type.value==='All'||n.type===type.value)&&(!term||(title(n)+' '+n.id).toLowerCase().includes(term)));
      const limit=(page+1)*60;summary.textContent=matched.length+' resources · showing '+Math.min(limit,matched.length);
      list.replaceChildren(...matched.slice(0,limit).map(nodeBtn));
      if(limit<matched.length)append(list,button('Show more',()=>{page++;update()}));
      if(!matched.length)append(list,e('p','No matching resources.'));
    };
    const reset=()=>{page=0;update()};
    query.addEventListener('input',reset);type.addEventListener('change',reset);
    append(controls,query,type);append(pane,controls,summary,list);update();
  }
  function books(){
    append(pane,e('p','One learning link for each StoryMap block. These are curriculum links, not proof that a book has been published or applied.'));
    const groups=box('ppg-grid');
    for(let act=1;act<=4;act++){
      const card=box('ppg-card ppg-act');card.setAttribute('data-act',String(act));append(card,e('h3',['','Act I · Develop','Act II · Write','Act III · Create','Act IV · Finish'][act]));
      for(const b of (graph.books||[]).slice((act-1)*6,act*6)){
        const book=byId.get(b.id), lesson=byId.get(b.lesson);
        append(card,button(title(book||{id:b.id})+' · '+title(lesson||{id:b.lesson}),()=>selectNode(lesson||book)));
      }
      append(groups,card);
    }
    append(pane,groups);
  }
  function coverage(){
    const cov=graph.coverage||{};
    append(pane,e('h3','Source coverage'),e('p','Shared index at '+(graph.commit||'unverified revision')));
    for(const [key,label] of [['sourceDocumentCount','Source documents'],['sourceReferenceCount','Source references'],['distinctCatalogueBlobs','Distinct catalogue files'],['studyIndividual','Individual study reports'],['studySynthesisOnly','Synthesis-only study records'],['unverifiedCatalogueLinks','Unverified catalogue links']])if(Number.isFinite(cov[key]))append(pane,append(box(),e('strong',label),e('p',cov[key])));
    for(const [kind,label] of [['lesson','Learn lesson concept coverage'],['skill','Skill concept coverage'],['study','Study concept coverage']]){const covered=cov.conceptCoverage?.[kind],total=count[kind];if(Number.isFinite(covered)&&Number.isFinite(total)&&total>0){const bar=e('progress');bar.max=total;bar.value=covered;bar.setAttribute('aria-label',label);append(pane,append(box(),e('strong',label),e('p',covered+'/'+total),bar))}}
    append(pane,e('h3','Known gaps'));
    for(const gap of cov.gaps||[])append(pane,append(box(),e('strong',gap.title||gap.id),e('p',gap.reason)));
    if(!cov.gaps?.length)append(pane,e('p','No gap list supplied.'));
    append(pane,e('p','Coverage is indexed evidence, not proof that each reference has been used during film creation.'));
  }
  function show(key){
    selected=key;request++;detail.hidden=true;detail.replaceChildren();pane.replaceChildren();
    for(let i=0;i<tabButtons.length;i++){const active=tabNames[i][0]===key;tabButtons[i].setAttribute('aria-selected',String(active));tabButtons[i].tabIndex=active?0:-1}
    if(key==='find')find();else if(key==='browse')browse();else if(key==='books')books();else coverage();
  }
  for(let i=0;i<tabNames.length;i++){
    const [key,name]=tabNames[i];const b=button(name,()=>show(key));b.setAttribute('role','tab');
    b.addEventListener('keydown',ev=>{let next=i;if(ev.key==='ArrowRight')next=(i+1)%tabNames.length;else if(ev.key==='ArrowLeft')next=(i+tabNames.length-1)%tabNames.length;else if(ev.key==='Home')next=0;else if(ev.key==='End')next=tabNames.length-1;else return;ev.preventDefault();show(tabNames[next][0]);tabButtons[next].focus()});
    tabButtons.push(b);append(tabs,b);
  }
  root.replaceChildren(section);show('find');
  return ()=>{request++;section.remove()};
}


