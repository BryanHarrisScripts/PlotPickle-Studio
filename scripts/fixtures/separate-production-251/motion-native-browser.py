"""Private local browser/actual native worker acceptance of a source-pinned fictional motion clip."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,os
u='http://127.0.0.1:'+sys.argv[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[2],headless=True)
 for w in (1440,360):
  page=b.new_page(viewport={'width':w,'height':1000});page.goto(u);f=page.frame_locator('#app')
  f.get_by_text('Native host connected').wait_for(timeout=15000)
  lib=f.locator('#ppStudioBody [data-page="Library"]')
  if not lib.is_visible():f.locator('#toggle').click()
  lib.click();f.get_by_role('button',name='Resume story',exact=True).first.click();f.locator('.pp-map').wait_for(timeout=20000)
  nav=f.locator('[data-view="Editor"]')
  if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
  if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
  nav.click();ed=f.locator('.pp-et');ed.wait_for(timeout=15000)
  expect(ed.locator('.pe-sum')).to_contain_text('120 planned pictures (1 motion)',timeout=20000)
  assert ed.locator('.pe-clip').count()==120 and ed.locator('.pe-audio').count()==1
  assert ed.locator('.pe-track').all_text_contents()==['Tracks','Video120','Dialogue1','Action0','Foley0','Ambience0','Music0']
  video=ed.get_by_label('Verified selected motion original');expect(video).to_be_visible(timeout=30000)
  assert video.evaluate('v=>v.videoWidth===960&&v.videoHeight===540&&Math.abs(v.duration-5)<0.001&&v.controls&&v.muted')
  expect(ed.get_by_text('Planned · verified motion original',exact=True)).to_be_visible()
  assert ed.get_by_role('button',name='Play cut').is_disabled()
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
  video.evaluate('v=>v.play()');video.evaluate("v=>new Promise((ok,bad)=>{if(v.ended)return ok();const id=setTimeout(()=>bad(Error('Playback incomplete')),8000);v.onended=()=>{clearTimeout(id);ok()}})")
  assert video.evaluate('v=>v.ended&&Math.abs(v.currentTime-5)<0.001')
  page.screenshot(path=str(Path(os.environ['PP351_MOTION_RUNTIME'])/('native-motion-%d.png'%w)))
  ed.get_by_text('Technical details & rendering').click();ed.get_by_role('button',name='Plan export segments').click()
  expect(ed.get_by_text('24 source-pinned segments',exact=False)).to_contain_text('Not rendered',timeout=30000)
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
  ev=page.request.get(u+'/evidence').json();assert ev['unchanged'] and not ev['writes'] and 'studio_read_separate_motion_chunk' in ev['calls']
  print('PASS',w,'real native Library Resume to Editor, exact selected H264 original played full 5.00s, 120 clips/30m, six lanes, no full-cut render, no outer overflow and zero writes',flush=True)
  if w==1440:
   g=f.locator('[data-control="ControlGraph"]')
   if not g.is_visible() and f.locator('[data-pp-nav-group="Control"]').is_visible():f.locator('[data-pp-nav-group="Control"]').click()
   if not g.is_visible() and f.locator('[data-pp-nav-group="Oversight"]').is_visible():f.locator('[data-pp-nav-group="Oversight"]').click()
   g.wait_for(timeout=10000);g.click()
   f.get_by_role('tablist',name='Knowledge Graph views').wait_for(timeout=15000)
   f.get_by_label('Craft question').fill('eye trace');f.get_by_label('Production stage').select_option('Edit');f.get_by_role('button',name='Find references',exact=True).click()
   f.get_by_role('heading',name='Candidate references').wait_for(timeout=15000);assert f.get_by_text('Retrieved for consideration only.',exact=False).is_visible() and f.get_by_text('Editorial attention',exact=False).count()>0
   assert page.request.get(u+'/evidence').json()['unchanged']
   print('PASS actual native Graph retrieval, unchanged',flush=True)
  page.close()
 b.close()