"""Local browser QA against actual native panel and exact v14 fictional originals; no hosted claim."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,json
u='http://127.0.0.1:'+sys.argv[1];out=Path(sys.argv[2]);exe=sys.argv[3]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=exe,headless=True)
 def open_editor(page,empty=False):
  page.goto(u+('/empty' if empty else ''));f=page.frame_locator('#app')
  f.get_by_text('Native host connected').wait_for(timeout=15000)
  lib=f.locator('#ppStudioBody [data-page="Library"]')
  if not lib.is_visible():f.locator('#toggle').click()
  lib.click();f.get_by_role('button',name='Resume story',exact=True).click()
  f.locator('.pp-map').wait_for(timeout=20000)
  nav=f.locator('[data-view="Editor"]')
  if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
  if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
  nav.click();f.locator('.pp-et').wait_for(timeout=15000)
  return f
 errors=[]
 for w in (1440,768,360):
  page=b.new_page(viewport={'width':w,'height':1080 if w==1440 else 960});page.on('pageerror',lambda e:errors.append(str(e)))
  f=open_editor(page);ed=f.locator('.pp-et');expect(ed.locator('.pe-sum')).to_contain_text('7 planned stills',timeout=20000)
  assert ed.locator('.pe-clip').count()==7
  clips=ed.locator('.pe-clip');assert clips.evaluate_all("(ns)=>ns.map(n=>[+n.dataset.start,+n.dataset.frames])")==[[0,120],[120,168],[288,72],[360,192],[552,240],[792,144],[936,168]]
  assert ed.locator('.pe-lane').count()==7
  assert ed.locator('.pe-track').all_text_contents()==['Tracks','Video7','Dialogue0','Action0','Foley0','Ambience0','Music0']
  assert ed.get_by_role('button',name='Play cut').is_disabled()
  assert ed.locator('.pe-clip[aria-pressed=true]').count()==1
  if w==1440:ed.get_by_role('button',name='Block 02',exact=False).click()
  else:
   clips.nth(3).focus();page.keyboard.press('Enter')
  expect(ed.locator('.pe-ins')).to_contain_text('B02 · S01')
  expect(ed.locator('.pe-ins')).to_contain_text('00:00:15:00')
  expect(ed.locator('.pe-ins')).to_contain_text('192')
  expect(ed.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=90000)
  assert ed.locator('canvas').is_visible() and ed.locator('canvas').evaluate('(n)=>n.width===900&&n.height===900')
  assert ed.locator('.pe-clip[aria-pressed=true]').count()==1
  assert ed.locator('.pe-clip[aria-pressed=true]').get_attribute('data-start')=='360'
  assert ed.locator('.pe-details').count()==0  # no duplicate panel
  assert ed.locator('.pe-det details').count()==3 and ed.locator('.pe-det details[open]').count()==0
  ticks=ed.locator('.pe-tick')
  def no_tick_overlap():
   return ticks.evaluate_all("ns=>ns.every((n,i)=>!i||ns[i-1].getBoundingClientRect().right<=n.getBoundingClientRect().left+1)")
  assert no_tick_overlap(),(w,'initial ruler overlap')
  if w==1440:
   desktop_count=ticks.count();chosen=ed.locator('.pe-clip[aria-pressed=true]');chosen.focus()
   page.set_viewport_size({'width':360,'height':960});expect(ticks).to_have_count(3,timeout=10000)
   assert no_tick_overlap() and chosen.get_attribute('data-start')=='360' and chosen.evaluate('(n)=>n===document.activeElement')
   assert ed.locator('canvas').is_visible() and f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
   page.set_viewport_size({'width':1440,'height':1080});expect(ticks).to_have_count(desktop_count,timeout=10000)
   assert no_tick_overlap() and chosen.evaluate('(n)=>n===document.activeElement')
   print('PASS automatic desktop→360→desktop ruler recompute, no overlapping tick labels, focus/selection/original retained',flush=True)
  bounds=ed.locator('.pe-clip').evaluate_all("(ns)=>ns.map(n=>n.getBoundingClientRect().width)")
  assert abs(bounds[4]/bounds[3]-240/192)<.1,(w,bounds)
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1'),(w,'overflow')
  pbox=ed.locator('.pe-pic').bounding_box();tbox=ed.locator('.pe-tl').bounding_box();ibox=ed.locator('.pe-ins').bounding_box()
  if w!=1440:assert pbox['y']<tbox['y']<ibox['y'],(w,pbox,tbox,ibox)
  page.set_viewport_size({'width':w,'height':1250 if w==1440 else 1900});f.locator('html').evaluate('(n)=>{n.scrollTop=0;document.body.scrollTop=0;for(const e of document.querySelectorAll("*"))if(e.scrollTop)e.scrollTop=0;}');page.screenshot(path=str(out/('editor-%d.png'%w)),full_page=True)
  scroll=ed.locator('.pe-scroll');fit=scroll.evaluate('(n)=>[n.scrollWidth,n.clientWidth]')
  ed.get_by_role('button',name='Zoom in').click();ed.get_by_role('button',name='Zoom in').click()
  assert scroll.evaluate('(n)=>n.scrollWidth>n.clientWidth*2')
  scroll.evaluate('(n)=>n.scrollLeft=n.scrollWidth');assert scroll.evaluate('(n)=>n.scrollLeft>0')
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
  ed.get_by_role('button',name='Fit 46s').click();assert scroll.evaluate('(n)=>n.scrollLeft===0')
  assert ed.locator('.pe-clip[aria-pressed=true]').count()==1
  ev=page.request.get(u+'/evidence').json();assert ev['unchanged'] and ev['production']['totalFrames']==1104
  print('PASS',w,'7 real clips, exact frames/order, selected original B02 192f/15s, responsive, fit/zoom/pan, bytes & storage unchanged',flush=True)
  if w==1440:
   # Existing source review button must reopen same exact shot, not create another editor.
   ed.get_by_role('button',name='Review original').click();f.locator('#ppOpening-receipt').get_by_text('Locked: true',exact=False).wait_for(timeout=90000)
   assert f.locator('#ppOpening-shot').input_value()=='1' and '192 frames' in f.locator('#ppOpening-receipt').inner_text()
   assert f.locator('.pp-et').count()==1
   # independently verify graph real native mount
   g=f.locator('[data-control="ControlGraph"]')
   if not g.is_visible():f.locator('[data-pp-nav-group="Control"]').click()
   if g.is_visible():
    g.click();f.get_by_role('tablist',name='Knowledge Graph views').wait_for(timeout=15000)
    print('PASS native Graph opens from existing Oversight navigation',flush=True)
   assert page.request.get(u+'/evidence').json()['unchanged']
  page.close()
 page=b.new_page(viewport={'width':360,'height':960});f=open_editor(page,True);ed=f.locator('.pp-et')
 expect(ed.locator('.pe-sum')).to_contain_text('0 planned stills',timeout=20000)
 assert ed.locator('.pe-clip').count()==0 and ed.locator('.pe-lane').count()==7
 assert ed.get_by_role('button',name='Play cut').is_disabled()
 assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
 page.screenshot(path=str(out/'editor-empty-360.png'),full_page=True)
 assert page.request.get(u+'/evidence').json()['unchanged'] and not errors,errors
 print('PASS empty picture and five honest audio lanes, no fake playback, no writes',flush=True)
 b.close()