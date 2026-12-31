import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCREENPLAY_SCOREBOARD as rows} from './screenplay-scoreboard-data.mjs';
import {screenplayScoreboardModel as model,mountScreenplayScoreboard as mount} from './screenplay-scoreboard.mjs';
test('296 publication payload contains 100 exact original craft scores and only citation links',()=>{
 assert.equal(rows.length,100);
 assert.equal(new Set(rows.map(r=>r.title)).size,100);
 const reports=['2026-12-29','2026-12-30','2026-12-31'].map(d=>readFileSync(new URL('../../skills/plotpickle-creative/references/overnight-benchmark-'+d+'.md',import.meta.url),'utf8')).join('\n');
 for(const r of rows){
  assert.deepEqual(Object.keys(r),['title','year','craft','craftSource','rtLink','grossLink','streamLink']);
  assert.ok(reports.split('\n').some(l=>l.includes('| '+r.title+' | '+r.craft.toFixed(2)+' |')));
  if(/2026-12-3[01]/.test(r.craftSource))assert.equal(r.rtLink,null);else assert.match(r.rtLink,/^https:\/\/www\.rottentomatoes\.com\/m\//);
 }
 assert.equal(rows.filter(r=>r.grossLink).length,30);assert.equal(rows.filter(r=>r.streamLink).length,2);
});
test('296 independent craft score ranks and filters preserved with ties',()=>{
 let m=model(rows);assert.equal(m.top,33);assert.equal(m.ranks['Toy Story'],1);assert.equal(m.shown[0].title,'Toy Story');
 assert.equal(m.mean.toFixed(2),'90.77');assert.equal(model(rows,{query:'toy story'}).shown.length,1);assert.equal(model(rows,{sort:'craft',direction:'asc'}).shown.at(-1).title,'Toy Story');
 assert.doesNotMatch(mount.toString(),/callServerTool|fetch\(|localStorage|sessionStorage|sendMessage/);
 assert.match(mount.toString(),/External ratings, grosses and streaming figures are not copied or ranked here/);
});
