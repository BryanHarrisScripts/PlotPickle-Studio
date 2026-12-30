// Data-free renderer: only the original craft lane and outbound references are distributed.
export function screenplayScoreboardModel(rows, options={}){
 const ranks=Object.fromEntries(rows.map(r=>[r.title,1+rows.filter(x=>x.craft>r.craft).length]));
 const q=String(options.query||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
 const shown=rows.filter(r=>(!q||r.title.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().includes(q))&&(!options.year||String(r.year)===options.year));
 const sort=options.sort||'craft', direction=options.direction==='asc'?1:-1;
 shown.sort((a,b)=>direction*(sort==='title'?a.title.localeCompare(b.title):a[sort]-b[sort])||a.title.localeCompare(b.title));
 return {shown,ranks,top:rows.filter(r=>ranks[r.title]<=25).length,mean:rows.reduce((sum,r)=>sum+r.craft,0)/rows.length};
}
export function mountScreenplayScoreboard(root,rows,model){
 if(!root||root.querySelector('[data-pp-scoreboard-mounted]'))return;
 const doc=root.ownerDocument,el=(tag,txt)=>{const e=doc.createElement(tag);if(txt!==undefined)e.textContent=String(txt);return e;};
 const wrap=el('details');wrap.dataset.ppScoreboardMounted='true';wrap.className='card';wrap.style.cssText='min-width:0;max-width:100%;box-sizing:border-box';const lesson=root.closest?.('#lessonContent');if(lesson)lesson.style.minWidth='0';
 wrap.append(el('summary','Expanded screenplay scoreboard'),el('p','PlotPickle’s 84 independently scored screenplay studies, with direct links to external film information. Our scores measure screenplay craft, not the finished movie. External ratings, grosses and streaming figures are not copied or ranked here. New-study reception links are not verified; the 2003 Nice Guys draft is not the 2016 film. Source links open the publisher’s own page; missing links are explicitly unverified.'));
 const controls=el('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:12px;align-items:end;min-width:0;max-width:100%';
 const make=(label,tag,values=[])=>{const l=el('label',label+' '),c=el(tag);l.style.cssText='min-width:0;max-width:100%';c.style.cssText='min-width:0;max-width:100%;box-sizing:border-box';c.setAttribute('aria-label',label);if(tag==='select')for(const [v,t] of values){const o=el('option',t);o.value=v;c.append(o)}l.append(c);controls.append(l);return c};
 const query=make('Title','input');query.type='search';query.placeholder='Filter titles';
 const year=make('Film year / draft year','select',[['','All'],...[...new Set(rows.map(r=>r.year))].sort((a,b)=>b-a).map(y=>[y,y])]);
 const sort=make('Sort','select',[['craft','Craft score'],['title','Title'],['year','Film year / draft year']]);
 const direction=make('Order','select',[['desc','High to low / Z–A'],['asc','Low to high / A–Z']]);
 const status=el('p');status.setAttribute('aria-live','polite');
 const scroller=el('div');scroller.style.cssText='overflow-x:auto;min-width:0;width:100%;max-width:100%;box-sizing:border-box;border:1px solid #44444a';scroller.tabIndex=0;scroller.setAttribute('aria-label','Screenplay scoreboard table; scroll horizontally');
 const chart=el('figure');chart.style.cssText='min-width:0;max-width:100%;margin:12px 0';
 const csv=el('details'),csvTxt=el('textarea');csvTxt.readOnly=true;csvTxt.rows=5;csvTxt.style.cssText='width:100%;box-sizing:border-box';csvTxt.setAttribute('aria-label','CSV export of displayed PlotPickle scores and links');csv.append(el('summary','Export displayed rows (select and copy CSV)'),el('p','Own scores and links only. Nothing is sent.'),csvTxt);
 wrap.append(controls,status,chart,scroller,csv,el('p','Learning exercise: choose a screenplay and consult its linked film page separately. Identify one strength or weakness in the screenplay and a different production or audience explanation. What evidence would test your explanation? Do not adjust the screenplay score to match reception. Neither box office nor streaming reach establishes profitability or artistic worth.'));
 const link=(label,url)=>{if(!/^https:\/\/(?:www\.)?(?:rottentomatoes\.com|boxofficemojo\.com|metacritic\.com|netflix\.com|about\.netflix\.com|github\.com)\//i.test(url||''))return el('span','Not verified');const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
 const fmt=n=>n.toFixed(2);
 function render(){
  const state=model(rows,{query:query.value,year:year.value,sort:sort.value,direction:direction.value});
  status.textContent=state.shown.length+' of '+rows.length+' studied screenplays. Cohort mean '+fmt(state.mean)+'/100; top 25 competition ranks include '+state.top+' titles with ties. Global craft rank is not recalculated by filters.';
  chart.replaceChildren(el('figcaption','PlotPickle craft score distribution (displayed titles; original scores only)'));
  for(const [lo,hi] of [[0,79.99],[80,84.99],[85,89.99],[90,94.99],[95,100]]){const count=state.shown.filter(r=>r.craft>=lo&&r.craft<=hi).length;const row=el('div');row.style.cssText='display:grid;grid-template-columns:80px minmax(0,1fr) 28px;align-items:center;gap:8px;margin:5px 0';const bar=el('div');bar.style.cssText='height:10px;background:#b69bd9;border-radius:3px;width:'+(state.shown.length?100*count/state.shown.length:0)+'%';bar.setAttribute('aria-hidden','true');row.append(el('span',lo+'–'+hi),bar,el('span',count));chart.append(row)}
  const table=el('table');table.style.cssText='border-collapse:collapse;min-width:720px;width:100%;font-size:.9em';table.append(el('caption','Original craft scores and external source references'));
  const head=el('thead'),tr=el('tr');for(const v of ['Title / film or draft year','PlotPickle score /100','Rank','PlotPickle study','Rotten Tomatoes','Box Office Mojo','Streaming source']){const th=el('th',v);th.scope='col';th.style.cssText='padding:8px;text-align:left;border-bottom:1px solid #44444a';tr.append(th)}head.append(tr);table.append(head);const body=el('tbody');
  for(const r of state.shown){const row=el('tr'),title=el('th',r.title);title.scope='row';title.append(el('br'),el('small',r.year));row.append(title,el('td',fmt(r.craft)),el('td','#'+state.ranks[r.title]));for(const [label,url] of [['Read study',r.craftSource],['View film',r.rtLink],['View gross',r.grossLink],['View report',r.streamLink]]){const td=el('td');td.append(link(label,url));row.append(td)}for(const td of row.children)td.style.cssText='padding:7px;text-align:left;vertical-align:top;border-bottom:1px solid #44444a';body.append(row)}
  table.append(body);scroller.replaceChildren(table);
  const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
  csvTxt.value=[['Title','Film or draft year','PlotPickle craft score','Rank','Study','Rotten Tomatoes link','Box Office Mojo link','Streaming link'],...state.shown.map(r=>[r.title,r.year,fmt(r.craft),state.ranks[r.title],r.craftSource,r.rtLink,r.grossLink,r.streamLink])].map(r=>r.map(quote).join(',')).join('\n');
 }
 for(const c of [query,year,sort,direction])c.addEventListener(c===query?'input':'change',render);root.prepend(wrap);render();
}
