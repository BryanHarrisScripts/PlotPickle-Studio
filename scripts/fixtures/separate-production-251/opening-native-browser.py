"""Actual local Chromium native inline surface, synthetic PNG and simulated R2.
Run opening-native-browser-fixture.mjs with PP347_SYNTHETIC_RUNTIME first.
No hosted ChatGPT inline or production claim.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, time
url='http://127.0.0.1:'+sys.argv[1]; root=Path(sys.argv[2]); exe=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,headless=True)
    page=b.new_page(viewport={'width':1200,'height':900}); errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
    f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=12000)
    f.locator('#ppStudioBody [data-page="Library"]').click()
    f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
    sr=f.locator('#ppSeparateWorkspace');sr.get_by_role('button',name='Open shot planning',exact=True).click()
    sr.get_by_role('button',name='Inspect Editor readiness',exact=True).click()
    sr.get_by_role('button',name='Reopen production source',exact=True).click()
    sr.get_by_role('button',name='Opening Still',exact=True).click()
    f.get_by_role('heading',name='Opening Still · B01 / MB01 / S01',exact=True).wait_for(timeout=15000)
    f.get_by_text('Choose the approved source-backed original PNG.',exact=True).wait_for(timeout=15000)
    before=page.request.get(url+'/evidence').json();assert before['writeCount']==before['seed']
    f.get_by_label('Original PNG').set_input_files(str(root/'opening-synthetic.png'))
    f.get_by_text('Local preview.',exact=False).wait_for(timeout=12000)
    assert page.request.get(url+'/evidence').json()['writeCount']==before['seed']
    f.locator('#ppOpening-confirm').check();f.get_by_role('button',name='Import reviewed original').click()
    f.get_by_text('Exact original saved in Studio working copy. Not yet approved or locked.',exact=True).wait_for(timeout=60000)
    assert f.get_by_role('button',name='Place 5-second still (120 frames)').is_disabled()
    f.locator('#ppOpening-lockConfirm').check();f.get_by_role('button',name='Save and lock working copy').click()
    f.get_by_text('Creator-approved Studio working-copy lock independently verified. Original PPF unchanged.',exact=True).wait_for(timeout=60000)
    f.get_by_role('button',name='Place 5-second still (120 frames)').click()
    f.get_by_text('Five-second editorial still placed at 24 fps. No render.',exact=True).wait_for(timeout=60000)
    start=time.monotonic();f.get_by_role('button',name='Play planned still').click()
    f.locator('#ppOpening-time').get_by_text('120 / 120 planned frames · 5.00s',exact=True).wait_for(timeout=9000)
    elapsed=time.monotonic()-start;assert 4.8<=elapsed<7
    after=page.request.get(url+'/evidence').json();f.get_by_role('button',name='Reopen exact original').click()
    f.get_by_text('Independently reopened exact stored original.',exact=True).wait_for(timeout=60000)
    last=page.request.get(url+'/evidence').json();assert last['writeCount']==after['writeCount'] and not errors
    print('PASS local native inline file chooser/import/lock/120-frame placement/5s browser still preview/reopen',elapsed,'writes',before['seed'],after['writeCount'],'calls',len(last['calls']))
    b.close()
