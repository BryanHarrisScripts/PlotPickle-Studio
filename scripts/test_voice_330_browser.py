# Fictional native Studio UI + original engine. No actual Sound provider invocation.
import io,json,sys,urllib.request,wave,hashlib,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base='http://127.0.0.1:'+sys.argv[1]
blocked='--block-media-element' in sys.argv
def evidence():return json.load(urllib.request.urlopen(base+'/evidence'))
with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    wav=Path(td)/'technical-fixture.wav';receipt=Path(td)/'technical-fixture.json'
    with wave.open(str(wav),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(48000);f.writeframes(bytes(2284800))
    assert wav.stat().st_size==2284844
    receipt.write_text(json.dumps({'project':'A Fictional Clock','character':'Iris','provider':'Native OpenAI Sound','voice_id':'synthetic-only-not-provider','sources':[{'task_id':'fictional-fixture'}],'sha256':{wav.name:hashlib.sha256(wav.read_bytes()).hexdigest()}}))
    browser=pw.chromium.launch(headless=True);page=browser.new_page(viewport={'width':1200,'height':900})
    if blocked:
        page.add_init_script("""const original=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');Object.defineProperty(HTMLMediaElement.prototype,'src',{...original,set(value){if(typeof value==='string'&&value.startsWith('data:audio/wav;base64,')){queueMicrotask(()=>this.dispatchEvent(new Event('error')));return;}original.set.call(this,value);}});""")
    page.goto(base)
    page.locator('[data-page="Library"]').first.click()
    page.get_by_role('button',name='Resume story',exact=True).first.click()
    root=page.locator('#ppSeparateWorkspace')
    def route(group,name):
        nav=page.locator('[data-view="'+name+'"]')
        if not nav.is_visible():page.locator('[data-pp-nav-group="'+group+'"]').click()
        nav.click()
    route('Make','ScratchVoices')
    expect(root).to_contain_text('No audition attached')
    assert 'Original profile of Iris' in root.get_by_label('Editable casting brief').input_value()
    assert 'Keep the clock working' in root.get_by_label('Editable casting brief').input_value()
    root.get_by_label('Creative direction (optional)').fill('Measured and warm')
    root.get_by_role('button',name='Prepare Sound audition request').click()
    box=root.get_by_label('Unsent Sound audition request')
    expect(box).to_be_visible()
    assert 'Measured and warm' in box.input_value() and 'cast-0' in box.input_value()
    assert evidence()['writes']==0
    root.get_by_label('Original WAV',exact=True).set_input_files(str(wav))
    root.get_by_label('Matching private Sound receipt JSON').set_input_files(str(receipt))
    player=root.locator('audio')
    expect(player).to_be_visible()
    root.get_by_label('I reviewed and select this exact audition for this character').check()
    root.get_by_role('button',name='Attach reviewed audition').click()
    expect(root).to_contain_text('Saved original audition verified',timeout=10000)
    assert evidence()['writes']==2
    route('Edit','Voices')
    expect(root).to_contain_text('Saved original audition verified')
    expect(player).to_be_visible()
    if blocked:
        expect(root).to_contain_text('Native audio element unavailable')
        assert player.evaluate('n=>n.readyState')==0
        root.get_by_role('button',name='Play original (Web Audio)',exact=True).click()
        expect(root).to_contain_text('Playing original through Web Audio: 23.80 seconds',timeout=10000)
        root.get_by_role('button',name='Stop playback',exact=True).click()
        expect(root).to_contain_text('Playback stopped.')
        root.get_by_role('button',name='Play original (Web Audio)',exact=True).click()
        expect(root).to_contain_text('Playing original through Web Audio: 23.80 seconds')
    else:
        page.wait_for_function("document.querySelector('#ppSeparateWorkspace audio').readyState>=1")
        assert 23.79<=player.evaluate('n=>n.duration')<=23.81
        assert player.get_attribute('src').startswith('data:audio/wav;base64,')
        expect(root).to_contain_text('Audio decoded: 23.80 seconds')
    root.get_by_role('button',name='Prepare Sound audition request').click()
    expect(box).to_be_visible()
    assert 'Reuse ONLY the exact prior voice' in box.input_value()
    root.get_by_label('Choose saved character').select_option('cast-1')
    expect(root).to_contain_text('No audition attached')
    expect(root.get_by_role('button',name='Play original (Web Audio)',exact=True)).to_be_disabled()
    expect(root.get_by_role('button',name='Stop playback',exact=True)).to_be_disabled()
    root.get_by_label('Creative direction (optional)').fill('Direct and clipped')
    root.get_by_role('button',name='Prepare Sound audition request').click()
    expect(box).to_be_visible()
    assert 'cast-1' in box.input_value() and 'synthetic-only-not-provider' not in box.input_value()
    assert evidence()['writes']==2 and evidence()['originalsUnchanged'] and evidence()['legacyAndFenceUntouched']
    for width in [360,768,1200]:
        page.set_viewport_size({'width':width,'height':900});assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2')
    browser.close()
print('PASS: '+('blocked media element; real Web Audio decode/play/stop' if blocked else 'normal HTML media decode')+'; original WAV, Final reopen, role isolation, responsive widths; provider unverified.')
