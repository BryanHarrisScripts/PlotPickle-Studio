"""Actual local native two-file route under deliberately denied HTML media.
Reuses exact original WebCodecs decoder; no fixture/production host or providers."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,os
u='http://127.0.0.1:'+sys.argv[1]
root=Path(os.environ['PP351_MOTION_INPUTS'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[2],headless=True)
 page=b.new_page(viewport={'width':1440,'height':1000});logs=[]
 page.on('console',lambda m:logs.append(m.text))
 page.goto(u);f=page.frame_locator('#app')
 f.get_by_text('Native host connected').wait_for(timeout=15000);f.locator('#ppStudioBody [data-page="Library"]').click();f.get_by_role('button',name='Resume story',exact=True).first.click();f.locator('.pp-map').wait_for(timeout=20000)
 nav=f.locator('[data-view="Editor"]')
 if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
 nav.click();ed=f.locator('.pp-et');expect(ed.locator('.pe-sum')).to_contain_text('2 planned stills',timeout=20000)
 for i,frames,w,h in [(1,120,320,180),(2,384,640,360)]:
  if i==2:ed.locator('.pe-clip').nth(1).click()
  ed.get_by_text('Local motion MP4',exact=True).click();pick=ed.get_by_label('Choose MP4 and decode receipt');expect(pick).to_be_enabled(timeout=30000)
  pick.set_input_files([str(root/('fictional-moving-square-%d.mp4'%i)),str(root/('fictional-moving-square-%d.json'%i))])
  expect(ed.get_by_text('Local candidate only',exact=False)).to_be_visible(timeout=20000)
  assert ed.locator('video').is_hidden()
  cv=ed.get_by_label('Decoded video preview');expect(cv).to_be_visible();assert cv.evaluate('(c)=>[c.width,c.height]')==[w,h]
  first=cv.evaluate('(c)=>c.toDataURL()');slider=ed.get_by_label('Video frame scrubber');slider.fill(str(frames-1));slider.dispatch_event('change')
  expect(ed.get_by_text('frame %d / %d'%(frames,frames),exact=False)).to_be_visible(timeout=15000)
  assert first!=cv.evaluate('(c)=>c.toDataURL()'), 'distinct first and final actual decoded picture'
  assert ed.get_by_role('button',name='Register reviewed motion').is_enabled()
  if i==1:assert page.request.get(u+'/evidence').json()['unchanged']
  ed.get_by_role('button',name='Register reviewed motion').click();expect(ed.get_by_text('Saved candidate independently reopened',exact=False)).to_be_visible(timeout=60000)
  ed.get_by_role('button',name='Approve exact saved motion').click();expect(ed.get_by_text('Exact motion approved',exact=False)).to_be_visible(timeout=30000)
  ed.get_by_role('button',name='Replace still with approved motion').click();expect(ed.locator('.pe-sum')).to_contain_text('2 planned pictures (%d motion)'%i,timeout=60000)
  expect(ed.get_by_text('Planned · verified motion original',exact=True)).to_be_visible(timeout=30000)
  expect(cv).to_be_visible(timeout=30000)
  assert ed.get_by_role('button',name='Play cut').is_disabled()
  ed.get_by_role('button',name='Play',exact=True).click()
  expect(ed.get_by_text('frame %d / %d'%(frames,frames),exact=False)).to_be_visible(timeout=25000)
  expect(ed.get_by_role('button',name='Play',exact=True)).to_be_visible(timeout=3000)
  assert first!=cv.evaluate('(c)=>c.toDataURL()')
  print('PASS exact original',i,'native media denied; decoded WebCodecs Play to final frame',frames,flush=True)
 page.set_viewport_size({'width':360,'height':780});assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
 page.screenshot(path=str(Path(os.environ['TEMP'])/'pp351-decoder-fallback-mobile.png'))
 ed.locator('.pe-clip').nth(0).click();expect(ed.get_by_role('button',name='Restore original still')).to_be_visible(timeout=30000)
 ed.get_by_role('button',name='Restore original still').click();expect(ed.locator('.pe-sum')).to_contain_text('2 planned pictures (1 motion)',timeout=60000)
 expect(ed.get_by_text('Planned · verified original',exact=True)).to_be_visible(timeout=30000)
 assert any('media-src' in x for x in logs), logs[-20:]
 ev=page.request.get(u+'/evidence').json();assert {'studio_stage_separate_motion_chunk','studio_register_separate_motion','studio_approve_separate_motion','studio_place_separate_motion','studio_restore_separate_motion_still'}.issubset(ev['calls'])
 print('PASS 360px + exact restore, only synthetic normal worker; actual blocked media CSP observed',flush=True)
 # A second actual browser session cannot decode either transport. Honest failure
 # must leave registration inactive, while exact saved original remains restorable.
 page.close();page=b.new_page(viewport={'width':1440,'height':1000})
 page.add_init_script("Object.defineProperty(window,'VideoDecoder',{value:undefined,configurable:true})")
 page.goto(u);f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=15000)
 f.locator('#ppStudioBody [data-page="Library"]').click();f.get_by_role('button',name='Resume story',exact=True).first.click();f.locator('.pp-map').wait_for(timeout=20000)
 nav=f.locator('[data-view="Editor"]')
 if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
 nav.click();ed=f.locator('.pp-et');expect(ed.locator('.pe-sum')).to_contain_text('2 planned pictures (1 motion)',timeout=20000)
 ed.locator('.pe-clip').nth(0).click();ed.get_by_text('Local motion MP4',exact=True).click();pick=ed.get_by_label('Choose MP4 and decode receipt');expect(pick).to_be_enabled(timeout=30000)
 writes_before=page.request.get(u+'/evidence').json()['writes']
 pick.set_input_files([str(root/'fictional-moving-square-1.mp4'),str(root/'fictional-moving-square-1.json')])
 expect(ed.get_by_text('Exact local bytes verified; preview unavailable. Nothing saved.',exact=True)).to_be_visible(timeout=20000)
 assert ed.get_by_role('button',name='Register reviewed motion').is_disabled()
 assert page.request.get(u+'/evidence').json()['writes']==writes_before
 ed.locator('.pe-clip').nth(1).click();expect(ed.get_by_text('Exact selected motion verified; preview unavailable.',exact=False)).to_be_visible(timeout=20000)
 assert ed.get_by_role('button',name='Restore original still').is_enabled() and ed.get_by_label('Decoded video preview').count()==0
 assert page.request.get(u+'/evidence').json()['writes']==writes_before
 print('PASS explicitly unavailable when both media and WebCodecs denied; zero new writes; exact readback allows restore',flush=True)
 b.close()

