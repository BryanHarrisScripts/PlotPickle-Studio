# Synthetic host capability contract only, not real model generation.
# Use exact local native app and original engine with --sampling-contract fixture flag.
import json,sys,urllib.request
from playwright.sync_api import sync_playwright,expect
base='http://127.0.0.1:'+sys.argv[1]
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=sys.argv[2] if len(sys.argv)>2 else None)
    page=browser.new_page(viewport={'width':1200,'height':900})
    page.goto(base)
    page.locator('[data-page="Library"]').first.click()
    page.get_by_role('button',name='Resume story',exact=True).first.click()
    root=page.locator('#ppSeparateWorkspace')
    for index,(group,name) in enumerate([('Develop','Story'),('Develop','Structure'),('Develop','Bible'),('Design','Storyboard')],1):
        nav=page.locator('[data-view="'+name+'"]')
        if not nav.is_visible():page.locator('[data-pp-nav-group="'+group+'"]').click()
        nav.click()
        expect(root.locator('h1')).to_contain_text(name)
        field=root.get_by_label(name+' development notes',exact=True)
        text=field.input_value()+' Creator unsaved text.'
        field.fill(text)
        root.get_by_role('button',name='Ask Elara',exact=True).click()
        box=root.get_by_label('Editable Elara proposal')
        expect(box).to_have_value(text+' SYNTHETIC CONTRACT ONLY: clock proposal.')
        expect(field).to_have_value(text)
        assert evidence()['writes']==0 and evidence()['samplingCalls']==index
        root.get_by_role('button',name='Apply proposal to notes',exact=True).click()
        expect(field).to_have_value(text+' SYNTHETIC CONTRACT ONLY: clock proposal.')
        expect(root).to_contain_text('No saved revision changed')
        assert evidence()['writes']==0
    assert evidence()['originalsUnchanged'] and evidence()['legacyAndFenceUntouched']
    browser.close()
print('PASS synthetic sampling contract: four direct editable proposals; exact source readback, explicit apply, no saved writes; no actual model called.')
