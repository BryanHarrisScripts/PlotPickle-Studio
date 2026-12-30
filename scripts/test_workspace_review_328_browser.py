"""Private #328 browser acceptance using the actual integrated native panel.
Run workspace_gallery_322325_fixture.mjs with exact local 3.1.27 engine and --legacy-fence.
No real user source or network media; browser localhost fixture only."""
import json, sys, urllib.request
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:'+sys.argv[1]
exe=sys.argv[2] if len(sys.argv)>2 else None
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=exe)
    page=browser.new_page(viewport={'width':1200,'height':900});errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base)
    img=page.locator('.lock-home-grid .home-card img').first
    expect(img).to_be_visible();assert img.evaluate('(n)=>n.complete&&n.naturalWidth>0')
    assert img.evaluate('(n)=>getComputedStyle(n).objectPosition')=='50% 15%'
    page.locator('[data-page="Library"]').first.click()
    expect(page.get_by_text('Import, attach or recovery options',exact=True)).to_be_visible()
    assert not page.get_by_role('button',name='Import or review screenplay',exact=True).is_visible()
    separate=page.locator('[data-separate-intakes] article').filter(has_text='A Fictional Clock')
    separate.get_by_role('button',name='Resume story',exact=True).click()
    root=page.locator('#ppSeparateWorkspace')
    expect(root.locator('h1')).to_contain_text('A Fictional Clock · Storyboard')
    expect(root.get_by_role('heading',name='Ready for review')).to_be_visible()
    nav=page.locator('#storyNav')
    assert nav.locator('[data-view="StoryMap"]').count()==1
    assert nav.locator('[data-view="StoryMap"] > span').first.inner_text()=='Storyboard'
    assert nav.locator('[data-view="Storyboard"]').count()==0
    assert nav.locator('#ppPhase0 [data-view]').evaluate_all('(x)=>x.map(n=>n.dataset.view)')==['Story','Structure','Bible','Treatment','Screenplay']
    assert nav.locator('#ppPhase1 [data-view]').evaluate_all('(x)=>x.map(n=>n.dataset.view)')==['Lookbook','Characters','Wardrobe','World']
    root.get_by_role('button',name='Open shot planning').click()
    expect(root).to_have_attribute('data-route','Storyboard')
    expect(nav.locator('[data-view="StoryMap"]')).to_have_attribute('aria-current','true')
    nav.locator('[data-view="StoryMap"]').click()
    expect(root.get_by_role('heading',name='Ready for review')).to_be_visible()

    initial=evidence();before=initial['first']['sections']['Story'];beforeWrites=initial['writes']
    root.get_by_role('button',name='Story · revision '+str(before['revision']),exact=True).click()
    expect(root.locator('h1')).to_contain_text('A Fictional Clock · Story')
    card=root.locator('[data-pp-review-card]')
    expect(card).to_contain_text(before['content']['text'])
    expect(card.get_by_role('heading')).to_contain_text(str(before['revision']))
    assert 'Original passage IDs' not in root.inner_text()
    assert 'SHA-256' not in card.inner_text()
    card.get_by_text('Read linked screenplay evidence',exact=True).click()
    expect(card.get_by_text('The clock stops.',exact=True)).to_be_visible()
    assert 'p2' not in card.inner_text()
    approve=card.get_by_role('button',name='Approve exact saved revision',exact=True)
    expect(approve).to_be_disabled()
    card.get_by_text('I approve the current exact saved section, not unsaved edits.',exact=True).click()
    expect(approve).to_be_enabled()
    approve.click()
    expect(root.locator('[data-separate-status]')).to_contain_text('Current exact revision approved and verified')
    expect(root.locator('.pp-section-review')).to_have_attribute('data-review-state','complete')
    expect(page.locator('[data-view="Story"] [data-separate-dot]')).to_have_count(0)
    after=evidence();saved=after['first']['sections']['Story'];assert after['writes']==beforeWrites+1
    assert saved['approved']['contentSha256']==saved['contentSha256'] and saved['approved']['revision']==saved['revision']
    assert saved['content']==before['content'] and saved['status']=='approved'
    assert after['originalsUnchanged'] and after['legacyAndFenceUntouched'] and after['second']==initial['second']
    root.get_by_role('button',name='Return to Library',exact=True).click()
    expect(page.get_by_text('Import, attach or recovery options',exact=True)).to_be_visible()
    separate.get_by_role('button',name='Resume story',exact=True).click()
    expect(root.locator('h1')).to_contain_text('Storyboard')
    expect(root.get_by_role('button',name='Story · revision '+str(saved['revision']),exact=True)).to_have_count(0)
    for width in [360,768,1200]:
        page.set_viewport_size({'width':width,'height':900})
        assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
    root.get_by_role('button',name='Return to Library',exact=True).click()
    legacy=page.locator('article').filter(has=page.get_by_role('heading',name='Historical Fictional Clock',exact=True))
    legacy.get_by_role('button',name='Resume story',exact=True).click()
    expect(page.locator('#storyWorkspace')).to_be_visible()
    expect(page.locator('[data-view="StoryMap"]')).to_have_attribute('aria-current','true')
    assert evidence()['legacyAndFenceUntouched'] and evidence()['writes']==beforeWrites+1
    assert not errors,errors
    browser.close()
print('PASS: approved portrait top-biased crop/decode; one-click Library resume, review exact evidence + explicit approval/readback, technical IDs hidden; historical active resume under fence, responsive layouts and exact preserved source.')
