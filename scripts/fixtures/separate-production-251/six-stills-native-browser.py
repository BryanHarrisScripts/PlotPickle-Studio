"""Local native fictional six-still chooser, independent lock/readback, cumulative planning. No real data."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import struct,zlib,sys,hashlib
url='http://127.0.0.1:'+sys.argv[1];root=Path(sys.argv[2]);exe=sys.argv[3]
def png(n):
 def chunk(tag,data):return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data)&0xffffffff)
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',2,2,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes([0,n,1,2,3,4,5,0,6,7,8,9,10,11])))+chunk(b'IEND',b'')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True); page=b.new_page(viewport={'width':1200,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
 f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=12000);f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
 sr=f.locator('#ppSeparateWorkspace');sr.get_by_role('button',name='Open shot planning',exact=True).click();sr.get_by_role('button',name='Inspect Editor readiness',exact=True).click();sr.get_by_role('button',name='Reopen production source',exact=True).click();sr.get_by_role('button',name='Opening Still',exact=True).click();f.locator('#ppOpening-shot').wait_for();f.locator('#ppOpening-file').wait_for()
 hashes=[]
 for n,frames in enumerate([120,168,72,120,144,96],1):
  data=png(n);digest=hashlib.sha256(data).hexdigest();hashes.append(digest);path=root/('fictional-shot-%s.png'%n);path.write_bytes(data)
  if n>1:f.locator('#ppOpening-shot').select_option(str(n));f.locator('#ppOpening-status').get_by_text('Choose original PNG.',exact=True).wait_for(timeout=20000)
  f.locator('#ppOpening-file').set_input_files(str(path));f.locator('#ppOpening-status').get_by_text('Local preview; unsaved.',exact=False).wait_for();f.locator('#ppOpening-evidence input').first.uncheck();f.locator('#ppOpening-evidence input').nth(1).check();f.locator('#ppOpening-confirm').check();f.locator('#ppOpening-import').click();f.locator('#ppOpening-status').get_by_text('Original saved; not locked.').wait_for(timeout=20000);assert f.locator('#ppOpening-place').is_disabled();f.locator('#ppOpening-lockConfirm').check();f.locator('#ppOpening-lock').click();f.locator('#ppOpening-status').get_by_text('Creator lock independently verified. PPF unchanged.').wait_for(timeout=20000);f.locator('#ppOpening-frames').select_option(str(frames));f.locator('#ppOpening-place').click();f.locator('#ppOpening-status').get_by_text('Still placed; no render.').wait_for(timeout=20000);assert digest in f.locator('#ppOpening-receipt').inner_text();assert str(frames)+' frames' in f.locator('#ppOpening-receipt').inner_text()
  
  if n>1:f.locator('#ppOpening-shot').select_option('1')
  else:f.locator('#ppOpening-reopen').click()
  f.locator('#ppOpening-status').get_by_text('Exact original reopened.').wait_for(timeout=20000);assert hashes[0] in f.locator('#ppOpening-receipt').inner_text();assert '120 frames' in f.locator('#ppOpening-receipt').inner_text()
 assert not errors,errors;print('PASS six distinct native fictional images and explicit independent lock/placement; S01 unchanged after each subsequent slot');b.close()
