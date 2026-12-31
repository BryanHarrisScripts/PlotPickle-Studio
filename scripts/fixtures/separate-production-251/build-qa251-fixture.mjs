import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const sha=x=>createHash('sha256').update(x).digest('hex');
const test=readFileSync(new URL('./qa-host.test.mjs',import.meta.url),'utf8');
const extract=(a,b)=>{const start=test.indexOf(a),end=test.indexOf(b,start);assert.ok(start>=0&&end>start);return test.slice(start,end);};
// Reuse exactly the canonical importer synthetic fixture already tested.
const source=extract('const fixture=(id','const pin=')+extract('function chunk(','// Actual canonical Python importer')+extract('const fountainHeader=','const qaOrigin=').replace("fileURLToPath(new URL('../../../skills/read-plotpickle-project/scripts/story-workflow.py',import.meta.url))",JSON.stringify(fileURLToPath(new URL('../../../skills/read-plotpickle-project/scripts/story-workflow.py',import.meta.url))));
const fixture=new Function('assert','sha','Buffer','deflateSync','mkdtempSync','join','tmpdir','pythonUnused','spawnSync','writeFileSync','readFileSync','rmSync','process',source+"return {original:fixture('fictional-film',0,'A fictional lantern is dark.'),legacy:fixture('fictional-legacy',0,'An old lantern stays untouched.'),other:fixture('fictional-other',0,'A separate lantern remains untouched.'),accepted:canonicalFixture.sourceText,fdx:canonicalFixture.fdxText,fountain:approvedFountain,png:image().toString('base64')};")(assert,sha,Buffer,deflateSync,mkdtempSync,join,tmpdir,null,spawnSync,writeFileSync,readFileSync,rmSync,process);
writeFileSync(process.argv[2],'export default '+JSON.stringify(fixture)+';\n');
