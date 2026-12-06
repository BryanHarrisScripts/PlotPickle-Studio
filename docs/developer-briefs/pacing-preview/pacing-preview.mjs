// Original PlotPickle draft. Imported screenplay only; no writes, network, or generation.
export function createPacingPreview() {
  const pin = s => [s?.project?.id, s?.project?.sourceRevision, s?.project?.ppfSha256, s?.revision];
  const activePin = c => [c?.active?.projectId, c?.active?.sourceRevision, c?.active?.ppfSha256, c?.active?.studioRevision];
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  const hash = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))), x=>x.toString(16).padStart(2,'0')).join('');
  // A selected shot may be elsewhere than the saved project's opening address.
  function workspaceAddress(selected, fallback) {
    const valid = a => Number.isInteger(a?.block)&&a.block>=1&&a.block<=24&&
      Number.isInteger(a.miniBlock)&&a.miniBlock>=1&&a.miniBlock<=4;
    return [selected,fallback].find(valid) ?? null;
  }
  const wordCount = s => (s.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;
  const round = x => Math.round(x*10)/10;
  const pairs = {
    parallel: (a,b) => [Math.max(a[0],b[0]),Math.max(a[1],b[1])],
    sequential: (a,b) => [a[0]+b[0],a[1]+b[1]],
    unclear: (a,b) => [Math.max(a[0],b[0]),a[1]+b[1]],
  };
  // Conservative cues only. These label visible script instructions, not inferred audience emotion.
  function cues(row) {
    if(row.type !== 'action') return [];
    const rules = [
      ['Reveal', /\b(?:to reveal|revealing|reveals|is revealed)\b/i, 'Explicit reveal language'],
      ['Pause', /^(?:a (?:long |brief )?(?:beat|pause|silence)|silence|a moment of silence)[.!…]?$/i, 'Explicit standalone pause'],
    ];
    return rules.filter(([,re])=>re.test(row.text.trim())).map(([kind,,reason])=>({kind,reason,passageId:row.id}));
  }
  function duration(row) {
    const t=row.text.trim(), n=wordCount(t);
    if(row.type==='dialogue'&&n) return [n/3.2,n/2.15];
    if(row.type==='action'&&n) {
      if(cues(row).some(c=>c.kind==='Pause')) return [1,3];
      // Clause density is only a rough staging proxy. Do not read descriptions aloud.
      const clauses=t.split(/[.;!?]+(?:\s+|$)/).filter(x=>wordCount(x)).length;
      return [Math.max(1,clauses,0.10*n),Math.max(2.5,clauses*2,0.25*n)];
    }
    return null;
  }
  function estimate(rows, shots=[], targetSeconds=null) {
    if(targetSeconds!==null && (!Number.isFinite(targetSeconds)||targetSeconds<=0)) throw Error('Use a positive target in seconds.');
    const configTypes=new Set(['scene-heading','transition','character','parenthetical']);
    const beats=[], markers=[];
    let previous=null, unknownRows=0, missing=0, joinBarrier=false;
    for (const row of rows) {
      if (typeof row?.id!=='string'||typeof row.text!=='string'||!row.text.trim()) {
        missing++; joinBarrier=true; continue;
      }
      if(configTypes.has(row.type)) {
        if(row.type==='scene-heading'||row.type==='transition') joinBarrier=true;
        continue;
      }
      const range=duration(row);
      if(!range){unknownRows++;joinBarrier=true;continue;}
      const detected=cues(row);
      const opposite=previous && !previous.joined && previous.row.type!==row.type;
      let mode='separate';
      if(!joinBarrier&&opposite&&previous.row.sceneNumber===row.sceneNumber) {
        const action=row.type==='action'?row:previous.row;
        if (/^(?:while (?:speaking|talking|delivering)|as (?:he|she|they) (?:speaks?|talks?))\b/i.test(action.text.trim())) mode='parallel';
        else if (row.type==='action' && /^(?:after(?:ward|wards)?\b|then\b|once\b|only then\b)/i.test(action.text.trim())) mode='sequential';
        else if (!cues(action).length) mode='unclear';
      }
      const entry={row,range,detected};
      if(mode!=='separate'){
        previous.beat.range=pairs[mode](previous.beat.range,range);
        previous.beat.entries.push(entry);previous.beat.mode=mode;previous.joined=true;
      }else{
        const beat={entries:[entry],range,mode};
        beats.push(beat);previous={row,beat,joined:false};
      }
      joinBarrier=false;
    }
    let earliest=0,latest=0;
    for (const beat of beats) {
      let localEarly=earliest,localLate=latest;
      for (const {row,range,detected} of beat.entries) {
        const end=beat.mode==='unclear'?latest+beat.range[1]:localLate+range[1];
        for (const cue of detected) markers.push({...cue,sceneNumber:row.sceneNumber??null,windowSeconds:[round(localEarly),round(end)]});
        if(beat.mode==='sequential'){localEarly+=range[0];localLate+=range[1];}
      }
      earliest+=beat.range[0];latest+=beat.range[1];
    }
    const links=new Map();
    for(const s of shots) for(const id of (Array.isArray(s?.passageIds)?s.passageIds:[])) if(Number.isInteger(s?.address?.shot)&&s.address.shot>=1&&s.address.shot<=25){
      if(!links.has(id))links.set(id,new Set());
      links.get(id).add(s.address.shot);
    }
    const provisional=unknownRows>0||missing>0;
    const rangeSeconds=beats.length?[round(earliest),round(latest)]:null;
    return {status:!beats.length?'unavailable':provisional?'partial':'estimated',
      rangeSeconds,targetSeconds,targetComparison:!rangeSeconds||provisional||targetSeconds===null?null:
        rangeSeconds[0]>targetSeconds?'likely over':rangeSeconds[1]<targetSeconds?'likely under':'range spans target',
      measuredBeats:beats.length,unclearJoins:beats.filter(b=>b.mode==='unclear').length,
      unknownRows:unknownRows+missing,
      markers:markers.map(m=>({...m,shots:[...(links.get(m.passageId)||[])].sort((a,b)=>a-b)}))};
  }
  async function check({state,before,after,block,mini,targetSeconds=null}) {
    if(!Number.isInteger(block)||block<1||block>24||!Number.isInteger(mini)||mini<1||mini>4) throw Error('Select one valid Mini-Block.');
    const current=pin(state), [projectId,revision,sha,studioRevision]=current;
    if(!projectId||!Number.isInteger(revision)||!Number.isInteger(studioRevision)||!/^[a-f0-9]{64}$/.test(sha||'')||
      before?.schema!=='plotpickle.continue-checkpoint.v1'||after?.schema!==before.schema||
      !/^[a-f0-9]{64}$/.test(before.fingerprint||'')||before.fingerprint!==after.fingerprint||
      !same(current,activePin(before))||!same(current,activePin(after))) throw Error('The saved source or Studio state changed. Refresh and retry.');
    if(typeof state.sourceDocument!=='string'||await hash(state.sourceDocument)!==sha)throw Error('Exact saved source could not be verified.');
    const ppf=JSON.parse(state.sourceDocument);
    if(ppf.id!==projectId||ppf.revision!==revision)throw Error('The source belongs to a different project or revision.');
    const source=ppf.sourceEvidence?.screenplay;
    const all=Array.isArray(source?.passages)?source.passages:[];
    const used=new Set(),duplicates=new Set();
    for(const row of all){if(used.has(row?.id))duplicates.add(row.id);used.add(row?.id);}
    const rows=all.filter(x=>x?.blockNumber===block&&x?.miniBlockNumber===mini);
    const valid=rows.filter(x=>!duplicates.has(x?.id));
    const shots=(Array.isArray(state.shots)?state.shots:[]).filter(s=>s?.address?.block===block&&s.address.miniBlock===mini);
    const result=estimate(valid,shots,targetSeconds);
    const mappingIncomplete=all.some(x=>!Number.isInteger(x?.blockNumber)||x.blockNumber<1||x.blockNumber>24||
      !Number.isInteger(x?.miniBlockNumber)||x.miniBlockNumber<1||x.miniBlockNumber>4);
    if(source?.passagesTruncated===true||rows.length!==valid.length||mappingIncomplete){
      if(result.rangeSeconds) result.status='partial';
      result.targetComparison=null;
      result.coverageWarning='Source is truncated or has incomplete or ambiguous passage mapping.';
    }
    return {...result,block,mini,sourceRevision:revision};
  }
  function mount(parent, visibleState, block, mini, read, current) {
    const add=(p,tag,label)=>{const x=document.createElement(tag);if(label)x.textContent=label;p.append(x);return x;};
    const details=add(parent,'details'); details.className='outlineHandoff';
    add(details,'summary','Pacing Preview · Block '+block+' / Mini '+mini);
    add(details,'p','Read-only screenplay estimate. Not saved cut timing or Structural Score.');
    const label=add(details,'label','Optional planning target (seconds) ');
    const input=add(label,'input'); input.type='number';input.min='0.1';input.step='any';
    const btn=add(details,'button','Estimate pacing');btn.type='button';
    const status=add(details,'p');status.setAttribute('role','status');
    const output=add(details,'div');
    btn.addEventListener('click', async()=>{
      btn.disabled=true;output.replaceChildren();status.textContent='Reading the saved source…';
      try {
        const before=await read('studio_get_version_checkpoint'), state=await read('studio_get_state'),
          after=await read('studio_get_version_checkpoint');
        if(!same(pin(state),pin(visibleState))||!same(pin(state),pin(current())))throw Error('The selected story changed. Refresh and retry.');
        const result=await check({state,before,after,block,mini,targetSeconds:input.value===''?null:input.valueAsNumber});
        if(!details.isConnected||!same(pin(state),pin(current())))return;
        if(!result.rangeSeconds){status.textContent='No usable screenplay timing evidence in this Mini-Block.';return;}
        status.textContent=(result.status==='partial'?'Partial estimate: ':'Estimated: ')+result.rangeSeconds.join('–')+' s · source r'+result.sourceRevision;
        if(result.targetSeconds!==null)add(output,'p','Target: '+result.targetSeconds+' s'+(result.targetComparison?' · '+result.targetComparison:' · comparison unavailable'));
        if(result.coverageWarning)add(output,'p',result.coverageWarning);
        add(output,'p',result.measuredBeats+' timed groups · '+result.unclearJoins+' uncertain overlaps · '+result.unknownRows+' untimed passages');
        if(!result.markers.length)add(output,'p','No key moments with explicit cues.');
        else {
          const ruler=add(output,'div');
          ruler.setAttribute('aria-hidden','true');
          Object.assign(ruler.style,{position:'relative',height:'1.25rem',background:'var(--surface-2, #352b47)',borderRadius:'.35rem'});
          for(const m of result.markers){
            const tick=add(ruler,'span');
            const [low,high]=m.windowSeconds.map(x=>100*x/result.rangeSeconds[1]);
            Object.assign(tick.style,{position:'absolute',left:low+'%',width:Math.max(0,high-low)+'%',minWidth:'2px',height:'100%',background:'#bc9bec',opacity:'.7',borderRadius:'.25rem'});
          }
          const list=add(output,'ol');
          for(const m of result.markers)add(list,'li',m.kind+' · '+m.windowSeconds.join('–')+' s · '+m.passageId+
            (m.sceneNumber!==null?' · scene '+m.sceneNumber:'')+(m.shots.length?' · shot '+m.shots.join(', '):'')+' · '+m.reason);
        }
      }catch(e){status.textContent='Pacing unavailable: '+e.message;}
      finally{btn.disabled=false;}
    });
  }
  return {estimate,check,mount,workspaceAddress};
}
export const pacingPreviewScript='const pacingPreview = ('+createPacingPreview.toString()+')();';
