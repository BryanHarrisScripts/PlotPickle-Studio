from playwright.sync_api import sync_playwright,expect
import sys
u='http://127.0.0.1:'+sys.argv[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[2],headless=True)
 page=b.new_page(viewport={'width':360,'height':900});page.goto(u);f=page.frame_locator('#app')
 f.get_by_text('Native host connected').wait_for(timeout=15000)
 lib=f.locator('#ppStudioBody [data-page="Library"]')
 if not lib.is_visible():f.locator('#toggle').click()
 lib.click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click();f.locator('.pp-map').wait_for(timeout=20000)
 nav=f.locator('[data-view="Editor"]')
 if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
 if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
 nav.click();ed=f.locator('.pp-et');expect(ed.locator('.pe-sum')).to_contain_text('16 planned stills',timeout=20000)
 initial=page.request.get(u+'/evidence').json();clips=ed.locator('.pe-clip');assert clips.count()==16
 assert initial['production']['totalFrames']==2160 and initial['production']['videoClips']==16
 for i in range(3):ed.get_by_role('button',name='Zoom in').click()
 scroll=ed.locator('.pe-scroll');assert scroll.evaluate('(n)=>n.scrollWidth>n.clientWidth*5')
 clips.last.click();expect(ed.locator('.pe-ins')).to_contain_text('B01 · S16');expect(ed.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=20000)
 assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
 assert page.request.get(u+'/evidence').json()['writeCount']==initial['writeCount']
 print('PASS 16 exact originals / 90s long timeline at 360; zoom, local scroll, last clip readback and zero writes')
 b.close()