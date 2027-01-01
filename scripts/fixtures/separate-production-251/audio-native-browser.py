"""Isolated real browser + scoped worker. Fixture is diagnostic PCM, not music."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,os,json,hashlib,subprocess,tempfile,time
u='http://127.0.0.1:'+sys.argv[1];root=Path(tempfile.mkdtemp(prefix='pp352-local-audio-'))
wav=root/'diagnostic.wav';receipt=root/'diagnostic.json'
subprocess.run(['ffmpeg','-nostdin','-v','error','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','3','-c:a','pcm_s16le',str(wav)],check=True)
pcm=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(wav),'-f','s16le','-acodec','pcm_s16le','-'])
pr=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(wav)]))['streams'][0]
h=hashlib.sha256(wav.read_bytes()).hexdigest();ev={'fullDecode':True,'decoder':'ffmpeg','mediaSha256':h,'sampleRate':int(pr['sample_rate']),'channels':pr['channels'],'samples':len(pcm)//(2*pr['channels'])};receipt.write_text(json.dumps(ev))
assert ev['samples']==144000 and ev['sampleRate']==48000
bad=root/'wrong.json';bad.write_text(json.dumps(dict(ev,mediaSha256='0'*64)))
invalid=root/'invalid.wav';data=bytearray(wav.read_bytes());data[20:22]=b'\x03\x00';invalid.write_bytes(data);badpcm=root/'invalid.json';badpcm.write_text(json.dumps(dict(ev,mediaSha256=hashlib.sha256(data).hexdigest())))
big=root/'oversize.wav';big.write_bytes(b'0'*8388609)
def evidence(page):return page.request.get(u+'/evidence').json()
def editor(page):
 page.goto(u);f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=15000)
 if not f.locator('#ppStudioBody [data-page="Library"]').is_visible():f.locator('#toggle').click()
 f.locator('#ppStudioBody [data-page="Library"]').click();f.get_by_role('button',name='Resume story',exact=True).first.click();f.locator('.pp-map').wait_for(timeout=20000)
 nav=f.locator('[data-view="Editor"]')
 if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
 if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
 nav.click();ed=f.locator('.pp-et');expect(ed.locator('.pe-sum')).to_contain_text('2 planned stills',timeout=20000);return f,ed
def selected(ed):
 ed.locator('.pe-clip').nth(1).click();ed.get_by_text('Source sound',exact=True).click()
 d=ed.get_by_text('Source sound',exact=True).locator('..');expect(d.get_by_label('PCM WAV + FFmpeg decode receipt')).to_be_enabled(timeout=30000);return d
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2],headless=True)
 page=b.new_page(viewport={'width':1440,'height':1000});f,ed=editor(page);d=selected(ed)
 start=time.monotonic();pick=d.get_by_label('PCM WAV + FFmpeg decode receipt')
 for pair,err in [([wav,bad],'Exact PCM and FFmpeg evidence differ'),([invalid,badpcm],'Exact PCM and FFmpeg evidence differ'),([big,receipt],'Choose one WAV up to 8 MiB')]:
  pick.set_input_files([str(x) for x in pair]);expect(d.get_by_text(err,exact=False)).to_be_visible(timeout=20000);assert d.get_by_role('button',name='Save reviewed audio').is_disabled() and evidence(page)['unchanged']
 pick.set_input_files([str(wav),str(receipt)]);expect(d.get_by_text('Local original only. Listen before Save.',exact=False)).to_be_visible(timeout=20000)
 assert evidence(page)['unchanged'];d.get_by_role('button',name='Play original').click();expect(d.get_by_role('button',name='Pause')).to_be_visible(timeout=10000);expect(d.get_by_role('button',name='Play original')).to_be_visible(timeout=10000)
 print('PASS actual Web Audio original audition; zero writes for three invalid cases and preview',flush=True)
 d.get_by_role('button',name='Save reviewed audio').click();expect(d.get_by_text('Exact saved original reopened',exact=False)).to_be_visible(timeout=60000)
 assert d.get_by_role('button',name='Place locked audio').is_disabled()
 d.get_by_role('button',name='Approve & lock audio').click();expect(d.get_by_text('Creator locked exact audio',exact=False)).to_be_visible(timeout=30000)
 d.get_by_label('Track').select_option('ambience');d.get_by_label('Start frame').fill('125');d.get_by_label('Duration frames').fill('24');d.get_by_label('Source-in frame').fill('6');d.get_by_label('Gain dB').fill('-12')
 d.get_by_role('button',name='Place locked audio').click();expect(ed.locator('.pe-track').filter(has_text='Ambience')).to_contain_text('1',timeout=60000)
 assert ed.locator('.pe-clip').count()==2 and ed.locator('.pe-track').all_text_contents()==['Tracks','Video2','Dialogue1','Action0','Foley0','Ambience1','Music0']
 assert ed.get_by_role('button',name='Play cut').is_disabled()
 print('PASS actual native Register/independent reopen/explicit lock/24-frame ambience placement',round(time.monotonic()-start,1),'seconds including invalid preflight and playback',flush=True)
 page.close();page=b.new_page(viewport={'width':360,'height':780});f,ed=editor(page);d=selected(ed)
 d.get_by_label('Saved originals for selected shot').select_option(label='Sound · B01 · S02')
 d.get_by_role('button',name='Reopen saved audio').click();expect(d.get_by_text('Exact saved original reopened · ambience placed',exact=False)).to_be_visible(timeout=30000)
 assert d.get_by_label('Track').input_value()=='ambience' and d.get_by_label('Start frame').input_value()=='125' and d.get_by_label('Duration frames').input_value()=='24' and d.get_by_label('Source-in frame').input_value()=='6' and d.get_by_label('Gain dB').input_value()=='-12'
 assert d.get_by_role('button',name='Place locked audio').is_disabled()
 assert f.locator('html').evaluate('n=>n.scrollWidth<=n.clientWidth+1')
 page.screenshot(path=str(root/'mobile-reopen.png'))
 print('PASS independent fresh mobile reopen of exact placement offsets/gain, no duplicate placement; 360px no overflow',flush=True)
 page.close();page=b.new_page(viewport={'width':1440,'height':1000});f,ed=editor(page)
 for j,track in enumerate(['foley','music']):
  d=selected(ed);w=root/(track+'.wav');jfile=root/(track+'.json')
  subprocess.run(['ffmpeg','-nostdin','-v','error','-f','lavfi','-i','sine=frequency=%d:sample_rate=48000'%(660+j*220),'-t','2','-c:a','pcm_s16le',str(w)],check=True)
  raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(w),'-f','s16le','-acodec','pcm_s16le','-']);jfile.write_text(json.dumps(dict(ev,mediaSha256=hashlib.sha256(w.read_bytes()).hexdigest(),samples=len(raw)//2)))
  d.get_by_label('PCM WAV + FFmpeg decode receipt').set_input_files([str(w),str(jfile)]);expect(d.get_by_text('Local original only. Listen before Save.',exact=False)).to_be_visible(timeout=20000)
  d.get_by_label('Audio label').fill('Fictional '+track)
  d.get_by_role('button',name='Save reviewed audio').click();expect(d.get_by_text('Exact saved original reopened',exact=False)).to_be_visible(timeout=60000)
  d.get_by_role('button',name='Approve & lock audio').click();expect(d.get_by_text('Creator locked exact audio',exact=False)).to_be_visible(timeout=30000)
  d.get_by_label('Track').select_option(track);d.get_by_label('Start frame').fill(str(130+j));d.get_by_label('Duration frames').fill('12');d.get_by_label('Source-in frame').fill(str(2+j));d.get_by_label('Gain dB').fill(str(-9-j))
  d.get_by_role('button',name='Place locked audio').click();expect(ed.locator('.pe-track').filter(has_text=track.title())).to_contain_text('1',timeout=60000)
  print('PASS actual native placed',track,'on correct lane',flush=True)
 assert ed.locator('.pe-track').all_text_contents()==['Tracks','Video2','Dialogue1','Action0','Foley1','Ambience1','Music1']
 page.close();page=b.new_page(viewport={'width':1440,'height':1000});f,ed=editor(page)
 assert ed.locator('.pe-track').all_text_contents()==['Tracks','Video2','Dialogue1','Action0','Foley1','Ambience1','Music1']
 for track,st,du,si,gain in [('foley',130,12,2,-9),('music',131,12,3,-10)]:
  d=selected(ed);d.get_by_label('Saved originals for selected shot').select_option(label='Fictional '+track);d.get_by_role('button',name='Reopen saved audio').click();expect(d.get_by_text('Exact saved original reopened · '+track+' placed',exact=False)).to_be_visible(timeout=30000)
  assert [d.get_by_label(k).input_value() for k in ['Track','Start frame','Duration frames','Source-in frame','Gain dB']]==[track,str(st),str(du),str(si),str(gain)]
  assert d.get_by_role('button',name='Place locked audio').is_disabled()
  d.get_by_text('Source sound',exact=True).click()
 print('PASS fresh desktop exact three lanes, all old picture/Dialogue retained',flush=True)
 g=f.locator('[data-control="ControlGraph"]')
 if not g.is_visible() and f.locator('[data-pp-nav-group="Control"]').is_visible():f.locator('[data-pp-nav-group="Control"]').click()
 if not g.is_visible() and f.locator('[data-pp-nav-group="Oversight"]').is_visible():f.locator('[data-pp-nav-group="Oversight"]').click()
 g.wait_for(timeout=10000);g.click();f.get_by_label('Craft question').fill('eye trace');f.get_by_label('Production stage').select_option('Edit');f.get_by_role('button',name='Find references',exact=True).click();expect(f.get_by_text('Editorial attention and expressive cuts',exact=False).first).to_be_visible(timeout=15000)
 assert f.get_by_text('Retrieved for consideration only.',exact=False).is_visible()
 print('PASS actual Graph after lossless dictionary reorder; diagnostic audio SHA',h,'evidence',str(root),flush=True)
 b.close()

