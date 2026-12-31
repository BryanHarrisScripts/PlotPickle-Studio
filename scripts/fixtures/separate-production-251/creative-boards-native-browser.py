"""Private actual native panel browser QA (fictional accepted source only)."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
url='http://127.0.0.1:'+sys.argv[1];exe=sys.argv[2]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True)
 for width in (360,768,1200):
  page=b.new_page(viewport={'width':width,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
  f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=15000)
  
  def click_nav(selector):
   node=f.locator(selector)
   if not node.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
   node.click(timeout=15000)
  click_nav('#ppStudioBody [data-page="Library"]');f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
  sr=f.locator('#ppSeparateWorkspace');sr.wait_for();nav=f.locator('#ppWorkspaceBody');create=nav.locator('[data-pp-nav-group="Create"]');
  if not create.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
  assert create.inner_text().strip().startswith('Screenplay');assert nav.locator('[data-view="StoryMap"]').inner_text().strip()=='Storyboard'
  if create.get_attribute('aria-expanded')!='true':create.click()
  assert nav.locator('#ppPhase0 button').all_inner_texts()==['Terminology','Outline','Structure','Treatment','Script'],nav.locator('#ppPhase0 button').all_inner_texts();
  click_nav('[data-view="Story"]');board=sr.locator('[data-pp-source-board="Story"]');board.get_by_text('Accepted source R1',exact=False).wait_for(timeout=15000)
  cards=board.locator('[data-scene-id]');assert cards.count()>1;scene=cards.last.get_attribute('data-scene-id');cards.last.click();assert board.locator('[aria-pressed=true]').get_attribute('data-scene-id')==scene
  
  def shot(name):
   if width==1200:
    target=f.locator('[data-pp-source-board="Reports"]' if name=='reports' else '#ppSeparateWorkspace');target.evaluate('(n)=>n.scrollIntoView({block:"start"})');page.mouse.move(5,5);page.screenshot(path=str(Path(os.environ['TEMP'])/f'pp342-{name}-1200.png'),full_page=True)
  shot('outline');seed=page.request.get(url+'/evidence').json()['writeCount'];board.get_by_role('button',name='Add unmapped beat proposal').click();draft=sr.locator('[data-pp-draft-text]');assert 'Proposed beat (unmapped):' in draft.input_value()
  click_nav('[data-view="Structure"]');board=sr.locator('[data-pp-source-board="Structure"]');board.locator('[data-block]').first.wait_for(timeout=15000);assert board.locator('[data-block]').count()==24;assert board.locator('[data-scene-id="'+scene+'"][aria-pressed=true]').count()>0;shot('structure')
  click_nav('[data-view="Treatment"]');board=sr.locator('[data-pp-source-board="Treatment"]');board.get_by_text('Unmapped treatment row',exact=True).wait_for(timeout=15000);assert board.get_by_text('The keeper notices the light and hesitates.',exact=True).count()==1;shot('treatment')
  board.get_by_role('button',name='Open exact screenplay scene').click();board=sr.locator('[data-pp-source-board="Screenplay"]');board.locator('[data-passage-id]').first.wait_for(timeout=15000);assert board.locator('[data-scene-id="'+scene+'"][aria-pressed=true]').count()==1;shot('screenplay')
  row=board.locator('[data-passage-id]').last;row.click();old=row.inner_text();box=board.get_by_label('Proposed replacement');assert box.input_value()==old;box.fill('An original revised fictional action.');board.get_by_label('Dramatic reason').fill('Clarify visible choice.');board.get_by_role('button',name='Ask Elara about this passage').click();board.get_by_text('Direct native sampling unavailable.',exact=False).wait_for(timeout=12000)
  box.fill('An original revised fictional action.');board.get_by_role('button',name='Apply to unsaved screenplay draft').click();board.get_by_text('Applied to local unsaved draft only.',exact=False).wait_for(timeout=15000);assert 'An original revised fictional action.' in sr.locator('[data-pp-draft-text]').input_value();assert row.inner_text()==old
  click_nav('#ppStudioBody [data-page="Reports"]');reports=f.locator('[data-pp-source-board="Reports"]');reports.get_by_text('Duration not measured',exact=False).wait_for(timeout=15000);shot('reports')
  reports.get_by_role('button',name='INT. FICTIONAL ROOM - DAY',exact=True).click();board=sr.locator('[data-pp-source-board="Screenplay"]');board.locator('[data-scene-id="'+scene+'"][aria-pressed=true]').wait_for(timeout=15000)
  assert page.request.get(url+'/evidence').json()['writeCount']==seed and not errors,errors
  assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
  page.screenshot(path=str(Path(os.environ['TEMP'])/f'pp342-native-boards-{width}.png'),full_page=True);print(width,'accepted source scenes, 24 blocks, unmapped treatment, exact local before/after, Reports, no writes/error');page.close()
 b.close()
