// SPDX-License-Identifier: AGPL-3.0-or-later
// Read-only adapter for the original PlotPickle structural score. No model, API, or story writes.
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { calculatePlotPickleScore, plotPickleScorePercent } from './plotpickle-score-v1-engine.mjs';

const boolRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const bounded = (x,lower,upper) => Number.isSafeInteger(x) && x >= lower && x <= upper;
const maxBytes = 36 * 1024 * 1024;
const stages = ['storyboard','build','plan'];
const invariant = (ok,message) => { if(!ok) throw new Error(message); };
const clean = text => typeof text==='string' ? text.normalize('NFKC').replace(/\s+/gu,' ').trim() : '';
const order = (block,mini) => (block-1)*4+mini;
const same = (a,b) => a.every((x,i)=>x===b[i]);

function checkpoint(value) {
  const a=value?.active;
  invariant(value?.schema==='plotpickle.continue-checkpoint.v1'&&boolRecord(a)&&
    typeof a.projectId==='string'&&a.projectId.length>0&&
    bounded(a.sourceRevision,0,Number.MAX_SAFE_INTEGER)&&bounded(a.studioRevision,0,Number.MAX_SAFE_INTEGER)&&
    typeof a.ppfSha256==='string'&&/^[a-f0-9]{64}$/.test(a.ppfSha256), 'No verified active Studio checkpoint.');
  return [a.projectId,a.sourceRevision,a.ppfSha256,a.studioRevision];
}

function structureAdapter(structure) {
  if(!Array.isArray(structure?.blocks) || structure.blocks.length!==24)return { blocks:[] };
  const blocks=[];
  for(const b of structure.blocks) {
    if(!bounded(b?.number,1,24)||!Array.isArray(b.miniBlocks)||b.miniBlocks.length!==4)return { blocks:[] };
    const miniBlocks=[];
    for(const m of b.miniBlocks) {
      if(!bounded(m?.ordinal,1,4)||m.number!==order(b.number,m.ordinal)||!stages.every(k=>typeof m?.stages?.[k]?.content==='string'))return { blocks:[] };
      miniBlocks.push({number:m.number,ordinal:m.ordinal,stages:Object.fromEntries(stages.map(k=>[k,{content:m.stages[k].content}]))});
    }
    if(new Set(miniBlocks.map(m=>m.ordinal)).size!==4)return { blocks:[] };
    blocks.push({number:b.number,miniBlocks});
  }
  return new Set(blocks.map(b=>b.number)).size===24 ? {blocks} : {blocks:[]};
}

export function scoreSavedStudio({before,state,after,projectId}) {
  const [id,sourceRevision,sha256,studioRevision]=checkpoint(before);
  invariant(typeof projectId==='string'&&projectId===id,'Select the requested active saved Studio story before scoring.');
  invariant(same(checkpoint(after),[id,sourceRevision,sha256,studioRevision]),'Studio changed while reading the saved source. Restart with fresh checkpoints.');
  const p=state?.project, raw=state?.sourceDocument;
  invariant(typeof raw==='string'&&same([p?.id,p?.sourceRevision,p?.ppfSha256,state?.revision],[id,sourceRevision,sha256,studioRevision]),'Saved Studio state does not match the checkpoints.');
  invariant(Buffer.byteLength(raw)<=maxBytes&&createHash('sha256').update(raw,'utf8').digest('hex')===sha256,'Exact saved source bytes are unavailable or changed.');
  let doc;
  try { doc=JSON.parse(raw); } catch { throw Error('Saved source is not a readable PPF document.'); }
  invariant(doc?.id===id&&doc?.revision===sourceRevision,'The saved PPF identity does not match the checkpoint.');

  const screenplay=doc?.sourceEvidence?.screenplay;
  const rows=Array.isArray(screenplay?.passages)?screenplay.passages:[];
  const imported=rows.length>0||screenplay?.passagesTruncated===true||
    (Number.isSafeInteger(screenplay?.totalPassageCount)&&screenplay.totalPassageCount>0);
  const ids=new Map();
  rows.forEach(p=>{if(typeof p?.id==='string'&&p.id.trim())ids.set(p.id,(ids.get(p.id)??0)+1);});
  // Do not let the legacy clamp assign an unmapped or corrupt passage to a real address.
  const passages=rows.filter(p=>boolRecord(p)&&typeof p.id==='string'&&ids.get(p.id)===1&&
    clean(p.text)&&typeof p.type==='string'&&bounded(p.blockNumber,1,24)&&bounded(p.miniBlockNumber,1,4));
  const excluded=rows.length-passages.length;
  const truncated=screenplay?.passagesTruncated===true||
    (Number.isSafeInteger(screenplay?.totalPassageCount)&&screenplay.totalPassageCount>rows.length);
  const additionalReview=Array.isArray(screenplay?.projectionReviews)&&screenplay.projectionReviews.some(x=>x?.state==='needs-review');
  const reviewed=screenplay?.analysisStatus==='reviewed';
  const importStatus=reviewed?'reviewed':screenplay?.analysisStatus==='suggested'?'suggested':'none';
  const structure=imported?{blocks:[]}:structureAdapter(doc.structure);
  const score=calculatePlotPickleScore({structure,sourceEvidence:{screenplay:imported?{passages,analysisStatus:importStatus}:null}});
  const attention=[];
  if(imported&&excluded) attention.push('Unmapped, empty, malformed or ambiguous duplicate-ID passages were excluded; none were assigned to a different Block.');
  if(imported&&truncated) attention.push('The saved screenplay evidence is truncated. The score only describes the available source.');
  if(imported&&additionalReview) attention.push('The saved mapping has pending Block reviews.');
  if(imported&&!reviewed) attention.push('The saved imported mapping is not marked reviewed.');
  if(score.evidence.populatedUnits<8) attention.push('Fewer than eight populated Mini-Blocks: no headline score.');
  else if(score.metrics.coverage<0.60) attention.push('Less than 60% of the 96 Mini-Blocks are represented.');
  // Unknown evidence can weaken the rating state; it never substitutes a zero
  // measurement for a creator’s completion or a missing artistic judgment.
  const ratingState=score.ratingState==='rated'&&imported&&(excluded||truncated||additionalReview)?'provisional':score.ratingState;

  const footprint=new Map();
  function keep(block,mini,passageId) {
    const number=order(block,mini);
    const row=footprint.get(number)??{block,mini,number,passageCount:0,passageIds:[]};
    if(passageId){row.passageCount++;if(row.passageIds.length<4)row.passageIds.push(passageId);}
    footprint.set(number,row);
  }
  if(imported)passages.forEach(p=>keep(p.blockNumber,p.miniBlockNumber,p.id));
  else for(const b of structure.blocks)for(const m of b.miniBlocks) {
    const chosen=stages.find(k=>m.stages[k].content.trim());
    if(chosen&&clean(m.stages[chosen].content))keep(b.number,m.ordinal);
  }
  const representedBlocks=new Set([...footprint.values()].map(r=>r.block));
  return {
    schema:'plotpickle.structural-score-report.v1',
    project:{id,sourceRevision,sha256,studioRevision},
    calculation:'PlotPickle Structural Score v1 (legacy geometric mean)',
    structuralScore:{...score,ratingState,metricsPercent:Object.fromEntries(Object.entries(score.metrics).map(([k,v])=>[k,plotPickleScorePercent(v)]))},
    mapping:{source:imported?'saved-screenplay':structure.blocks.length?'saved-native-structure':'none',
      mappedPassages:passages.length,excludedPassages:excluded,truncated:!!truncated,
      representedMiniBlocks:[...footprint.values()].sort((a,b)=>a.number-b.number),
      blocksWithoutRepresentedEvidence:Array.from({length:24},(_,i)=>i+1).filter(n=>!representedBlocks.has(n))},
    attention,
    interpretation:'A deterministic structural diagnostic, not Story Completion, artistic quality, or a verdict. Repetition and load are text-based signals, not creative mistakes.',
    projectMutated:false,timelineMutated:false,
  };
}

function readRecord(path) {
  invariant(typeof path==='string'&&path&&statSync(path).size<=maxBytes,'Missing or oversized local test input.');
  return JSON.parse(readFileSync(path,'utf8'));
}

function main(args) {
  const values={};
  invariant(args.length===8,'Use --before FILE --state FILE --after FILE --project-id ID.');
  for(let i=0;i<args.length;i+=2){
    const key=args[i];
    invariant(['--before','--state','--after','--project-id'].includes(key)&&!Object.hasOwn(values,key),'Unexpected or repeated option.');
    values[key]=args[i+1];
  }
  const report=scoreSavedStudio({
    before:readRecord(values['--before']),state:readRecord(values['--state']),
    after:readRecord(values['--after']),projectId:values['--project-id'],
  });
  console.log(JSON.stringify(report,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {main(process.argv.slice(2));} catch(e) {
    const msg=e?.code||e instanceof SyntaxError ? 'Could not read the local checkpoint or saved-state JSON.' : e.message;
    console.error('BLOCKED: '+msg);process.exitCode=1;
  }
}
