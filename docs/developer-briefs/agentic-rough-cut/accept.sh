#!/usr/bin/env bash
# Run the whole local acceptance on a new disposable directory; no network or live Studio changes.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
worker="${1:?Pass the absolute path to the local Studio 2.0.97 worker}"
work="${2:?Pass an absolute path to a new disposable output directory}"
node "$here/run.mjs" fresh "$worker" "$work"
set +e
QA_INTERRUPT_AFTER_FOLEY=1 node "$here/run.mjs" run "$worker" "$work"
interrupted=$?
set -e
test "$interrupted" -eq 75
node "$here/run.mjs" run "$worker" "$work" > "$work/resume.json"
node "$here/run.mjs" reopen "$worker" "$work" > "$work/reopen.json"
node "$here/run.mjs" run "$worker" "$work" > "$work/retry.json"
node --input-type=module - "$work" <<'JS'
import fs from 'node:fs';
import assert from 'node:assert/strict';
const records = ['resume','reopen','retry'].map(name => JSON.parse(fs.readFileSync(process.argv[2]+'/'+name+'.json')));
const [resume,reopen,retry] = records;
assert(resume.rendered);
for(const r of [reopen,retry]){
  assert(!r.rendered);
  assert.equal(r.beforeRevision,r.afterRevision);
  assert.equal(r.afterRevision,resume.afterRevision);
  assert.deepEqual(r.independentRenderReadback,resume.independentRenderReadback);
}
console.log('PASS: interrupted run resumes; fresh process reopens exact render; retry leaves revision and output unchanged.');
JS
