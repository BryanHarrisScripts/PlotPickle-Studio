import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {OVERNIGHT_BENCHMARK_REPORTS as reports,INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {renderBenchmarkReader,applyBenchmarkFilter,augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
import {Script} from 'node:vm';
const ref='skills/plotpickle-creative/references/';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sha=x=>createHash('sha256').update(x).digest('hex');
const ids=['Past Lives','Anatomy of a Fall','The Mitchells vs. the Machines','American Fiction','The Substance','Minari',"The Teachers' Lounge",'Booksmart','The Brutalist','I Saw the TV Glow','Sing Sing','The Tragedy of Macbeth','Red Eye','The Iron Claw','Nomadland','tick, tick...BOOM!'];
const pages=[86,144,154,111,146,98,89,105,131,105,77,103,100,87,87,104];
const exact=[93,92.75,92.75,92.75,90.25,93,93.75,89.75,93.50,91.25,93,93.75,87.25,89.50,92.75,93.50];
const expectedBlob=['56abde0ace578aff039332267052db13b54b4cfd','cfc2228251c67efcd80e968e967d476772e72024','19343698269f9aa6d0653602ea6e18d53a8697c8','c36921db3ac3931c49ab056d79ac72cbbc5318a8','6340e490775e52b052a4afc21e7841a0ee017774','b598380472cfb265ba8b4a6662b7c1d810697805','194764e9da0dc64dbdc4538a42bc5163eb0c9131','1d0d90374721cd9754071eecf397794ef52beda4','e2ffcc1579fd93ee00ab10b3cf829a9808aa7e28','b44fd8c5a5602021c88bfbf0010600f99748c68d','d1489c8a96f2b33fd113bec140e408353c968b40','e9a2c16fe58d84da3241bb8347363e0a0bc4a09f','da7dc3fd48b40dcfaef0f1601d2243f10aa23290','b4f513ac7bb43c0b6244d7742c6788a3e7fcac69','936e8faeaa4bfa368d167e8d69d5a15605961b0d','70823dfc4dd9647652b9b6dd10af85c48556c2b7'];
const expectedSha=['978cea10bc3da9f432dc9ee2cea03fc67fb77ecb396c1e5d25487859f85241d3','7daacabef790d1f5b9f738acf8fb80dc4a8931ea6245b5c3137b7343eafa0c44','10af0f6c4c1195fe79ea059a188be8e54b20bbc8dfe2fd5f56b596bef7f3129b','01be9332d100659f3d12313d54260450d2ef3755331af0ad7de0065d381944ca','7045fbe620bd6fe42b5c3da1f7aaa4c1e4e85838bc796e867f4176804990e7f8','f2330595e9a2d932f04228666382863dae2bb3f4250b8f5095f3883de2aaa4b5','6b7c38447034d8be9f1c7ee47e21a4e139f67069279f162c8129290cee0dbbc1','ea9be37b6a592935c3996a3c3c79743cfac3337447ee0382d69edc7a837dd5ec','169739db5f05b184d88d99841920729842a8a01508d3b5f575da0bcc7a1eb2e5','d5eb5b63ce9dbb3ae99390e1018b5588e19def607fb129a01e6d70fa9cdfa99a','2928f8ab4495c13fe76dc91408f1c7fa8c48307692bf333b86869cbc0d93ba40','39c64bcd129eb26ae7561142703fa41df72022dfa948026de79dfb8f63b95342','8e6e225a7b8d859350807c7bf9749e56ca5fc3f9ba2a6262c836d7375dac35dc','aca1b2eb37a0e0baa15885d2bf4abeca18f381bbab488d5a88750d92bd091ada','c815294f8499fa1428733da14592e4472ea3ea0df550dbc1d585a181ca7031b6','8ac260c7e9936502d3723c6958ff57d847d0ee69fa162bdaad88fc462f23ca52'];
const titleList=r=>[...r.markdown.split(/## (?:Ranked|Complete) scorecard/)[1].split('\n## ')[0].matchAll(/^\|\s*\d+\s*\|\s*([^|]+?)\s*\|/gm)].map(m=>m[1].trim());
const newest=reports.find(r=>r.id==="overnight-benchmark-2026-12-29");
const privatePattern=/libfile_|file_000|chatgpt\.com\/library|Bryan(?:HarrisScripts|\b)|appgprj_|asdk_app_sites_|education\/screenplays|\/workspace\/|\bCodex\b|\b07:02\b|\.pdf\b|<script\b/i;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
test('every earlier report and individual Markdown projection is byte-identical; 84 unique counted drafts',()=>{
 assert.equal(sha(JSON.stringify(reports.slice(0,4))),'2f6db0265248a3c44102c428d560b335b4189aaf9e53e0cf7c64223b7e973d39');
 assert.deepEqual(reports.map(r=>r.scoredDrafts),[16,16,16,4,16,16,16]);
 assert.equal(new Set(reports.slice(0,6).flatMap(titleList).map(t=>t.toLowerCase())).size,84);
 assert.equal(newest.id,'overnight-benchmark-2026-12-29');
 assert.deepEqual(newest.studies.map(s=>s.title),ids);
 assert.deepEqual(titleList(newest),ids);
 assert.equal(newest.markdown,read(ref+newest.id+'.md'));assert.doesNotMatch(newest.markdown,privatePattern);
 assert.match(newest.markdown,/8,422 physical PDF pages/);assert.match(newest.markdown,/1,727/);assert.match(newest.markdown,/92\.03125/);
 assert.match(read(ref+'overnight-benchmark-index.md'),/100 distinct scored drafts in 7 dated studies/);
});
test('16 source edition fingerprints, exact rubric component arithmetic, coverage and original practice; no private source path',()=>{
 const inventory=JSON.parse(read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json'));
 const idx=JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json'));
 assert.equal(inventory.count,340);assert.equal(new Set(inventory.files.map(r=>r.blob)).size,339);assert.equal(idx.lessonCount,116);assert.equal(idx.topicCount,17);assert.equal(idx.sourceCount,162);
 newest.studies.forEach((s,i)=>{
  assert.equal(s.markdown,read(ref+newest.id+'-studies/'+s.id+'.md'));assert.doesNotMatch(s.markdown,privatePattern);
  assert.ok(s.markdown.includes(expectedBlob[i]));assert.ok(s.markdown.includes(expectedSha[i]));
  assert.ok(inventory.files.some(x=>x.blob===expectedBlob[i]),s.title);
  assert.match(s.markdown,new RegExp(pages[i]+' physical PDF pages read in order'));
  assert.ok(s.markdown.includes('**'+exact[i].toFixed(2)+'/100**'));
  const grades=[...s.markdown.matchAll(/^\| (?!\*\*Total)(?:Character[^|]*|Plot[^|]*|Dialogue|Originality|Emotional engagement|Emotion|Theme) \| (\d+)% \| ([\d.]+) \| ([\d.]+) \|/gm)];
  assert.equal(grades.length,6,s.title);
  assert.equal(grades.reduce((n,x)=>n+Number(x[1]),0),100);
  assert.equal(grades.reduce((n,x)=>n+Math.round(Number(x[1])*Number(x[2])*10),0)/100,exact[i]);
  assert.match(s.markdown,/## Four transferable craft mechanisms/);
  assert.match(s.markdown,/## Nine craft lenses/);assert.match(s.markdown,/## Five ranked read-only coaching checks/);
  assert.match(s.markdown,/exercise|student practice/i);assert.match(s.markdown,/Elara/);
  assert.match(s.markdown,/No generation, rewrite, Save, Lock/);
 });
 assert.equal(pages.reduce((a,b)=>a+b),1727);
 assert.equal(exact.reduce((a,b)=>a+b)/16,92.03125);
 assert.match(newest.studies[12].markdown,/OCR.*limitations/);
 assert.match(newest.studies[13].markdown,/continuity\/spotting list.*not scored or counted/);
});
test('frozen reception snapshot separate from original craft scoring and inclusive tie handling',()=>{
 const md=newest.markdown;
 assert.match(md,/after the individual scores were saved and confirmed/);assert.match(md,/not an equivalence of quality scales/);
 const table=md.split('### Complete ranked 68-title snapshot')[1];
 const rows=[...table.matchAll(/^\| \d+ \| ([^|]+?) \| ([\d.]+) \| \d+% \(\d+\) \| \d+% \(\d+\) \|/gm)];
 assert.equal(rows.length,68);
 for(let i=0;i<ids.length;i++)assert.equal(Number(rows.find(x=>x[1]===ids[i])?.[2]),exact[i],ids[i]);
 assert.match(md,/18\/28 \(64\.3%\)/);assert.match(md,/12\/28 \(42\.9%\)/);assert.match(md,/10\/28 \(35\.7%\)/);
 assert.match(md,/fell.*85\.2% to 71\.4%/);assert.match(md,/critic gap tightened, while audience gap widened/);
});
function group(r){
 const node=()=>({hidden:false,style:{},dataset:{},open:false});
 const items=(r.studies??[]).map(s=>Object.assign(node(),{dataset:{benchmarkItemTitle:s.title}})),top=node();
 return Object.assign(node(),{dataset:{benchmarkTitles:JSON.stringify(titleList(r))},items,top,querySelectorAll:()=>items,querySelector:()=>top});
}
test('existing title filter exposes every new study individually, normalizes apostrophes and restores 68 without changes',()=>{
 const gs=reports.map(group),status={textContent:''},root={querySelectorAll:()=>gs,querySelector:()=>status};gs[0].top.open=true;
 for(const title of ids){
  assert.equal(applyBenchmarkFilter(root,title),1,title);
  assert.equal(gs[4].items.filter(x=>!x.hidden).length,1,title);
  assert.equal(gs[4].items.find(x=>!x.hidden).dataset.benchmarkItemTitle,title);
  assert.equal(gs[4].top.open,true);
 }
 assert.equal(applyBenchmarkFilter(root,'The Teachers’ Lounge'),1);
 assert.equal(applyBenchmarkFilter(root,'Aftersun'),1);assert.ok(gs[4].hidden);
 assert.equal(applyBenchmarkFilter(root,'not any title zzq'),0);assert.match(status.textContent,/0 matching/);
 assert.equal(applyBenchmarkFilter(root,''),100);assert.ok(gs.every(x=>!x.hidden));assert.equal(gs[0].top.open,true);assert.equal(gs[4].top.open,false);
 const html=renderBenchmarkReader(reports,esc);assert.match(html,/100 scored drafts across 7 dated studies/);
 assert.equal((renderBenchmarkReader([newest],esc).match(/data-benchmark-document="individual"/g)??[]).length,16);
 for(const s of newest.studies)assert.ok(html.includes(esc(s.markdown)));
 assert.doesNotMatch(html,/<iframe|<script|<form|data-coach-lesson/);
});
test('existing compiled Learn resource includes fifth date and all 16 individual titles',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
 assert.doesNotThrow(()=>new Script(script));
 for(const title of ids)assert.ok(html.includes(title),title);
 assert.match(script,/data-benchmark-filter/);
 assert.ok(INTEGRATED_LEARN_TOPICS.flatMap(t=>t.lessons).some(l=>l.id==='precision-inference-lab'));
});
