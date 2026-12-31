import hashlib,json,struct,zlib,sys,urllib.request,time
from pathlib import Path
from playwright.sync_api import sync_playwright
url='http://127.0.0.1:'+sys.argv[1]; root=Path(sys.argv[2]); exe=sys.argv[3]
def evidence():return json.load(urllib.request.urlopen(url+'/evidence'))
e=evidence(); scope=e['scope']; pin=e['pair']['acceptedPin']; ids=e['sourceIds']
def png(n):
 w=h=930 if n in [4,23] else 128
 def chunk(tag,data):return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data)&0xffffffff)
 raw=b''.join(b'\x00'+bytes((x+y+n+z*17)%256 for x in range(w) for z in range(3)) for y in range(h))
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,0))+chunk(b'IEND',b'')
rows=[];paths={}
for n in range(1,24):
 path=root/('fictional-batch-S%02d.png'%n); data=png(n);path.write_bytes(data);paths[n]=path
 rows.append(dict(shot=n,filename=path.name,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),frames={4:192,5:240,6:480,7:216}.get(n,[120,168,72,96,144][(n-1)%5]),passageIds=ids))
def manifest(rs, **over):
 m=dict(schema='plotpickle.opening-batch.v1',acceptedPin=pin,screenplayRevision=scope['expectedScreenplayRevision'],screenplaySha256=scope['expectedScreenplaySha256'],block=1,miniBlock=1,rows=rs);m.update(over)
 path=root/'fictional-approved-selection.json';path.write_text(json.dumps(m),encoding='utf8');return path
def files(rs,m):return [str(m)]+[str(paths[r['shot']]) for r in rs]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,headless=True);page=browser.new_page(viewport={'width':1200,'height':900});errors=[];page.on('pageerror',lambda x:errors.append(str(x)));page.goto(url)
 f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=12000);f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
 sr=f.locator('#ppSeparateWorkspace');sr.get_by_role('button',name='Open shot planning',exact=True).click();sr.get_by_role('button',name='Inspect Editor readiness',exact=True).click();sr.get_by_role('button',name='Reopen production source',exact=True).click();sr.get_by_role('button',name='Opening Still',exact=True).click()
 st=f.locator('#ppOpening-status'); st.get_by_text('Choose reviewed original PNG.',exact=True).wait_for(timeout=20000)
 f.get_by_text('Batch import (up to 20)',exact=True).click(); inp=f.locator('#ppOpening-batch'); msg=f.locator('#ppOpening-batchRows'); go=f.locator('#ppOpening-batchImport')
 # Three prior originals, then independent creator lock/place, source remains unchanged.
 prior=rows[:3];inp.set_input_files(files(prior,manifest(prior)));msg.get_by_text('SHA matched',exact=False).wait_for(timeout=30000);go.click();st.get_by_text('Batch saved/skipped; no lock or placement.',exact=True).wait_for(timeout=120000)
 for n,r in enumerate(prior,1):
  if n>1:f.locator('#ppOpening-shot').select_option(str(n));st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=20000)
  assert r['sha256'] in f.locator('#ppOpening-receipt').inner_text() and 'Locked: false' in f.locator('#ppOpening-receipt').inner_text();assert f.locator('#ppOpening-frames').input_value()==str(r['frames'])
  f.locator('#ppOpening-lockConfirm').check();f.locator('#ppOpening-lock').click();st.get_by_text('Creator lock independently verified. PPF unchanged.',exact=True).wait_for(timeout=30000);f.locator('#ppOpening-place').click();st.get_by_text('Still placed; no render.',exact=True).wait_for(timeout=30000)
 before=evidence()['writeCount']; selection=rows[3:13]
 bad=[dict(r) for r in selection];bad[-1]['sha256']='0'*64
 inp.set_input_files(files(bad,manifest(bad)));msg.get_by_text('Wrong original:',exact=False).wait_for(timeout=30000);assert go.is_disabled() and evidence()['writeCount']==before
 wrong=manifest(selection,screenplaySha256='0'*64);inp.set_input_files(files(selection,wrong));msg.get_by_text('Source, manifest or selection differs',exact=False).wait_for(timeout=30000);assert go.is_disabled() and evidence()['writeCount']==before
 dup=[dict(r) for r in selection];dup[-1]['shot']=dup[0]['shot'];inp.set_input_files([str(manifest(dup))]+[str(paths[r['shot']]) for r in selection]);msg.get_by_text('Invalid/duplicate row',exact=False).wait_for(timeout=30000);assert go.is_disabled() and evidence()['writeCount']==before
 for invalid in [48,71,73,481,504,480.5]:
  outside=[dict(r) for r in selection];outside[-1]['frames']=invalid;inp.set_input_files(files(outside,manifest(outside)));msg.get_by_text('Invalid/duplicate row',exact=False).wait_for(timeout=30000);assert go.is_disabled() and evidence()['writeCount']==before
 inp.set_input_files(files(selection,manifest(selection)));msg.get_by_text('SHA matched',exact=False).wait_for(timeout=30000);assert msg.inner_text().count('SHA matched')==10
 # 20 exact ones, fail deliberately after five registrations then resume same selection.
 rs=rows[3:23];inp.set_input_files(files(rs,manifest(rs)));msg.get_by_text('SHA matched',exact=False).wait_for(timeout=30000);assert msg.inner_text().count('SHA matched')==20
 go.click();st.get_by_text('Fictional transfer interrupted',exact=False).wait_for(timeout=180000);assert msg.inner_text().count('Saved; verified, unlocked')==5
 go.click();st.get_by_text('Batch saved/skipped; no lock or placement.',exact=True).wait_for(timeout=240000);assert msg.inner_text().count('Verified; skipped')==5 and msg.inner_text().count('Saved; verified, unlocked')==15
 for n in [1,2,3,4,23]:
  f.locator('#ppOpening-shot').select_option(str(n));r=rows[n-1];f.locator('#ppOpening-receipt').get_by_text(r['sha256'],exact=False).wait_for(timeout=30000);f.locator('#ppOpening-shot:not([disabled])').wait_for(timeout=30000);st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000);rec=f.locator('#ppOpening-receipt').inner_text();assert r['sha256'] in rec;assert ('Locked: true' if n<=3 else 'Locked: false') in rec
  if n<=3:assert str(r['frames'])+' frames' in rec
  else:assert 'Verified draft still' not in rec
 for n in [4,5,6,7]:
  r=rows[n-1];f.locator('#ppOpening-shot').select_option(str(n));f.locator('#ppOpening-receipt').get_by_text(r['sha256'],exact=False).wait_for(timeout=30000);f.locator('#ppOpening-shot:not([disabled])').wait_for(timeout=30000);assert f.locator('#ppOpening-frames').input_value()==str(r['frames']);f.locator('#ppOpening-lockConfirm').check();f.locator('#ppOpening-lock').click();st.get_by_text('Creator lock independently verified. PPF unchanged.',exact=True).wait_for(timeout=30000);f.locator('#ppOpening-place').click();st.get_by_text('Still placed; no render.',exact=True).wait_for(timeout=30000);f.locator('#ppOpening-reopen').click();st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000);rec=f.locator('#ppOpening-receipt').inner_text();assert r['sha256'] in rec and 'Locked: true' in rec and str(r['frames'])+' frames' in rec
 f.locator('#ppOpening-shot').select_option('1');f.locator('#ppOpening-receipt').get_by_text(rows[0]['sha256'],exact=False).wait_for(timeout=30000);f.locator('#ppOpening-shot:not([disabled])').wait_for(timeout=30000);st.get_by_text('Exact original reopened.',exact=True).wait_for(timeout=30000);assert f.locator('#ppOpening-frames option').evaluate_all('(es)=>es.filter(e=>!e.disabled).map(e=>Number(e.value))')==[72,120], 'S01 long option still enabled';assert rows[0]['sha256'] in f.locator('#ppOpening-receipt').inner_text()
 assert not errors,errors
 print('PASS exact 192,240,480,216 frames independently locked/placed/reopened; boundary rejections; S01 guard preserved. PASS 10-file and 20-file exact preview, wrong hash/source/duplicate zero writes, five-prefix interrupted, exact retry skip and 15 remaining; S01–03 independently unchanged, all 20 unlocked immediately after import. Full-size 2.6 MB originals S04 & S23.');browser.close()
