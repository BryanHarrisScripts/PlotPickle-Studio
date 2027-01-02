# Read-only synthetic browser QA. Args: local host port, headless Chromium executable.
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,sys
url='http://127.0.0.1:'+sys.argv[1]
out=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2],headless=True)
 page=b.new_page(viewport={'width':1440,'height':1000});page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 evidence=lambda:page.request.get(url+'/evidence').json()
 def mode(m): page.request.get(url+'/behavior/'+m)
 def opens(start):return [r for r in evidence()['log'][start:] if r['name']=='open_separate_opening_still']
 page.goto(url); f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=20000)
 f.locator('#ppStudioBody [data-page="Library"]').click()
 f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click()
 sr=f.locator('#ppSeparateWorkspace'); sr.get_by_role('button',name='Review storyboard stills',exact=True).wait_for(timeout=20000)
 # delayed initial open: only one scope open, no competing editor motion or source read
 n=len(evidence()['log']); mode('slow');sr.get_by_role('button',name='Review storyboard stills',exact=True).click()
 sr.get_by_text('Opening exact selected still review…',exact=True).wait_for(timeout=10000)
 assert 'preview paused' in sr.locator('.pe-image').inner_text()
 assert len(opens(n))==1
 sr.get_by_text('Selected still review open; original status is shown below.',exact=True).wait_for(timeout=15000)
 assert len(opens(n))==1
 assert f.locator('#ppOpening-status').inner_text()=='Exact original reopened.'
 out.append({'case':'delayed selected review','opens':opens(n),'writes':evidence()['writes']})
 # close -> normal Editor preview and script for second placed shot, then explicit review same slot
 sr.get_by_role('button',name='Return to Editor',exact=True).click()
 sr.locator('.pe-clip').nth(1).click();expect(sr.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=20000); expect(sr.locator('.pe-script-copy')).to_be_visible(timeout=20000)
 assert 'B01 · S02' in sr.locator('.pe-ins').inner_text()
 n=len(evidence()['log']);mode('fail');sr.get_by_role('button',name='Review original',exact=True).click();sr.get_by_text('Review unavailable: Fictional delayed review unavailable',exact=False).wait_for(timeout=10000)
 assert sr.get_by_role('button',name='Review still · B01 / MB01',exact=True).is_enabled();assert len(opens(n))==1
 assert not f.locator('#ppOpening-import').count()
 out.append({'case':'failed selected review','opens':opens(n),'visibleError':True})
 # retry explicit user action, then close before delayed source response and verify no stale panel.
 n=len(evidence()['log']);mode('slow');sr.get_by_role('button',name='Review still · B01 / MB01',exact=True).click();sr.get_by_text('Opening exact selected still review…',exact=True).wait_for(timeout=10000);sr.get_by_role('button',name='Return to Editor',exact=True).click()
 # return to Editor should recover preview without stale reopened panel
 expect(sr.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=20000)
 page.wait_for_timeout(1800)
 assert not f.locator('#ppOpening-import').count()
 out.append({'case':'closed delayed response','opens':opens(n),'staleDiscarded':True})
 # verify source other selection and exact review after closing, no accidental duplicate
 sr.locator('.pe-clip').nth(1).click();expect(sr.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=20000)
 n=len(evidence()['log']);sr.get_by_role('button',name='Review original',exact=True).click();sr.get_by_text('Selected still review open; original status is shown below.',exact=True).wait_for(timeout=15000)
 assert len(opens(n))==1 and opens(n)[0]['shot']==2
 assert f.locator('#ppOpening-shot').input_value()=='2'
 assert f.locator('#ppOpening-receipt').text_content().find('Locked: true')>=0
 assert f.locator('#ppOpening-replace').is_hidden()
 out.append({'case':'other selection after close','opens':opens(n),'lockedPreserved':True})
  # close a read-only initial original-byte check while still pending, then ensure stale range cannot remount.
 sr.get_by_role('button',name='Return to Editor',exact=True).click();expect(sr.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=20000)
 n=len(evidence()['log']);mode('slow-range');sr.get_by_role('button',name='Review original',exact=True).click();sr.get_by_text('Checking selected original bytes; see review progress below.',exact=True).wait_for(timeout=10000)
 assert f.locator('#ppOpening-shot').is_disabled()
 sr.get_by_role('button',name='Return to Editor',exact=True).click()
 expect(sr.locator('.pe-ins')).to_contain_text('Planned · verified original',timeout=20000)
 page.wait_for_timeout(1800);assert f.locator('#ppOpening-import').count()==0
 out.append({'case':'closed initial byte read','opens':opens(n),'staleRangeDiscarded':True})
 assert evidence()['writes']==0 and not errs,errs
 out.append({'writes':0,'errors':errs,'allOpenCalls':opens(0)})
 print(json.dumps(out,indent=2));b.close()
