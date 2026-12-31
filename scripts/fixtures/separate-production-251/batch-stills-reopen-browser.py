import hashlib,json,sys,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
url='http://127.0.0.1:'+sys.argv[1];root=Path(sys.argv[2]);exe=sys.argv[3]
def evidence():return json.load(urllib.request.urlopen(url+'/evidence'))
e=evidence();before=e['writeCount'];m=root/'fictional-approved-selection.json';manifest=json.loads(m.read_text());manifestrows=manifest['rows'];paths=[root/r['filename'] for r in manifestrows]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True);page=b.new_page(viewport={'width':1200,'height':900});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.goto(url)
 f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=12000);f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
 sr=f.locator('#ppSeparateWorkspace');sr.get_by_role('button',name='Open shot planning',exact=True).click();sr.get_by_role('button',name='Inspect Editor readiness',exact=True).click();sr.get_by_role('button',name='Reopen production source',exact=True).click();sr.get_by_role('button',name='Opening Still',exact=True).click()
 st=f.locator('#ppOpening-status');receipt=f.locator('#ppOpening-receipt');shot=f.locator('#ppOpening-shot');st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000)
 for n in range(1,24):
  if n!=1:shot.select_option(str(n))
  path=root/('fictional-batch-S%02d.png'%n);sha=hashlib.sha256(path.read_bytes()).hexdigest();receipt.get_by_text(sha,exact=False).wait_for(timeout=30000);f.locator('#ppOpening-shot:not([disabled])').wait_for(timeout=30000);st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000)
  if n==1:
   values=f.locator('#ppOpening-frames option').evaluate_all('(es)=>es.map(e=>[e.value,e.disabled])');print('S01 duration choices',values);assert [int(v[0]) for v in values if not v[1]]==[72,120]
  rec=receipt.inner_text();assert sha in rec and ('Locked: true' if n<=7 else 'Locked: false') in rec,(n,rec)
  if n<=7:assert str([120,168,72,192,240,480,216][n-1])+' frames' in rec
  else:assert 'Verified draft still' not in rec
 assert evidence()['writeCount']==before
 f.get_by_text('Batch import (up to 20)',exact=True).click();f.locator('#ppOpening-batch').set_input_files([str(m)]+[str(x) for x in paths]);msg=f.locator('#ppOpening-batchRows');msg.get_by_text('Already saved; verify',exact=False).wait_for(timeout=30000);assert msg.inner_text().count('Already saved; verify')==20
 f.locator('#ppOpening-batchImport').click();st.get_by_text('Batch saved/skipped; no lock or placement.',exact=True).wait_for(timeout=120000);assert msg.inner_text().count('Verified; skipped')==20 and evidence()['writeCount']==before
 assert not errs,errs; print('PASS all 23 independently reopened, prior S01/02/03 locked 120/168/72 frames unchanged, S04–S07 independently reopen exact 192/240/480/216 frames, S08–S23 remain unlocked/unplaced; all 20 replay skipped, zero additional writes');b.close()
