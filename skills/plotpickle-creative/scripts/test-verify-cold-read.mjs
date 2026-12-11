import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, writeFileSync,readFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

const scenario='[[PAGE 0]]\nFictional story\n[[PAGE 1]]\nThe old clock stops ticking.\n[[PAGE 2]]\nShe sees the battery lying beside it.';
const pin=createHash('sha256').update(scenario).digest('hex');
const note={page:1,quote:'The old clock stops ticking.',observation:'I wonder what interrupted it.',interpretation:'Productive suspense',disposition:'Protect'};
const script=fileURLToPath(new URL('./verify-cold-read.mjs',import.meta.url));
function run(notes, digest=pin, count='2'){
  const dir=mkdtempSync(join(tmpdir(),'plotpickle-cold-read-'));
  try{
    const source=join(dir,'draft.txt'), record=join(dir,'notes.json');
    writeFileSync(source,scenario,{mode:0o600});writeFileSync(record,JSON.stringify(notes),{mode:0o600});
    const r=spawnSync(process.execPath,[script,source,digest,count,record],{encoding:'utf8'});
    assert.equal(readFileSync(source,'utf8'),scenario);
    assert.equal(readFileSync(record,'utf8'),JSON.stringify(notes));
    return r;
  } finally {rmSync(dir,{recursive:true,force:true});}
}
test('returns exact page verification without screenplay text, grade or writes',()=>{
  const r=run([note]); assert.equal(r.status,0,r.stderr);
  const result=JSON.parse(r.stdout);
  assert.deepEqual([result.printedPages,result.verified,result.projectWritten],[2,1,false]);
  assert.equal(result.checks[0].printedPage,1);
  assert.doesNotMatch(r.stdout,/clock stops|qualityGrade/);
});
test('does not silently move a wrong-page anchor',()=>{
  const r=run([{...note,page:2}]);assert.equal(r.status,2);
  assert.equal(JSON.parse(r.stdout).verified,0);
});
test('refuses a stale source digest or wrong page count',()=>{
  assert.match(run([note],'0'.repeat(64)).stderr,/does not match/);
  assert.match(run([note],pin,'1').stderr,/page count/);
});
