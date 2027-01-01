from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,os
u='http://127.0.0.1:'+sys.argv[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=(sys.argv[2] if len(sys.argv)>2 else os.environ.get('PP350_CHROME')),headless=True)
 for w in (1440,360):
  page=b.new_page(viewport={'width':w,'height':1000});page.goto(u);f=page.frame_locator('#app')
  f.get_by_text('Native host connected').wait_for(timeout=15000)
  lib=f.locator('#ppStudioBody [data-page="Library"]')
  if not lib.is_visible():f.locator('#toggle').click()
  lib.click()
  # Exact fixed separate-story catalogue only. Two fictional separate rows are present.
  print('Library:',f.locator('body').inner_text()[-3000:],flush=True)
  f.get_by_role('button',name='Resume story',exact=True).first.click()
  f.locator('.pp-map').wait_for(timeout=20000)
  nav=f.locator('[data-view="Editor"]')
  if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
  if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
  nav.click();ed=f.locator('.pp-et');ed.wait_for(timeout=15000)
  expect(ed.locator('.pe-sum')).to_contain_text('120 planned stills',timeout=20000)
  assert ed.locator('.pe-clip').count()==120 and ed.locator('.pe-audio').count()==1
  assert ed.locator('.pe-track').all_text_contents()==['Tracks','Video120','Dialogue1','Action0','Foley0','Ambience0','Music0']
  assert ed.get_by_role('button',name='Play cut').is_disabled()
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
  ed.get_by_text('Technical details & rendering').click();ed.get_by_role('button',name='Plan export segments').click()
  expect(ed.get_by_text('24 source-pinned segments',exact=False)).to_contain_text('Not rendered',timeout=30000)
  ev=page.request.get(u+'/evidence').json();assert ev['unchanged'] and not ev['writes'] and 'studio_plan_separate_film_segments' in ev['calls']
  print('PASS',w,'native Library Resume -> Editor, 120 originals, 30m, audio, read-only segment preflight, unchanged',flush=True)
  page.screenshot(path=str(Path(os.environ.get('PP350_CAPACITY_OUTPUT','.') )/('native-%d.png'%w)));page.close()
 b.close()
