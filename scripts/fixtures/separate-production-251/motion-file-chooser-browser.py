"""Actual local native file picker, exact receipt, separate Save/Approve/Replace/Restore."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,os
u='http://127.0.0.1:'+sys.argv[1];root=Path(os.environ['PP351_MOTION_RUNTIME'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[2],headless=True)
 page=b.new_page(viewport={'width':1440,'height':1000});page.goto(u);f=page.frame_locator('#app')
 f.get_by_text('Native host connected').wait_for(timeout=15000);f.locator('#ppStudioBody [data-page="Library"]').click();f.get_by_role('button',name='Resume story',exact=True).first.click();f.locator('.pp-map').wait_for(timeout=20000)
 nav=f.locator('[data-view="Editor"]')
 if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
 nav.click();ed=f.locator('.pp-et');expect(ed.locator('.pe-sum')).to_contain_text('120 planned stills',timeout=20000)
 ed.get_by_text('Local motion MP4',exact=True).click();pick=ed.get_by_label('Choose MP4 and decode receipt');expect(pick).to_be_enabled(timeout=30000)
 pick.set_input_files([str(root/'fictional-motion.mp4'),str(root/'fictional-motion.json')]);expect(ed.get_by_text('Local candidate only',exact=False)).to_be_visible(timeout=15000)
 assert page.request.get(u+'/evidence').json()['unchanged']
 video=ed.get_by_label('Verified selected motion original');expect(video).to_be_visible();video.evaluate('v=>v.play()');assert video.evaluate('v=>v.duration===5')
 ed.get_by_role('button',name='Register reviewed motion').click();expect(ed.get_by_text('Saved candidate independently reopened',exact=False)).to_be_visible(timeout=60000)
 expect(ed.locator('.pe-sum')).to_contain_text('120 planned stills')
 assert ed.get_by_role('button',name='Replace still with approved motion').is_disabled()
 ed.get_by_role('button',name='Approve exact saved motion').click();expect(ed.get_by_text('Exact motion approved; original still still placed.',exact=False)).to_be_visible(timeout=30000)
 expect(ed.locator('.pe-sum')).to_contain_text('120 planned stills')
 ed.get_by_role('button',name='Replace still with approved motion').click();expect(ed.locator('.pe-sum')).to_contain_text('120 planned pictures (1 motion)',timeout=60000)
 expect(ed.get_by_label('Verified selected motion original')).to_be_visible(timeout=60000)
 assert ed.get_by_role('button',name='Play cut').is_disabled()
 page.screenshot(path=str(root/'native-motion-file-accepted.png'))
 ed.get_by_role('button',name='Restore original still').click();expect(ed.locator('.pe-sum')).to_contain_text('120 planned stills',timeout=60000)
 expect(ed.get_by_text('Planned · verified original',exact=True)).to_be_visible(timeout=30000)
 ev=page.request.get(u+'/evidence').json();assert all(x.startswith('studio-separate-production/v1/synthetic-owner-a/58b87765cd1b7eaf910752c3c73f99ac162928c29e91685e58742d66a666f778/') and ('/motion-candidate/v1/' in x or '/local-motion/' in x or x.endswith('/third-bell.json') or x.endswith('/write-lock.json')) for x in ev['writes'])
 assert {'studio_stage_separate_motion_chunk','studio_register_separate_motion','studio_approve_separate_motion','studio_place_separate_motion','studio_restore_separate_motion_still'}.issubset(ev['calls'])
 print('PASS ordinary native two-file chooser; local unsaved preview zero writes; exact registered readback; explicit approval separate from placement; same-frame native motion then restored exact still; only fixed fictional scope written')
 b.close()