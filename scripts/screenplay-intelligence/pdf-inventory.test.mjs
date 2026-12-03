import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {inventory} from './build-pdf-inventory.mjs';
import {searchScreenplayInventory as find} from '../../skills/plotpickle-creative/scripts/find-educational-screenplay.mjs';
const data=JSON.parse(readFileSync(new URL('../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json',import.meta.url),'utf8'));
test('pinned files are indexed; case, Unicode and punctuation are retained',()=>{
 assert.equal(data.files.length,data.count);
 assert.ok(data.count>=180);
 assert.equal(new Set(data.files.map(r=>r.path)).size,data.count);
 for(const r of data.files){assert.match(r.path,/^education\/screenplays\/.+\.pdf$/i);assert.match(r.blob,/^[0-9a-f]{40}$/);}
 const af=find(data,'american fiction');
 assert.equal(af.matchCount,1);
 assert.equal(af.references[0].match,'exact-filename-title');
 assert.match(af.references[0].fileUrl,/American%20Fiction%20%5B59d0e054%5D\.pdf$/);
 assert.equal(af.references[0].studioStorage,'not-checked');
 assert.equal(af.references[0].analysisPermission,'not-verified');
 assert.ok(find(data,'emilia perez').references.length);
 assert.deepEqual(find(data,'no such screenplay xyzzy').references,[]);
});
test('exact titles outrank partials but alternate files remain distinct',()=>{
 const revision='a'.repeat(40);
 const tree=[['100644','One [11223344].pdf'],['100644','One [55667788].pdf'],['100644','One Two.PDF'],['120000','Link.pdf'],['100644','Readme.md']].map(([mode,path])=>mode+' blob '+'b'.repeat(40)+'\teducation/screenplays/'+path).join('\0');
 const fixture=inventory(tree,revision);
 assert.equal(fixture.count,3);
 assert.deepEqual(find(fixture,'ONE').references.map(r=>r.match),['exact-filename-title','exact-filename-title','partial-filename-title']);
 assert.throws(()=>find(fixture,'!'));
 assert.throws(()=>find(fixture,'one',-1));
});
