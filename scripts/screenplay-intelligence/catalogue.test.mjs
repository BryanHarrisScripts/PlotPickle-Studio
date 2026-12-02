import test from 'node:test';
import assert from 'node:assert/strict';
import {extractCatalogue} from './catalogue.mjs';
const fixture='<a href="https://example.org/outside">Outside</a><p>Here are active studio and production company links</p><a href="https://studio.example/a.pdf">A &amp; B</a><a href="https://studio.example/a.pdf#page=1">Duplicate</a><a href="https://studio.example/b.pdf"><b>Second</b></a><a href="javascript:alert(1)">Bad</a><a href="https://user:pass@studio.example/c">Bad</a><p>THESE SCRIPTS ARE FOR EDUCATIONAL PURPOSES ONLY!</p><a href="https://example.org/outside2">Outside</a>';
test('scope, URL filtering, deduplication, HTML entities and rights defaults',()=>{
 const {records}=extractCatalogue(fixture,'2026-12-02T00:00:00Z');
 assert.equal(records.length,2); assert.equal(records[0].title,'A & B');assert.equal(records[1].title,'Second');
 assert.ok(records.every(r=>r.access==='source-link-only'&&!r.trainingAllowed&&!r.redistributionAllowed&&r.rightsStatus==='unreviewed'));
});
test('fail closed on missing markers',()=>assert.throws(()=>extractCatalogue('<p>changed</p>')));
test('fail closed on no eligible links',()=>assert.throws(()=>extractCatalogue('Here are active studio and production company links THESE SCRIPTS ARE FOR EDUCATIONAL PURPOSES ONLY')));
