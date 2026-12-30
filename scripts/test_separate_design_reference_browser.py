"""Fictional fixture, actual native Library -> Gallery -> detail -> upload and reopen."""
import hashlib, io, json, urllib.request, sys
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:'+sys.argv[1]
exe=sys.argv[2] if len(sys.argv)>2 else None

def picture(index,fmt):
    image=Image.new('RGB',(166,110),('#7d5793','#bacea1','#f3ae42','#243047')[index])
    draw=ImageDraw.Draw(image)
    draw.ellipse((55,10,111,66),fill='#e0d1af')
    draw.rectangle((40,72,126,108),fill='#213c44')
    if index==3:
        # Deterministic ~2.95 MB fictional PNG exercises the original-byte transport.
        image=Image.frombytes('RGB',(1024,960),hashlib.shake_256(b'fictional design transport QA').digest(1024*960*3))
    out=io.BytesIO()
    image.save(out,fmt)
    if index==3: assert 2750000<len(out.getvalue())<4194304
    return {'name':'fictional-reference-'+str(index)+'.'+{'PNG':'png','JPEG':'jpg','WEBP':'webp'}[fmt],
        'mimeType':'image/'+fmt.lower(),'buffer':out.getvalue()}

def evidence():
    return json.load(urllib.request.urlopen(base+'/evidence'))

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=exe)
    page=browser.new_page(viewport={'width':1200,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base)
    page.locator('[data-page="Library"]').first.click()
    page.get_by_role('button',name='Open separate story',exact=True).first.click()
    root=page.locator('#ppSeparateWorkspace')
    expect(root.locator('h1')).to_contain_text('A Fictional Clock')
    def route(name):
        btn=page.locator('[data-view="'+name+'"]')
        if not btn.is_visible():
            page.locator('[data-pp-nav-group="Design"]').click()
        btn.click()
        expect(root.locator('h1')).to_contain_text(name)
    def tile(label):
        return root.locator('.pp-design-tile:visible').filter(has=page.locator('strong',has_text=label)).first
    def attach(index,fmt):
        box=root.locator('.pp-private-artwork:visible').last
        box.get_by_label('Choose existing PNG, JPEG or WebP original').set_input_files(picture(index,fmt))
        box.get_by_role('button',name='Attach selected image').click()
        expect(box).to_contain_text('confirm its exact target')
        box.get_by_label('Attach selected original to this exact target for review').check()
        box.get_by_role('button',name='Attach selected image').click()
        expect(root.locator('[data-separate-status]')).to_contain_text('Existing design image attached and independently verified')
    def assertImage(label,width=166,height=110):
        t=tile(label)
        img=t.locator('[data-verified-image="true"] img')
        expect(img).to_be_visible()
        assert img.evaluate('(i,d)=>i.complete && i.naturalWidth===d[0] && i.naturalHeight===d[1]',[width,height])
        t.click()
        box=root.locator('.pp-private-artwork:visible').last
        expect(box).to_contain_text('Verified displayed originals: 1 of 1')
        expect(box.locator('img')).to_be_visible()
    route('Characters')
    tile('Iris').click()
    attach(0,'PNG')
    assertImage('Iris')
    route('Lookbook')
    tile('Lighting').click()
    attach(1,'JPEG')
    assertImage('Lighting')
    route('Wardrobe')
    tile('Iris').click()
    attach(2,'WEBP')
    assertImage('Iris')
    route('World')
    tile('INT. CLOCK SHOP').click()
    attach(3,'PNG')
    assertImage('INT. CLOCK SHOP',1024,960)
    root.get_by_role('button',name='Refresh saved workspace',exact=True).click()
    # Reload/readback is independent of in-memory original file inputs.
    expect(tile('INT. CLOCK SHOP').locator('img')).to_be_visible()
    route('Characters')
    expect(tile('Iris').locator('img')).to_be_visible()
    expect(tile('Evan').locator('img')).to_have_count(0)
    for width in [360,768,1200]:
        page.set_viewport_size({'width':width,'height':900})
        assert root.evaluate('(n)=>n.scrollWidth<=n.clientWidth+2'),width
    result=evidence()
    assert result['writes']==8 and result['originalsUnchanged'] and result['legacyAndFenceUntouched'],result
    assert result['first']['sections']['Characters']['approved'] is None
    root.get_by_role('button',name='Return to Library',exact=True).click()
    page.get_by_role('button',name='Open separate story',exact=True).nth(1).click()
    route('Characters')
    expect(tile('Other cast')).to_be_visible()
    expect(root.locator('img')).to_have_count(0)
    assert not errors,errors
    browser.close()
print('PASS: authenticated local native UI, all four original image galleries, PNG/JPEG/WebP decode including ~2.95 MB original PNG, separate saved readback, exact target confirmation, second story isolation; original PPF/fence unchanged.')


