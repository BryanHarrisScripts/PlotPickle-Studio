"""Exact fictional native correction workflow. No real data."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,hashlib
url='http://127.0.0.1:'+sys.argv[1];root=Path(sys.argv[2]);exe=sys.argv[3]
old=root/'fictional-shot-3.png';replacement=root/'opening-synthetic.png'
d=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True);page=b.new_page(viewport={'width':1200,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
 f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=12000);f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
 sr=f.locator('#ppSeparateWorkspace');sr.get_by_role('button',name='Open shot planning',exact=True).click();sr.get_by_role('button',name='Inspect Editor readiness',exact=True).click();sr.get_by_role('button',name='Reopen production source',exact=True).click();sr.get_by_role('button',name='Opening Still',exact=True).click()
 status=f.locator('#ppOpening-status');receipt=f.locator('#ppOpening-receipt');status.get_by_text('Exact original reopened.').wait_for(timeout=20000)
 assert d(old) in receipt.inner_text() and 'Locked: true' in receipt.inner_text() and '120 frames' in receipt.inner_text();assert f.locator('#ppOpening-replace').is_hidden()
 f.locator('#ppOpening-shot').select_option('2');receipt.get_by_text('Locked: false',exact=False).wait_for(timeout=20000);status.get_by_text('Exact original reopened.').wait_for(timeout=20000);assert d(old) in receipt.inner_text() and 'Locked: false' in receipt.inner_text() and 'Verified draft still' not in receipt.inner_text()
 f.locator('#ppOpening-replace').click();f.locator('#ppOpening-want').fill(d(replacement));f.locator('#ppOpening-file').set_input_files(str(old));status.get_by_text('Local preview; unsaved.',exact=False).wait_for();assert f.locator('#ppOpening-confirm').is_disabled();assert f.locator('#ppOpening-import').is_disabled()
 f.locator('#ppOpening-file').set_input_files(str(replacement));status.get_by_text(d(replacement),exact=False).wait_for();f.locator('#ppOpening-evidence input').nth(1).check();f.locator('#ppOpening-frames').select_option('168');f.locator('#ppOpening-confirm').check();f.locator('#ppOpening-import').click();status.get_by_text('Original saved; not locked.').wait_for(timeout=60000)
 assert d(replacement) in receipt.inner_text() and 'Locked: false' in receipt.inner_text();assert f.locator('#ppOpening-frames').input_value()=='168';assert f.locator('#ppOpening-place').is_disabled()
 f.locator('#ppOpening-lockConfirm').check();f.locator('#ppOpening-lock').click();status.get_by_text('Creator lock independently verified. PPF unchanged.').wait_for(timeout=30000);assert f.locator('#ppOpening-frames').input_value()=='168';f.locator('#ppOpening-place').click();status.get_by_text('Still placed; no render.').wait_for(timeout=30000);assert '168 frames' in receipt.inner_text()
 f.locator('#ppOpening-reopen').click();status.get_by_text('Exact original reopened.').wait_for(timeout=60000);assert d(replacement) in receipt.inner_text() and 'Locked: true' in receipt.inner_text() and '168 frames' in receipt.inner_text()
 f.locator('#ppOpening-shot').select_option('1');receipt.get_by_text('120 frames',exact=False).wait_for(timeout=20000);status.get_by_text('Exact original reopened.').wait_for(timeout=30000);assert d(old) in receipt.inner_text() and 'Locked: true' in receipt.inner_text() and '120 frames' in receipt.inner_text();assert f.locator('#ppOpening-replace').is_hidden();assert not errors,errors
 print('PASS native correction rejects mismatched approved SHA, exact full-size replacement, independently locked and placed, S01 exact preserved');b.close()
