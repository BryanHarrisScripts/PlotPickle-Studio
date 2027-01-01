from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,time
url='http://127.0.0.1:'+sys.argv[1];root=Path(sys.argv[2]);exe=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True)
 for width in (1440,768,360):
  page=b.new_page(viewport={'width':width,'height':1100});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
  f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=15000)
  lib=f.locator('#ppStudioBody [data-page="Library"]')
  if not lib.is_visible():f.locator('#toggle').click()
  lib.click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click();f.locator('.pp-map').wait_for(timeout=20000)
  nav=f.locator('[data-view="Editor"]')
  if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
  if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
  nav.click();f.locator('.pp-et').get_by_role('button',name='Review original').click()
  st=f.locator('#ppOpening-status');st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000)
  rec=f.locator('#ppOpening-receipt');old=rec.text_content();assert 'Locked: true' in old and '120 frames' in old
  assert 'Saved' in f.locator('#ppOpening-current').inner_text() and 'placed' in f.locator('#ppOpening-current').inner_text()
  assert rec.locator('..').get_attribute('open') is None
  f.get_by_text('Batch import (up to 20)',exact=True).click()
  m=root/'fictional-approved-selection.json';j=json.loads(m.read_text(encoding='utf8'));paths=[str(m)]+[str(root/r['filename']) for r in j['rows']]
  f.locator('#ppOpening-batch').set_input_files(paths);msg=f.locator('#ppOpening-batchRows');deadline=time.monotonic()+30
  while time.monotonic()<deadline and msg.inner_text().count('Already saved; verify')!=20:time.sleep(.05)
  assert msg.inner_text().count('Already saved; verify')==20
  f.locator('#ppOpening-batchImport:not([disabled])').wait_for(timeout=30000);assert '20/20 saved' in f.locator('#ppOpening-progress').inner_text()
  assert f.locator('#ppOpening-batchProof').locator('..').get_attribute('open') is None
  assert msg.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  assert f.locator('#ppOpening-next').is_enabled()
  before=page.request.get(url+'/evidence').json()['writeCount']
  f.locator('#ppOpening-next').click();st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000)
  assert f.locator('#ppOpening-shot').input_value()=='4'
  assert 'review & lock' in f.locator('#ppOpening-current').inner_text()
  assert 'Locked: false' in rec.text_content() and 'Verified draft still' not in rec.text_content()
  assert page.request.get(url+'/evidence').json()['writeCount']==before and not errors
  page.screenshot(path=str(root/('storyboard-%d.png'%width)),full_page=True)
  print('PASS',width,'saved counts; next unfinished S04; exact prior lock and source; no writes; no width overflow',flush=True);page.close()
 b.close()

