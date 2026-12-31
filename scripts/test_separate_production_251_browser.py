"""#251 source-pinned read-only separate Storyboard/Editor planning fixture.
Run workspace_gallery_322325_fixture.mjs with exact published engine and
--legacy-fence --outline-bible; pass its port and local Chromium executable.
No media, provider, real story, legacy write or production operation.
"""
import json, sys, urllib.request
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:'+sys.argv[1]
exe=sys.argv[2] if len(sys.argv)>2 else None
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=exe)
    p=browser.new_page(viewport={'width':1200,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base);initial=evidence()
    p.locator('#ppStudioBody [data-page="Library"]').click()
    card=p.locator('[data-separate-intakes] article').filter(has_text='A Fictional Clock')
    card.get_by_role('button',name='Resume story',exact=True).click()
    root=p.locator('#ppSeparateWorkspace');expect(root.locator('h1')).to_contain_text('A Fictional Clock')
    opened=evidence()
    root.get_by_role('button',name='Open shot planning',exact=True).click()
    plan=root.locator('[data-pp-separate-planning]')
    expect(plan).to_contain_text('Original source planning - read-only')
    expect(plan).to_contain_text('verified original passages')
    expect(plan).to_contain_text('No new shot mapping is created')
    expect(plan.get_by_label('Inspect original source scene')).to_be_visible()
    expect(plan.locator('[data-pp-planning-passages]')).to_contain_text('INT. CLOCK SHOP - DAY')
    expect(plan.locator('[data-pp-planning-passages]')).to_contain_text('Block 1, Mini-Block 1')
    expect(plan).not_to_contain_text('An old clock ticks')
    plan.get_by_role('button',name='Inspect Editor readiness').click()
    expect(root.locator('h1')).to_contain_text('Editor')
    plan=root.locator('[data-pp-separate-planning]')
    expect(plan).to_contain_text('Editor readiness - read-only')
    expect(plan).to_contain_text('24 fps source-only planning')
    expect(plan).to_contain_text('No saved production timeline or render exists; no film duration is measured')
    assert plan.locator('[data-pp-empty-timeline] li').all_text_contents()==[x+' - 0 verified clips' for x in ['Video','Dialogue','Action','Foley','Ambience','Music']]
    assert plan.get_by_role('button').count()==1
    expect(plan).not_to_contain_text('An old clock ticks')
    for width in [360,768,1200]:
        p.set_viewport_size({'width':width,'height':900})
        assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
    plan.get_by_role('button',name='Open shot planning').click()
    expect(root.locator('[data-pp-planning-passages]')).to_contain_text('INT. CLOCK SHOP - DAY')
    after=evidence()
    assert after['writes']==initial['writes']==0
    assert after['first']==initial['first'] and after['second']==initial['second']
    assert after['legacyAndFenceUntouched'] and after['originalsUnchanged']
    assert after['samplingCalls']==initial['samplingCalls']
    assert after['calls']==opened['calls'], 'Read-only planning must not call legacy or provider tools'
    assert not errors,errors
    # A fictional intercepted readback with a mismatched projection must fail
    # closed, even when original source bytes and story identity are unchanged.
    q=browser.new_page(viewport={'width':1200,'height':900})
    def corrupt_projection(route):
        request=route.request
        data=json.loads(request.post_data or '{}')
        if data.get('params',{}).get('name')!='studio_read_separate_story_intake':
            route.continue_();return
        response=route.fetch();body=response.json()
        result=body.get('result',{}).get('structuredContent')
        if result and result.get('workspace'):
            result['workspace']['source']['ppfSha256']='0'*64
        route.fulfill(response=response,json=body)
    q.route('**/fixture',corrupt_projection)
    q.goto(base);q.locator('#ppStudioBody [data-page="Library"]').click()
    q.locator('[data-separate-intakes] article').filter(has_text='A Fictional Clock').get_by_role('button',name='Resume story',exact=True).click()
    qr=q.locator('#ppSeparateWorkspace');expect(qr.locator('h1')).to_contain_text('A Fictional Clock')
    qr.get_by_role('button',name='Open shot planning',exact=True).click()
    expect(qr).to_contain_text('Source planning unavailable')
    expect(qr).to_contain_text('No legacy fallback')
    assert qr.locator('[data-pp-planning-passages]').count()==0
    final=evidence();assert final['writes']==0 and final['legacyAndFenceUntouched'] and final['originalsUnchanged']
    browser.close()
print('PASS #251 read-only original scene review and empty six-track readiness; exact scope, responsive widths, zero writes, source and legacy interrupted fence preserved.')
