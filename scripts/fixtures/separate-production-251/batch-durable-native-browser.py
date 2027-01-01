import hashlib,json,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
url='http://127.0.0.1:'+sys.argv[1];root=Path(sys.argv[2]);out=Path(sys.argv[3]);exe=sys.argv[4];files=root/'fictional-picker'
manifest=files/'FICTIONAL_PERF_B02_MB01_20-Approved-Selection.json';data=json.loads(manifest.read_text());rows=data['rows'];assert len(rows)==20
assert all(hashlib.sha256((files/r['filename']).read_bytes()).hexdigest()==r['sha256'] and (files/r['filename']).stat().st_size==r['bytes'] for r in rows)
def ev():return json.load(urllib.request.urlopen(url+'/evidence',timeout=120))
def wait_rows(msg,label,count,seconds=60):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if msg.inner_text().count(label)==count:return
  time.sleep(.1)
 raise AssertionError((label,count,msg.inner_text()))
def rpc(name,args,allow_error=False):
 b=json.dumps(dict(jsonrpc='2.0',id=7,method='tools/call',params=dict(name=name,arguments=args))).encode()
 j=json.load(urllib.request.urlopen(urllib.request.Request(url+'/rpc',data=b,headers={'Content-Type':'application/json'}),timeout=180))['result']
 if allow_error:assert j.get('isError'),j;return j
 assert not j.get('isError'),j
 return j['structuredContent']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,headless=True);page=browser.new_page(viewport={'width':1440,'height':1080});errors=[];page.on('pageerror',lambda x:errors.append(str(x)));page.goto(url)
 f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=30000);f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click();f.locator('.pp-map').wait_for(timeout=30000)
 f.locator('.pp-map .pair [data-map="b2"]').click();f.locator('.pp-map [data-map="m1"]').click();f.locator('.pp-map [data-map="p1"]').click()
 f.get_by_role('heading',name='Storyboard stills B02 / MB01').wait_for(timeout=30000)
 st=f.locator('#ppOpening-status');st.get_by_text('Choose reviewed original PNG.',exact=True).wait_for(timeout=30000)
 f.get_by_text('Batch import (up to 20)',exact=True).click();inp=f.locator('#ppOpening-batch');msg=f.locator('#ppOpening-batchRows');go=f.locator('#ppOpening-fastBatch');approve=f.locator('#ppOpening-batchApprove')
 def choose(m,rs):
  with page.expect_file_chooser(timeout=10000) as event:inp.click()
  event.value.set_files([str(m)]+[str(files/r['filename']) for r in rs])
 before=ev()['writeCount'];bad=dict(data);bad['rows']=[dict(r) for r in rows];bad['rows'][0]['sha256']='0'*64;badpath=out/'bad-hash-local.json';badpath.write_text(json.dumps(bad));choose(badpath,rows);msg.get_by_text('Wrong original:',exact=False).wait_for(timeout=60000);assert go.is_disabled() and ev()['writeCount']==before
 wrong=dict(data);wrong['screenplaySha256']='0'*64;wrongpath=out/'bad-source-local.json';wrongpath.write_text(json.dumps(wrong));choose(wrongpath,rows);msg.get_by_text('Source, manifest or selection differs',exact=False).wait_for(timeout=60000);assert go.is_disabled() and ev()['writeCount']==before
 start=time.monotonic();choose(manifest,rows);wait_rows(msg,'SHA matched',20);preview=time.monotonic();assert f.locator('#ppOpening-batchPreview canvas').count()==20 and go.is_disabled();approve.check();print('ACTUAL 20 PICKER PREVIEWS, EXPLICIT CONFIRM',round(preview-start,3),flush=True)
 go.click();st.get_by_text('Fictional transfer interrupted',exact=False).wait_for(timeout=300000);interrupted=time.monotonic();checkpoint=ev();assert checkpoint['current']['engineRevision']==checkpoint['baseline']['engineRevision'] and checkpoint['current']['videoClips']==2 and checkpoint['interruption'];print('CONTROLLED INTERRUPTION',round(interrupted-start,3),checkpoint['interruption'],flush=True)
 go.click()
 try: st.get_by_text('All 20 exact originals independently saved, locked and placed.',exact=False).wait_for(timeout=240000)
 except Exception:
  print('CURRENT STATUS',st.inner_text(),'ROWS',msg.inner_text(),flush=True);print('LAST LOG',json.dumps(ev()['log'][-12:]),flush=True);raise
 verified=time.monotonic();print('ALL 20 EXACT SAVED LOCKED PLACED AND INDEPENDENTLY REOPENED',round(verified-start,3),flush=True)
 # Previous motion clip must reopen at the exact new engine and timeline CAS; no stale preview.
 ed=f.locator('.pp-et');ed.locator('.pe-clip').nth(0).click();ed.get_by_text('Planned · verified motion original',exact=True).wait_for(timeout=30000)
 video=ed.get_by_label('Verified selected motion original');cv=ed.get_by_label('Decoded video preview')
 if video.is_visible():
  assert video.evaluate('v=>v.videoWidth===960&&v.videoHeight===540&&Math.abs(v.duration-5)<0.001')
  video.evaluate('v=>v.play()');video.evaluate("v=>new Promise((ok,bad)=>{if(v.ended)return ok();const id=setTimeout(()=>bad(Error('Playback incomplete')),8000);v.onended=()=>{clearTimeout(id);ok()}})")
  assert video.evaluate('v=>v.ended&&Math.abs(v.currentTime-5)<0.001')
 else:
  cv.wait_for(timeout=10000);assert cv.evaluate('c=>[c.width,c.height]')==[960,540]
  before=cv.evaluate('c=>c.toDataURL()');ed.get_by_role('button',name='Play',exact=True).click();ed.get_by_text('frame 120 / 120',exact=False).wait_for(timeout=15000);assert cv.evaluate('c=>c.toDataURL()')!=before
 assert ed.get_by_role('button',name='Play cut').is_disabled();playback=time.monotonic();print('PRIOR EXACT MOTION PREVIEW PLAYED TO FINAL FRAME',round(playback-verified,3),flush=True)
 f.locator('[data-view="StoryMap"]').click();summary=f.locator('.pp-map .pair [data-map="b2"]');summary.get_by_text('20 shots',exact=False).wait_for(timeout=30000);assert 'Saved 20' in summary.inner_text() and 'Locked 20' in summary.inner_text() and 'Placed 20' in summary.inner_text()
 page.screenshot(path=str(out/'actual-native-final-desktop.png'));assert not errors,errors
 page.reload();f=page.frame_locator('#app');f.get_by_text('Native host connected').wait_for(timeout=30000);f.locator('#ppStudioBody [data-page="Library"]').click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click();f.locator('.pp-map').wait_for(timeout=30000);f.locator('.pp-map .pair [data-map="b2"]').get_by_text('20 shots',exact=False).wait_for(timeout=30000)
 reopened=time.monotonic()
 g=f.locator('[data-control="ControlGraph"]')
 if not g.is_visible() and f.locator('[data-pp-nav-group="Control"]').is_visible():f.locator('[data-pp-nav-group="Control"]').click()
 if not g.is_visible() and f.locator('[data-pp-nav-group="Oversight"]').is_visible():f.locator('[data-pp-nav-group="Oversight"]').click()
 g.click();f.get_by_role('tablist',name='Knowledge Graph views').wait_for(timeout=15000);f.get_by_label('Craft question').fill('eye trace');f.get_by_label('Production stage').select_option('Edit');f.get_by_role('button',name='Find references',exact=True).click();f.get_by_role('heading',name='Candidate references').wait_for(timeout=15000);assert f.get_by_text('Retrieved for consideration only.',exact=False).is_visible()
 browser.close()
final=ev();b=final['baseline'];c=final['current'];assert c['engineRevision']==b['engineRevision']+2 and c['timelineRevision']==b['timelineRevision']+1 and c['videoClips']==22 and c['totalFrames']==2904 and c['inventory'][:2]==b['inventory'] and c['audioClips']==b['audioClips'] and len(final['stored'])==20 and all(x['exact'] for x in final['stored']) and final['oldUnchanged']
# Independent legacy model readback is separately timed, not included in UI action.
prior=[x for x in final['log'] if x.get('name')=='studio_verify_separate_opening_batch_row'];assert not prior
batchId=next(x['batchId'] for x in reversed(final['log']) if x.get('name')=='studio_finish_separate_opening_batch_job' and x.get('phase')=='placed')
args={**final['scope'],'expectedEngineRevision':c['engineRevision'],'expectedTimelineRevision':c['timelineRevision'],'block':2,'miniBlock':1,'batchId':batchId}
modelStart=time.monotonic()
for row in rows:
 q=rpc('studio_verify_separate_opening_batch_row',{**args,'shot':row['shot']});assert q['originalBytesVerified'] and q['locked'] and q['placed'] and q['sha256']==row['sha256'] and q['bytes']==row['bytes'] and q['frames']==row['frames']
modelEnd=time.monotonic();modelSeconds=modelEnd-modelStart
final=ev();rowcalls=[x for x in final['log'] if x.get('name')=='studio_verify_separate_opening_batch_row'];assert len(rowcalls)==20 and all(not x['error'] and not x['writes'] for x in rowcalls)
print('20 INDEPENDENT LEGACY MODEL READBACKS',round(modelSeconds,3),flush=True)
result={'localNativeOnly':True,'actualHostedTimingUnverified':True,'fixtureBytes':sum(r['bytes'] for r in rows),'selectionToPreviewSeconds':preview-start,'selectionToInterruptionSeconds':interrupted-start,'selectionToAllLockedPlacedAndIndependentlyVerifiedSeconds':verified-start,'selectionToFreshUISeconds':reopened-start,'priorMotionPlaybackSeconds':playback-verified,'localGraphReadbackVerified':True,'independentExactBucketOriginalComparisonSeconds':time.monotonic()-reopened,'independentLegacyModelReadbackSeconds':modelSeconds,'selectionThroughLegacyModelReadbackSeconds':modelEnd-start,'final':final}
(out/'local-native-batch-receipt.json').write_text(json.dumps(result,indent=2));print('PASS LOCAL',json.dumps({k:v for k,v in result.items() if k!='final'}),flush=True)
