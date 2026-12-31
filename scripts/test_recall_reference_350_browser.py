"""Original #350 optional Learn/Graph/Live Read on local fictional native host. No agents invoked."""
import json,sys,urllib.request
from playwright.sync_api import sync_playwright,expect
base='http://127.0.0.1:'+sys.argv[1]
source='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/15187b16a40d029b64e9e7592577e8a7c2d7512d/docs/behavioral-design-storytelling-reference.md'
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with sync_playwright() as w:
    browser=w.chromium.launch(headless=True,executable_path=sys.argv[2]);page=browser.new_page(viewport={'width':1200,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base);before=evidence()
    page.locator('#ppStudioBody [data-page="Learn"]').click();page.get_by_role('button',name='82. Introduce Character Through Action').click()
    learn=page.locator('[data-learn-action]');learn.get_by_text('Learn in Action',exact=True).click();learn.get_by_label('Craft question or lesson title').fill('independent recall');learn.get_by_role('button',name='Find references').click()
    expect(learn.get_by_role('link',name='Read optional decision reference (Edition 1.4)')).to_have_attribute('href',source);expect(learn).to_contain_text('Retrieved only.');assert 'optional-reference:behavioral-design-storytelling' in learn.get_by_label('Optional prompt for Elara').input_value()
    page.locator('[data-pp-nav-group="Control"]').click();page.locator('[data-control="ControlGraph"]').click();graph=page.locator('[data-control-graph-host]');graph.get_by_label('Craft question').fill('fresh read');graph.get_by_role('button',name='Find references').click()
    expect(graph).to_contain_text('Edition 1.4');graph.get_by_role('button',name='Behavioral design & dramatic choice').click();expect(graph.get_by_role('link',name='Open source').last).to_have_attribute('href',source);expect(graph).to_contain_text('Not applied to any story')
    page.locator('[data-control="ControlAgents"]').click();reader=page.locator('[data-reader-panel318]');reader.get_by_text('View all 16 reading lenses').click();assert reader.locator('li').count()==16;reader.get_by_role('button',name='Prepare Readers Panel draft').click();draft=reader.get_by_label('Unsent Readers Panel prompt');expect(draft).to_be_visible();assert 'Only claim recall with verified independent context' in draft.input_value();expect(reader).to_contain_text('No reader has been invoked')
    for width in [360,768,1200]:
        page.set_viewport_size({'width':width,'height':900});assert reader.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
    after=evidence();assert after['writes']==before['writes'] and after['first']==before['first'] and after['second']==before['second'] and after['originalsUnchanged'] and after['legacyAndFenceUntouched'];assert not errors,errors;browser.close()
print('PASS #350 Learn exact reference link, Graph same reference, sixteen lenses unsent optional recall prompt, 360/768/1200, no writes or invoked readers.')
