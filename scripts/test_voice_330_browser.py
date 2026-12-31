# Fictional native Studio + actual original engine. No provider calls or real media.
import json,sys,urllib.request,wave,hashlib,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base='http://127.0.0.1:'+sys.argv[1]
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
    wav=Path(td)/'technical-fixture.wav';receipt=Path(td)/'technical-fixture.json'
    with wave.open(str(wav),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(48000);f.writeframes(bytes(2284800))
    assert wav.stat().st_size==2284844
    raw={'project':'A Fictional Clock','character':'Iris','provider':'Native OpenAI Sound','voice_id':'synthetic-only-not-provider','sources':{'task_id':'fictional-fixture'},'sha256':{wav.name:hashlib.sha256(wav.read_bytes()).hexdigest()}}
    receipt.write_text(json.dumps(raw))
    browser=pw.chromium.launch(headless=True);page=browser.new_page(viewport={'width':1200,'height':900});page.goto(base)
    page.locator('[data-page="Library"]').first.click();page.get_by_role('button',name='Resume story',exact=True).first.click()
    root=page.locator('#ppSeparateWorkspace')
    def route(group,name):
        nav=page.locator('[data-view="'+name+'"]')
        if not nav.is_visible():
            heading=page.locator('[data-pp-nav-group="'+group+'"]')
            if not heading.count():heading=page.locator('[data-pp-nav-group="'+{'Make':'Assets'}.get(group,group)+'"]')
            heading.click()
        nav.click()
    route('Make','ScratchVoices')
    expect(root.locator('h1')).to_contain_text('Casting')
    expect(root).to_contain_text('0 of 6 voices approved')
    expect(root.locator('.pp-cast-tile')).to_have_count(6)
    if '--cast-portraits' in sys.argv:expect(root.locator('.pp-cast-thumb img')).to_have_count(2)
    expect(root).to_contain_text('No audition attached')
    root.get_by_label('Voice direction',exact=True).fill('Measured and warm')
    root.get_by_role('button',name='Prepare Sound request',exact=True).click()
    box=root.get_by_label('Unsent Sound audition request');expect(box).to_be_visible()
    assert 'Measured and warm' in box.input_value() and 'cast-0' in box.input_value()
    expect(root).to_contain_text('Copy to @Sound')
    assert evidence()['writes']==0
    def attach(w,r):
        root.get_by_role('button',name='Attach audition',exact=True).click()
        root.get_by_label('Original WAV',exact=True).set_input_files(str(w))
        root.get_by_label('Matching private Sound receipt JSON').set_input_files(str(r))
        root.get_by_label('Confirm exact original and receipt for review').check()
        root.get_by_role('button',name='Attach for review').click()
        expect(root.locator('.pp-cast-badge')).to_have_text('Awaiting review',timeout=12000)
    attach(wav,receipt)
    assert evidence()['writes']==2
    route('Edit','Voices')
    expect(root).to_contain_text('Approve the candidate in Casting.')
    expect(root.get_by_role('button',name='Open Casting')).to_be_visible()
    assert not root.get_by_role('button',name='Prepare Sound request',exact=True).count()
    root.get_by_role('button',name='Open Casting').click()
    expect(root).to_contain_text('Awaiting review')
    root.get_by_role('button',name='Play original',exact=True).click()
    expect(root).to_contain_text('Playing original · 23.80 seconds',timeout=12000)
    root.get_by_role('button',name='Stop playback',exact=True).click()
    root.get_by_label('I listened and approve this voice identity, not dialogue fidelity').check()
    root.get_by_role('button',name='Approve voice',exact=True).click()
    expect(root).to_contain_text('1 of 6 voices approved',timeout=10000)
    assert evidence()['writes']==3
    route('Edit','Voices')
    expect(root.locator('.pp-cast-badge')).to_have_text('Approved voice')
    expect(root).to_contain_text('0:00.00 / 0:23.80')
    assert root.locator('audio').count()==0
    assert root.get_by_label('Matching private Sound receipt JSON').count()==0
    root.get_by_role('button',name='Play original',exact=True).click()
    expect(root).to_contain_text('Playing original · 23.80 seconds')
    page.wait_for_function("document.querySelector('#ppSeparateWorkspace progress').value>0")
    root.get_by_role('button',name='Stop playback',exact=True).click()
    root.get_by_role('button',name='Open Casting').click()
    expect(root.locator('.pp-cast-badge')).to_have_text('Approved voice')
    # New same-voice performance candidate is not active in Edit until separately approved.
    newer=Path(td)/'technical-new.wav';b=bytearray(wav.read_bytes());b[44]=1;newer.write_bytes(b)
    newReceipt=Path(td)/'technical-new.json';newReceipt.write_text(json.dumps({**raw,'sources':[{'task_id':'second-fixture'}],'sha256':{newer.name:hashlib.sha256(b).hexdigest()}}))
    attach(newer,newReceipt)
    expect(root).to_contain_text('Existing approved voice stays available in Edit')
    assert evidence()['writes']==5
    route('Edit','Voices')
    expect(root.locator('.pp-cast-badge')).to_have_text('Approved voice')
    expect(root).to_contain_text('1 of 6 voices approved')
    root.locator('.pp-cast-tile').filter(has_text='Evan').click()
    expect(root).to_contain_text('No approved voice yet.')
    expect(root.get_by_role('button',name='Open Casting')).to_be_visible()
    assert evidence()['writes']==5 and evidence()['originalsUnchanged'] and evidence()['legacyAndFenceUntouched']
    for width in [360,768,1200]:
        page.set_viewport_size({'width':width,'height':900});assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2')
    browser.close()
print('PASS: casting portrait rail, manual review handoff, exact single/array receipts, pending candidate, explicit approval, approved-only Edit, Web Audio progress, prior approval preserved, role isolation and responsive widths.')
