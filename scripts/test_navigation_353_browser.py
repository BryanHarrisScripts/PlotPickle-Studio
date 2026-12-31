"""3.1.39 #353 placement and terminology navigation: exact real native UI, localhost fictional engine fixture.
Start workspace_gallery_322325_fixture.mjs with pinned local 3.1.32 or candidate runtime and --legacy-fence --outline-bible.
Pass its port and installed Chromium executable. No real story or external provider."""
import json, sys, urllib.request
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:'+sys.argv[1]
exe=sys.argv[2] if len(sys.argv)>2 else None
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=exe)
    p=browser.new_page(viewport={'width':1200,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base);initial=evidence()
    studio=['Home','Library','Learn','Elara','Plugins','Reports']
    groups={'Create':['Terminology','Outline','Structure','Treatment','Screenplay'],'Design':['Style','Characters','Wardrobe','World'],'Assets':['Casting','Motion','Foley','Music','Posters'],'Edit':['Editor','Voices','Grade'],'Quality Control':['Shots','Camera']}
    control=['Audit','Live Read','Graph','Approvals','Budget','Locks','Alerts','Rights','Provenance','Captions','Credits']
    assert p.locator('#ppStudioBody [data-page]').all_text_contents()==studio
    assert p.locator('#storyNav [data-pp-nav-group]').evaluate_all('(ns)=>ns.map(n=>n.dataset.ppNavGroup)')==list(groups)
    assert p.locator('#storyNav > .nav').first.locator('button').all_text_contents()==['Storyboard']
    for group,labels in groups.items():
        btn=p.locator('[data-pp-nav-group="'+group+'"]');body=p.locator('#'+btn.get_attribute('aria-controls'));assert body.locator('button').all_text_contents()==labels
    assert p.locator('#nav [data-control="ControlAudioMix"]').count()==0
    assert p.locator('#storyNav [data-control="ControlGrade"]').count()==1
    assert p.locator('#storyNav [data-view="ScratchVoices"] svg circle[cx="12"][cy="7"]').count()==1
    assert p.locator('#storyNav [data-view="ScratchVoices"] svg rect').count()==0
    assert p.locator('#storyNav [data-view="Voices"] svg rect').count()==1
    expect(p.locator('[data-pp-nav-group="Control"]')).to_contain_text('Oversight')
    expect(p.locator('[data-pp-nav-group="Quality Control"]')).to_contain_text('Control')
    assert 'Quality Control' not in p.locator('[data-pp-nav-group="Quality Control"]').inner_text()
    assert p.locator('#ppControlBody [data-control]').all_text_contents()==control
    assert p.locator('#ppControlBody [data-pp-nav-group]').evaluate_all('(ns)=>ns.map(n=>n.dataset.ppNavGroup)')==['ControlProduction','ControlContinuity','ControlDelivery','Share']
    select=p.locator('#ppSelectStory');expect(select).to_have_class('pp-select-needed');assert select.evaluate('(n)=>getComputedStyle(n).backgroundColor')!='rgba(0, 0, 0, 0)'
    assert p.locator('#ppControlBody [data-view]').all_text_contents()==['Bible','Pitch','Export']
    create=p.locator('[data-pp-nav-group="Create"]');create.click();p.locator('[data-pp-terminology]').focus();p.keyboard.press('Enter');term=p.locator('#ppTerminology');expect(term).to_be_visible();expect(term).to_contain_text('one shared beat map');expect(term).to_contain_text('causal and emotional architecture');assert evidence()['writes']==initial['writes'];term.get_by_role('button',name='Outline').click();expect(p.locator('#ppWorkspaceChoice')).to_be_visible();p.locator('#ppWorkspaceChooseCancel').click()
    p.locator('#storyNav [data-view="StoryMap"]').click();expect(p.locator('#ppWorkspaceChoice')).to_be_visible();p.locator('#ppWorkspaceChooseCancel').click()
    p.locator('#ppStudioBody [data-page="Library"]').click()
    card=p.locator('[data-separate-intakes] article').filter(has_text='A Fictional Clock');card.get_by_text('Versions',exact=True).click();card.get_by_role('button',name='Read current revision evidence').click();expect(card).to_contain_text('Verified current workspace revision 9');expect(card).to_contain_text('Story · revision 1 · draft')
    card.get_by_role('button',name='Resume story',exact=True).click();root=p.locator('#ppSeparateWorkspace');expect(root.locator('h1')).to_contain_text('Storyboard')
    def nav(group,id):
        btn=p.locator('#'+('ppControlBody' if group=='Share' else 'storyNav')+' [data-view="'+id+'"]')
        groupbtn=p.locator('[data-pp-nav-group="'+group+'"]')
        if not groupbtn.is_visible():p.locator('[data-pp-nav-group="'+('Control' if group=='Share' else 'Workspace')+'"]').click()
        if not btn.is_visible():groupbtn.click()
        btn.click()
    expect(select).not_to_have_class('pp-select-needed');nav('Create','Story');expect(root.locator('h1')).to_contain_text('Outline');expect(root.locator('.pp-shared-beats')).to_contain_text('The keeper notices the stopped hands.');root.get_by_label('Outline development notes').fill('Unsaved navigation fixture only')
    nav('Share','Bible');expect(root).to_contain_text('Production Bible');expect(p.locator('[data-pp-nav-group="Control"]')).to_have_attribute('aria-pressed','true');root.locator('.pp-bible-part').filter(has_text='Existing Bible notes').locator('summary').first.click();expect(root).to_contain_text('The clock keeper lives on the hill.');root.locator('.pp-bible-part').filter(has_text='Treatment').locator('summary').first.click();expect(root).to_contain_text('The keeper notices the stopped hands.');nav('Create','Story');expect(root.get_by_label('Outline development notes')).to_have_value('Unsaved navigation fixture only');expect(root).to_contain_text('Unsaved local draft restored')
    nav('Design','Lookbook');expect(root.locator('h1')).to_contain_text('Style');nav('Design','Characters');expect(root.locator('.pp-design-tile:visible')).to_have_count(6)
    nav('Assets','ScratchVoices');expect(root).to_be_visible();nav('Assets','Motion');expect(root.locator('h1')).to_contain_text('Motion');nav('Assets','Foley');nav('Assets','Music');nav('Assets','Posters');expect(root.locator('h1')).to_contain_text('Posters')
    nav('Edit','Editor');nav('Edit','Voices')
    screen=p.locator('#ppControlScreen')
    grade=p.locator('#storyNav [data-control="ControlGrade"]')
    grade.click();expect(screen.locator('h1')).to_have_text('Grade');expect(screen).to_contain_text('Workspace / Edit');expect(screen).to_have_attribute('aria-label','Workspace Edit');expect(p.locator('[data-pp-nav-group="Edit"]')).to_have_attribute('aria-expanded','true');expect(screen).to_contain_text('A Fictional Clock')
    # Historical browser history remains routed to the existing AudioMix surface without a rail destination.
    p.evaluate("window.dispatchEvent(new PopStateEvent('popstate',{state:{ppControl:'ControlAudioMix'}}))")
    expect(screen.locator('h1')).to_have_text('AudioMix');expect(screen).to_contain_text('Review dialogue intelligibility');assert p.locator('#nav [data-control="ControlAudioMix"]').count()==0
    quality=p.locator('[data-pp-nav-group="Quality Control"]')
    if quality.get_attribute('aria-expanded')!='true':quality.click()
    for item in ['Shots','Camera']:
        p.locator('#storyNav [data-control="Control'+item+'"]').click();expect(screen.locator('h1')).to_have_text(item);expect(screen).to_contain_text('Workspace / Control');expect(screen).to_contain_text('A Fictional Clock');expect(screen).to_contain_text('not yet available.');expect(p.locator('[data-pp-nav-group="Workspace"]')).to_have_attribute('aria-pressed','true')
    screen.get_by_role('button',name='Open Editor',exact=True).click();expect(root.locator('h1')).to_contain_text('Editor')
    nav('Share','Pitch');expect(root.locator('h1')).to_contain_text('Pitch');nav('Share','Export');expect(root.locator('h1')).to_contain_text('Export')
    p.locator('[data-pp-nav-group="Control"]').click();expect(root.locator('h1')).to_contain_text('Audit');expect(root).to_contain_text('Agent/run oversight: no verified run inventory');expect(root).to_contain_text('Current creative section evidence')
    p.locator('[data-control="ControlAgents"]').click();expect(screen.locator('h1')).to_have_text('Live Read');expect(screen).to_contain_text('Oversight');expect(screen).to_have_attribute('aria-label','Oversight');expect(screen).to_contain_text('View all 16 reading lenses')
    p.locator('[data-control="ControlGraph"]').click();expect(screen.locator('h1')).to_have_text('Graph');expect(screen.locator('[data-control-graph-host]')).to_be_visible()
    for group,items in [('ControlProduction',['Approvals','Budget']),('ControlContinuity',['Locks','Alerts']),('ControlDelivery',['Rights','Provenance','Captions','Credits'])]:
        for item in items:
            btn=p.locator('#ppControlBody [data-control="Control'+item+'"]')
            if not btn.is_visible():p.locator('[data-pp-nav-group="'+group+'"]').click()
            btn.click();expect(root.locator('h1') if item=='Approvals' else screen.locator('h1')).to_contain_text(item)
    assert p.locator('#ppControlBody [data-control="ControlExport"]').count()==0
    nav('Share','Pitch');expect(root.locator('h1')).to_contain_text('Pitch');nav('Share','Export');expect(root.locator('h1')).to_contain_text('Export')
    nav('Create','Story');expect(root.get_by_label('Outline development notes')).to_have_value('Unsaved navigation fixture only')
    if not p.locator('#ppStudioBody [data-page="Home"]').is_visible():p.locator('[data-pp-nav-group="Studio"]').click()
    p.locator('#ppStudioBody [data-page="Home"]').click()
    p.locator('.home-card[data-page="Storyboard"]').click();expect(root.locator('h1')).to_contain_text('A Fictional Clock · Storyboard')
    nav('Create','Story');expect(root.get_by_label('Outline development notes')).to_have_value('Unsaved navigation fixture only')
    for width in [360,768,1200]:
        p.set_viewport_size({'width':width,'height':900});assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
        assert p.locator('#ppWorkspaceBody').evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
        menu=p.locator('button[aria-controls="nav"]')
        if menu.is_visible() and menu.get_attribute('aria-expanded')!='true':menu.click()
        if not p.locator('[data-pp-terminology]').is_visible():
            if not p.locator('[data-pp-nav-group="Create"]').is_visible():p.locator('[data-pp-nav-group="Workspace"]').click()
            if not p.locator('[data-pp-terminology]').is_visible():p.locator('[data-pp-nav-group="Create"]').click()
        p.locator('[data-pp-terminology]').click();expect(term).to_be_visible();assert term.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
        term.get_by_role('button',name='Close',exact=True).click()
        assert evidence()['writes']==initial['writes']
    after=evidence();assert after['writes']==initial['writes'] and after['first']==initial['first'] and after['second']==initial['second'] and after['legacyAndFenceUntouched'] and after['originalsUnchanged']
    assert not errors,errors;browser.close()
print('PASS #353: Studio order, Select story state, keyboard Terminology and guarded links, Share Bible/Pitch/Export under Oversight, existing routes, no writes, restored unsaved draft, responsive widths and historical fence preserved.')
