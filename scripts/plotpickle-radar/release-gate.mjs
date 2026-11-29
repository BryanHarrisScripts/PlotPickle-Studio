import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const p=JSON.parse(await readFile("plotpickle-radar-preview.json","utf8"));
for(const c of ["oss","oer","literature","research"])assert.ok(["ok","partial"].includes(p.channelStatus[c]),c+" unavailable");
assert.equal(p.ossDiagnostics.executedQueryCount,p.ossDiagnostics.queryCount);
assert.ok(p.ossDiagnostics.executedQueryCount>0);
for(const c of ["oer","literature","research"])assert.ok(p.externalDiagnostics[c]?.successes>0,c+" no successful request");
assert.ok(p.selection.evaluationCount<=24);
assert.equal(p.selection.selectedCount,12,"Full 12-item report required");
assert.equal(p.ossDiagnostics.complete,true);
assert.ok(p.ossDiagnostics.passes<=3);
assert.equal(p.discoveryAllocation.totalPointers,100);
assert.ok(p.selection.supplementalCount<=3);
assert.ok(p.selection.ossCount*100>=p.selection.selectedCount*70);
for(const items of [...Object.values(p.selection.selected),p.selection.technology])assert.ok(items.filter(c=>c.channel!=="oss").length<=1);
for(const c of [...Object.values(p.selection.selected).flat(),...p.selection.technology])if(c.channel==="oss"){assert.equal(c.ossLicenseSignal,true);assert.ok(Object.values(c.nativeAssessments??{}).some(a=>a.eligible&&a.score>=60));}
console.log("Four-channel release acceptance passed.");
