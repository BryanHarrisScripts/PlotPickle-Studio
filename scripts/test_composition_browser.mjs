// Optional isolated browser QA. Playwright/Chromium supplied by test environment only, not a product dependency.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import panel from '../web-components/native-studio/native-panel.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import {compositionImageBounds,compositionPaths,createCompositionGuide,compositionGuideStyles} from '../web-components/native-studio/composition-guides.mjs';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const sha=b=>createHash('sha256').update(b).digest('hex');
const makeSvg=(w,h)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect x="0" y="0" width="100%" height="100%" fill="#333"/><rect x="10" y="10" width="30" height="30" fill="#fff"/></svg>');
const fixtures=[[1600,900],[300,400],[800,200]].map(([w,h])=>{const b=makeSvg(w,h);return {w,h,src:'data:image/svg+xml;base64,'+b.toString('base64'),digest:sha(b)}});
const native=augmentNativePanel(panel),a=native.indexOf('function D6('),z=native.indexOf('var Ps=',a);
assert.ok(a>0&&z>a);const renderers=native.slice(a,z);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:1060,height:900},reducedMotion:'reduce'});
 const requests=[];page.on('request',r=>{if(!r.url().startsWith('data:')&&!r.url().startsWith('about:'))requests.push(r.url())});
 await page.setContent('<style>body{margin:12px;font:16px sans-serif}#work{width:100%;max-width:640px}.shot-preview{width:100%;aspect-ratio:16/9;object-fit:contain;background:#111;border-radius:8px}.shotgrid{display:none}.card p{overflow-wrap:anywhere}'+compositionGuideStyles+'</style><main id="work"></main>');
 await page.addScriptTag({content:`
 const __ppComposition=(${createCompositionGuide.toString()})(${compositionImageBounds.toString()},${compositionPaths.toString()});
 const Te=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const le=s=>'<p>'+Te(s)+'</p>',Ie=(name,inner)=>'<section class=card><h2>'+Te(name)+'</h2>'+inner+'</section>',Es=le,xt=x=>String(x).padStart(2,'0');
 ${renderers}
 const work=document.getElementById('work');let e,t,r;
 window.loadFixture=(fixture,shot=1,unavailable=false)=>{
  e={pin:{projectId:'fictional-review',ppfSha256:'b'.repeat(64),sourceRevision:3,studioRevision:4},counts:{mappedShots:1,distinctImageHashes:1},shots:[{block:1,mini:1,shot,label:'Original fixture',width:fixture.w,height:fixture.h,bytes:200,sha256:fixture.digest,passageIds:['fictional-p1'],storageVerified:true,savedMarker:true,verifiedNativeLock:true,verifiedHumanApproval:true}]};
  t={block:1,miniBlock:1};r={shot,thumbnails:unavailable?[]:[{shot,thumbnail:fixture.src}],directImageReview:{source:{studioRevision:4,block:1,miniBlock:1,shot,mediaSha256:fixture.digest},lock:{locked:true}}};
  work.innerHTML=L6(e,t,r);__ppComposition.mount(work,'Storyboard');
 };
 window.reopen=()=>{work.innerHTML=L6(e,t,r);__ppComposition.mount(work,'Storyboard')};
 window.state=()=>JSON.stringify({e,t,r});
 `});
 for(const [i,fixture] of fixtures.entries()){
  await page.evaluate(x=>loadFixture(x.fixture,x.shot),{fixture,shot:i+1});
  const control=page.locator('#ppCompositionMode');await control.waitFor();
  await page.waitForFunction(()=>!document.querySelector('#ppCompositionMode').disabled);
  assert.equal(await control.inputValue(),'off');const before=await page.evaluate(()=>state());
  assert.equal(await page.locator('.pp-composition-clip svg').isVisible(),false);
  await control.focus();await page.keyboard.press('ArrowDown');
  await page.waitForFunction(()=>document.querySelector('#ppCompositionMode').value==='thirds');
  await page.waitForFunction(()=>!document.querySelector('.pp-composition-clip svg').hasAttribute('hidden'));
  const geometry=()=>page.evaluate(()=>{const i=document.querySelector('.pp-composition-stage img'),s=document.querySelector('.pp-composition-clip svg'),clip=document.querySelector('.pp-composition-clip');const rect=x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};return {img:rect(i),svg:rect(s),clip:rect(clip),natural:[i.naturalWidth,i.naturalHeight],fit:getComputedStyle(i).objectFit,src:i.getAttribute('src'),pointer:getComputedStyle(clip).pointerEvents};});
  const compare=g=>{const b=compositionImageBounds(g.img.width,g.img.height,...g.natural,g.fit);for(const [k,value]of Object.entries({x:g.img.x+b.x,y:g.img.y+b.y,width:b.width,height:b.height}))assert.ok(Math.abs(g.svg[k]-value)<1.1,k+' '+JSON.stringify(g));assert.equal(g.pointer,'none');assert.equal(g.src,fixture.src);};
  compare(await geometry());await control.selectOption('perspective');compare(await geometry());
  await page.evaluate(()=>reopen());await page.waitForFunction(()=>!document.querySelector('#ppCompositionMode').disabled&&document.querySelector('#ppCompositionMode').value==='perspective');compare(await geometry());
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);compare(await geometry());
  const mobile=await page.evaluate(()=>{const c=document.querySelector('#ppCompositionMode'),r=document.querySelector('[data-pp-composition-reset]');return [c.getBoundingClientRect().height,r.getBoundingClientRect().height,document.body.scrollWidth]});
  assert.ok(mobile[0]>=44&&mobile[1]>=44&&mobile[2]<=390);
  await page.locator('.pp-composition-stage img').evaluate(el=>el.style.objectFit='cover');await page.evaluate(()=>window.dispatchEvent(new Event('resize')));compare(await geometry());
  await page.getByRole('button',{name:'Reset to Off'}).click();assert.equal(await control.inputValue(),'off');assert.equal(await page.locator('.pp-composition-clip svg').isVisible(),false);
  assert.equal(await page.evaluate(()=>state()),before);const src=await page.locator('.pp-composition-stage img').getAttribute('src');assert.equal(sha(Buffer.from(src.split(',')[1],'base64')),fixture.digest);
  assert.ok(await page.getByText('Verified working-copy saved and locked. Original PPF not changed.').isVisible());
  await page.setViewportSize({width:1060,height:900});
 }
 await page.evaluate(f=>loadFixture(f,25,true),fixtures[0]);assert.equal(await page.locator('#ppCompositionMode').isDisabled(),true);assert.equal(await page.locator('.pp-composition-stage img').count(),0);
 assert.equal(requests.length,0,'No external calls');
 console.log('Chromium: 3 actual decoded fixture ratios; letterbox, crop and mobile bounds; native keyboard select/reset; exact shot change/default Off, unchanged source/approval/evidence/bytes, unavailable disabled, no external calls. Desktop/iPhone native host rendering not claimed.');
}finally{await browser.close()}
