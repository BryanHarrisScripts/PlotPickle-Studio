"""Private browser acceptance for actual integrated 3.1.26 navigation and isolated fixtures.
Run fixture .mjs with exact local release engine then pass printed localhost port.
Optional explicit installed Chromium executable, no download or real account."""
import json, sys, urllib.request
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:'+sys.argv[1]
exe=sys.argv[2] if len(sys.argv)>2 else None

def evidence():
    return json.load(urllib.request.urlopen(base+'/evidence'))

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True, executable_path=exe)
    page=browser.new_page(viewport={'width':1200,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base)
    page.locator('[data-page="Library"]').first.click()
    page.get_by_role('button',name='Resume story',exact=True).first.click()
    root=page.locator('#ppSeparateWorkspace')
    expect(root.locator('h1')).to_contain_text('A Fictional Clock')
    def route(group,name):
        btn=page.locator('[data-view="'+name+'"]')
        if not btn.is_visible():
            page.locator('[data-pp-nav-group="'+group+'"]').click()
        btn.click()
        expect(root.locator('h1')).to_contain_text(name if name!='ScratchVoices' else 'Voices')
    route('Design','Characters')
    cards=root.locator('.pp-design-tile:visible')
    expect(cards).to_have_count(6)
    names=['Iris','Evan','Nora','Lee','Mara','Tess']
    for i,name in enumerate(names):
        tile=cards.nth(i)
        expect(tile).to_contain_text(name)
        expect(tile).to_contain_text('Portrait unavailable')
        tile.focus();page.keyboard.press('Enter')
        expect(root.get_by_label('Character name',exact=True)).to_have_value(name)
        expect(root.get_by_label('Description',exact=True)).to_have_value('Original profile of '+name)
        expect(root.get_by_label('Age',exact=True)).to_have_value(str(20+i))
        expect(root.get_by_label('Dialogue and voice',exact=True)).to_be_visible()
        expect(root.locator('.pp-design-tile:visible')).to_have_count(0)
        if i==0:root.get_by_label('Description',exact=True).fill('Unsaved reversible edit')
        root.get_by_role('button',name='All characters',exact=True).click()
        assert tile.evaluate('(n)=>document.activeElement===n')
    cards.first.click()
    expect(root.get_by_label('Description',exact=True)).to_have_value('Unsaved reversible edit')
    root.get_by_role('button',name='All characters',exact=True).click()
    assert evidence()['writes']==0
    route('Design','Lookbook')
    expect(root.locator('.pp-design-tile').filter(has_text='#aa6622')).to_have_count(1)
    root.locator('.pp-design-tile').filter(has_text='#aa6622').click()
    expect(root).to_contain_text('Authored palette swatch')
    root.get_by_role('button',name='All lookbook references',exact=True).click()
    root.get_by_text('Edit Lookbook notes',exact=True).click()
    assert 'Palette #aa6622' in root.get_by_label('Lookbook development notes').input_value()
    route('Design','Wardrobe')
    expect(root.locator('.pp-design-tile:visible')).to_have_count(6)
    root.locator('.pp-design-tile:visible').first.click()
    root.get_by_text('Source identity (advanced)',exact=True).first.click();expect(root).to_contain_text('Stable character ID: cast-0')
    root.locator('.pp-design-tile:visible').filter(has_text='Top').click()
    expect(root).to_contain_text('Gold shirt and black boots')
    root.get_by_role('button',name='All outfit items',exact=True).click()
    expect(root.get_by_label('Wardrobe and appearance')).to_have_value('Gold shirt and black boots')
    route('Design','World')
    root.locator('.pp-design-tile:visible').filter(has_text='INT. CLOCK SHOP - DAY').click()
    root.get_by_text('Source identity (advanced)',exact=True).first.click();expect(root).to_contain_text('Original passage IDs: p1')
    root.get_by_role('button',name='All locations',exact=True).click()
    root.locator('.pp-design-tile:visible').filter(has_text='EXT. HILL - NIGHT').click()
    root.get_by_text('Source identity (advanced)',exact=True).first.click();expect(root).to_contain_text('Original passage IDs: p3')
    for name,color,phrase in [('Story','yellow','New or revised'),('Structure','red','Required work not started'),('Bible','red','Clarify the keeper family relationship')]:
        route('Develop',name)
        expect(root.locator('.pp-section-review')).to_have_attribute('data-review-state',color)
        expect(page.locator('[data-view="'+name+'"] [data-separate-dot]')).to_have_attribute('data-separate-dot',color)
        expect(root.locator('.pp-section-review')).to_contain_text(phrase)
        field=root.get_by_label(name+' development notes')
        before=field.input_value()
        field.fill(before+' User unsaved notes.')
        root.get_by_role('button',name='Ask Elara',exact=True).click()
        expect(root).to_contain_text('This ChatGPT host has not exposed native model sampling')
        expect(field).to_have_value(before+' User unsaved notes.')
        assert evidence()['samplingCalls']==0
        assert evidence()['writes']==0
    route('Make','ScratchVoices')
    expect(root).to_contain_text('Stock search, direct generation and provider identity verification are not exposed')
    select=root.get_by_label('Choose saved character')
    select.select_option('cast-0')
    expect(root).to_contain_text('No audition attached')
    root.get_by_label('Creative direction (optional)').fill('Measured and warm')
    root.get_by_role('button',name='Prepare Sound audition request',exact=True).click()
    prompt=root.get_by_label('Unsent Sound audition request')
    expect(prompt).to_be_visible()
    first=prompt.input_value()
    assert all(x in first for x in ['cast-0','Iris','fictional-clock','workspaceRevision','Measured and warm','BEFORE generation'])
    root.get_by_role('button',name='Stage in ChatGPT',exact=True).click()
    expect(root).to_contain_text('Confirm empty composer')
    route('Edit','Voices')
    root.get_by_label('Choose saved character').select_option('cast-1')
    expect(root).to_contain_text('No audition attached')
    root.get_by_role('button',name='Prepare Sound audition request',exact=True).click()
    prompt=root.get_by_label('Unsent Sound audition request')
    expect(prompt).to_be_visible()
    final=prompt.input_value()
    assert all(x in final for x in ['cast-1','Evan','fictional-clock','BEFORE generation'])
    assert evidence()['writes']==0
    route('Develop','Story')
    draft='Reviewed fictional proposal: the keeper fixes the clock.'
    root.get_by_label('Story development notes').fill(draft)
    root.get_by_role('button',name='Save draft for review',exact=True).click()
    expect(root.locator('[data-separate-status]')).to_contain_text('Draft saved and verified')
    expect(root.locator('.pp-section-review')).to_have_attribute('data-review-state','yellow')
    root.get_by_role('button',name='Refresh saved workspace',exact=True).click()
    expect(root.get_by_label('Story development notes')).to_have_value(draft)
    expect(root.locator('[data-separate-status]')).to_contain_text('Verified current saved section')
    root.get_by_role('button',name='Save draft for review',exact=True).click()
    expect(root.locator('[data-separate-status]')).to_contain_text('Content unchanged')
    expect(root.locator('.pp-section-review')).to_have_attribute('data-review-state','red')
    expect(page.locator('[data-view="Story"] [data-separate-dot]')).to_have_attribute('data-separate-dot','red')
    root.get_by_role('button',name='Refresh saved workspace',exact=True).click()
    expect(root.locator('.pp-section-review')).to_have_attribute('data-review-state','yellow')
    result=evidence()
    assert result['writes']==1 and result['originalsUnchanged'] and result['legacyAndFenceUntouched']
    assert result['first']['sections']['Story']['content']['text']==draft
    assert result['first']['sections']['Story']['status']=='draft' and result['first']['sections']['Story']['approved'] is None
    assert result['second']['sections']['Story']['content']['text']=='A clock stops and the keeper chooses to repair it.'
    root.get_by_role('button',name='Return to Library',exact=True).click()
    page.get_by_role('button',name='Resume story',exact=True).nth(1).click()
    route('Design','Characters')
    expect(root.locator('.pp-design-tile:visible')).to_have_count(1)
    expect(root.locator('.pp-design-tile:visible')).to_contain_text('Other cast')
    assert 'Iris' not in root.inner_text()
    for width in [360,768,1200]:
        page.set_viewport_size({'width':width,'height':900})
        assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
    assert not errors,errors
    browser.close()
print('PASS: actual Library selection and 6 distinct profiles/back/focus; wardrobe item, two locations, palette swatch; matching reasons; unavailable sampling blocked; explicit save/readback; another story isolation; responsive widths.')
