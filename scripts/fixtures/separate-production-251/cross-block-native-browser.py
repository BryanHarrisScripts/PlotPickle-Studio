"""Synthetic local actual native panel: one accepted source and exact prior 90s."""
from playwright.sync_api import sync_playwright
import sys
url='http://127.0.0.1:'+sys.argv[1];exe=sys.argv[2]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True)
 page=b.new_page(viewport={'width':1200,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
 f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=15000)
 def resume(f):
  f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click();f.locator('.pp-map').wait_for()
 resume(f);f.locator('.pp-map').get_by_text('16 shots',exact=False).first.wait_for(timeout=15000)
 first=f.locator('.pp-map .pair [data-map="b1"]');assert '16 shots' in first.inner_text(),first.inner_text();assert 'Saved 16' in first.inner_text() and 'Locked 16' in first.inner_text() and 'Placed 16' in first.inner_text()
 manifest_data=page.request.get(url+'/evidence').json();baseline=manifest_data['production']['inventory'];assert manifest_data['production']['totalFrames']==2160
 for data in manifest_data['manifests']:
  block=data['block'];f.locator('[data-view="StoryMap"]').click();f.locator('.pp-map .pair [data-map="b%d"]'%block).click();f.locator('.pp-map [data-map="m1"]').click();f.locator('.pp-map [data-map="p1"]').click()
  f.get_by_role('heading',name='Storyboard stills B%02d / MB01'%block).wait_for(timeout=20000);f.locator('#ppOpening-batch').locator('..').locator('..').locator('summary').click();f.locator('#ppOpening-batch').set_input_files(data['files']);f.locator('#ppOpening-batchRows').get_by_text('SHA matched',exact=False).first.wait_for(timeout=20000)
  assert f.locator('#ppOpening-batchRows').inner_text().count('SHA matched')==len(data['rows'])
  f.locator('#ppOpening-batchImport').click();f.locator('#ppOpening-status').get_by_text('Batch saved/skipped; no lock or placement.',exact=True).wait_for(timeout=20000)
  for row in data['rows']:
   shot=str(row['shot']);sel=f.locator('#ppOpening-shot');sel.select_option(shot);f.locator('#ppOpening-receipt').get_by_text(row['sha256'],exact=False).wait_for(timeout=20000);f.locator('#ppOpening-shot:not([disabled])').wait_for(timeout=20000);assert 'Locked: false' in f.locator('#ppOpening-receipt').inner_text()
   f.locator('#ppOpening-frames').select_option(str(row['frames']));f.locator('#ppOpening-lockConfirm').check();f.locator('#ppOpening-lock').click();f.locator('#ppOpening-status').get_by_text('Creator lock independently verified. PPF unchanged.',exact=True).wait_for(timeout=20000);f.locator('#ppOpening-place').click();f.locator('#ppOpening-status').get_by_text('Still placed; no render.',exact=True).wait_for(timeout=20000)
   assert 'Verified draft still: %d frames'%row['frames'] in f.locator('#ppOpening-receipt').inner_text()
  f.locator('[data-view="StoryMap"]').click();summary=f.locator('.pp-map .pair [data-map="b%d"]'%block);summary.get_by_text('%d shots'%len(data['rows']),exact=False).wait_for(timeout=20000);assert 'Saved %d'%len(data['rows']) in summary.inner_text() and 'Placed %d'%len(data['rows']) in summary.inner_text(),summary.inner_text()
  print('Native cross-block B%d actual picker/import/lock/place/Storyboard counts pass'%block,flush=True)
 readback=page.request.get(url+'/evidence').json();assert readback['production']['totalFrames']==2904 and readback['production']['videoClips']==20 and readback['production']['inventory'][:16]==baseline
 assert not errors,errors;page.close()
 for width in [1200,768,360]:
  page=b.new_page(viewport={'width':width,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url);f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=15000)
  if not f.locator('#ppStudioBody [data-page="Library"]').is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
  resume(f);f.locator('.pp-map').get_by_text('20 shots',exact=False).first.wait_for(timeout=15000);assert '16 shots' in f.locator('.pp-map .pair [data-map="b1"]').inner_text();assert '2 shots' in f.locator('.pp-map .pair [data-map="b2"]').inner_text()
  f.locator('.pp-map .pair [data-map="b2"]').click();f.locator('.pp-map [data-map="m1"]').click();f.locator('.pp-map [data-map="p2"]').click();f.get_by_role('heading',name='Storyboard stills B02 / MB01').wait_for(timeout=20000);f.locator('#ppOpening-receipt').get_by_text('Locked: true',exact=False).wait_for(timeout=20000)
  assert f.locator('#ppOpening-shot').input_value()=='2';assert '240 frames' in f.locator('#ppOpening-receipt').inner_text();f.get_by_text('2904 planned frames',exact=False).wait_for(timeout=20000);assert f.locator('[data-pp-empty-timeline]').get_by_text('Video - 20 verified planned clips',exact=True).count()==1
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1');assert not errors,errors
  assert page.request.get(url+'/evidence').json()['writeCount']==readback['writeCount']
  print(width,'fresh native readback, correct four-block counts/20 clips/2904f, source/duration, no horizontal overflow',flush=True);page.close()
 b.close()
