import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync,writeFileSync,mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { calculatePlotPickleScore } from './plotpickle-score-v1-engine.mjs';
import { scoreSavedStudio } from './studio-structural-score.mjs';

const keys=['storyboard','build','plan'];
const rawLegacy=readFileSync(new URL('../references/legacy-plotpickle-score-v1.ts',import.meta.url),'utf8');
const legacyGitHash=createHash('sha1').update('blob '+Buffer.byteLength(rawLegacy)+'\0').update(rawLegacy).digest('hex');
assert.equal(legacyGitHash,'66739bc129c8d379bbc40e113490f6da4efcf088');
const imports='const MINI_BLOCKS_PER_BLOCK=4,STORY_BLOCK_COUNT=24,STORY_MINI_BLOCK_COUNT=96;\n';
const legacy=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(imports+rawLegacy.slice(rawLegacy.indexOf('export const PLOTPICKLE_SCORE_VERSION')))).toString('base64'));
const draft=id=> 'character'+id+' enters'+id+' observes'+id+' pauses'+id+' chooses'+id+' reveals'+id+' departs'+id;
const passage=(block,mini,i)=>({id:'p'+i,blockNumber:block,miniBlockNumber:mini,type:'action',text:draft(i)});
const sequential=n=>Array.from({length:n},(_,i)=>passage(Math.floor(i/4)+1,i%4+1,i+1));
const balanced=[[1,1],[2,2],[7,3],[8,4],[13,1],[14,2],[19,3],[20,4]].map(([b,m],i)=>passage(b,m,i+1));
const mapped=(passages,extra={})=>({sourceEvidence:{screenplay:{passages,analysisStatus:'reviewed',...extra}}});
function fixture(doc) {
  const saved={id:'synthetic-score',revision:5,...doc};
  const raw=JSON.stringify(saved,null,2);
  const digest=createHash('sha256').update(raw).digest('hex');
  const active={projectId:'synthetic-score',sourceRevision:5,ppfSha256:digest,studioRevision:12};
  const pin={schema:'plotpickle.continue-checkpoint.v1',active};
  return {projectId:'synthetic-score',before:pin,after:structuredClone(pin),state:{project:{id:active.projectId,sourceRevision:5,ppfSha256:digest},revision:12,sourceDocument:raw}};
}
function native() {
  return {blocks:Array.from({length:24},(_,j)=>({number:j+1,miniBlocks:Array.from({length:4},(_,i)=>({
    number:j*4+i+1,ordinal:i+1,stages:Object.fromEntries(keys.map(k=>[k,{content:''}]))
  }))}))};
}
const run=doc=>scoreSavedStudio(fixture(doc));

test('portable engine matches exact original blob for sparse, balanced, repeated, overloaded, import and native cases',()=>{
  const repeat=balanced.map(p=>({...p,text:'The same exact text appears over and over again.'}));
  const load=sequential(60);load[26].text=draft(27).repeat(60);
  const plans=native();plans.blocks[0].miniBlocks[0].stages.plan.content='original plan';
  for(const [passages,analysisStatus] of [[[], 'none'],[sequential(7),'reviewed'],[balanced,'reviewed'],[repeat,'suggested'],[load,'reviewed'],[sequential(96),'reviewed']]){
    const input={structure:plans,sourceEvidence:{screenplay:{passages,analysisStatus}}};
    assert.deepEqual(calculatePlotPickleScore(input),legacy.calculatePlotPickleScore(input));
  }
});
test('balanced fixture is 61, with exact V1 factors, no story writes, and no completion value',()=>{
  const f=fixture(mapped(balanced)),original=structuredClone(f);
  const out=scoreSavedStudio(f);
  assert.equal(out.structuralScore.score,61);
  assert.equal(out.structuralScore.ratingState,'provisional');
  assert.deepEqual(out.structuralScore.metrics,{alignment:1,verbosity:0,erosion:0,progression:1,coverage:8/96});
  assert.equal(out.mapping.representedMiniBlocks.length,8);
  assert.equal(out.mapping.representedMiniBlocks[0].passageIds[0],'p1');
  assert.equal(out.projectMutated,false);assert.equal(out.timelineMutated,false);
  assert(!Object.hasOwn(out,'storyCompletion'));
  assert.deepEqual(f,original);
});
test('7 vs 8 units: insufficient evidence is NR, not zero',()=>{
  const nr=run(mapped(balanced.slice(0,7))).structuralScore;
  assert.equal(nr.score,null);assert.equal(nr.displayScore,'NR');assert.equal(nr.ratingState,'unrated');
  assert.equal(run(mapped(balanced)).structuralScore.ratingState,'provisional');
});
test('57 vs 58 units and saved review status: rated threshold is explicit',()=>{
  assert.equal(run(mapped(sequential(57))).structuralScore.ratingState,'provisional');
  assert.equal(run(mapped(sequential(58))).structuralScore.ratingState,'rated');
  assert.equal(run(mapped(sequential(58),{analysisStatus:'suggested'})).structuralScore.ratingState,'provisional');
  assert.equal(run(mapped(sequential(58),{analysisStatus:undefined})).structuralScore.ratingState,'provisional');
});
test('duplicate text can yield a legitimate 0; excessive load is detected without invented dimensions',()=>{
  const repeated=balanced.map(p=>({...p,text:'A repeated passage can be an intentional motif.'}));
  const a=run(mapped(repeated)).structuralScore;
  assert.equal(a.score,0);assert.equal(a.displayScore,'0');assert.equal(a.metrics.verbosity,7/8);assert.equal(a.metrics.progression,0);
  const overloaded=sequential(10);overloaded[4].text=draft(5).repeat(70);
  assert(run(mapped(overloaded)).structuralScore.metrics.erosion>0.7);
});
test('unassigned and ambiguous passages never inflate coverage; truncation and pending review stay provisional',()=>{
  const rows=sequential(62);
  rows.push({...passage(25,0,100)}, {...passage(24,4,101),id:rows[0].id});
  const out=run(mapped(rows));
  assert.equal(out.mapping.excludedPassages,3);
  assert.equal(out.structuralScore.evidence.populatedUnits,61);
  assert.equal(out.structuralScore.ratingState,'provisional');
  assert.equal(run(mapped(sequential(58),{passagesTruncated:true})).structuralScore.ratingState,'provisional');
  assert.equal(run(mapped(sequential(58),{projectionReviews:[{blockNumber:3,state:'needs-review'}]})).structuralScore.ratingState,'provisional');
});
test('canonical native evidence uses one downstream stage and is never used to cover rejected imports',()=>{
  const structure=native();
  for(const p of balanced){
    const s=structure.blocks[p.blockNumber-1].miniBlocks[p.miniBlockNumber-1].stages;
    s.plan.content='this repeated plan would fabricate redundancy if counted in addition';
    s.storyboard.content=p.text;
  }
  const out=run({structure});
  assert.equal(out.structuralScore.score,61);
  assert.equal(out.structuralScore.evidence.basis,'native-structure');
  const a=run({...mapped([{...balanced[0],blockNumber:null}]),structure});
  assert.equal(a.mapping.source,'saved-screenplay');assert.equal(a.structuralScore.score,null);
  assert.equal(run({structure:{blocks:structure.blocks.slice(1)}}).structuralScore.score,null);
});
test('rejects a changed checkpoint, wrong selected story, tampered raw bytes and mismatched PPF identity',()=>{
  const sample=fixture(mapped(balanced));
  assert.throws(()=>scoreSavedStudio({...sample,after:{...sample.after,active:{...sample.after.active,studioRevision:13}}}),/changed/);
  assert.throws(()=>scoreSavedStudio({...sample,projectId:'other'}),/Select/);
  assert.throws(()=>scoreSavedStudio({...sample,state:{...sample.state,sourceDocument:sample.state.sourceDocument+' '}}),/bytes/);
  assert.throws(()=>scoreSavedStudio(fixture({...mapped(balanced),revision:6})),/identity/);
});
test('CLI executes on exact fixture and reports BLOCKED on stale state',()=>{
  const f=fixture(mapped(balanced)),dir=mkdtempSync(resolve(tmpdir(),'structural-score-qa-'));
  try{
    for(const key of ['before','state','after'])writeFileSync(resolve(dir,key+'.json'),JSON.stringify(f[key]));
    const input=[fileURLToPath(new URL('./studio-structural-score.mjs',import.meta.url)),'--before',resolve(dir,'before.json'),'--state',resolve(dir,'state.json'),'--after',resolve(dir,'after.json'),'--project-id',f.projectId];
    const result=spawnSync(process.execPath,input,{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout).structuralScore.score,61);
    f.after.active.sourceRevision=4;writeFileSync(resolve(dir,'after.json'),JSON.stringify(f.after));
    const bad=spawnSync(process.execPath,input,{encoding:'utf8'});
    assert.equal(bad.status,1);assert.match(bad.stderr,/BLOCKED: Studio changed/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
