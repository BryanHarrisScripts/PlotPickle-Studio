"""Private/local-only actual native Editor readback. No provider, writes or hosted claims."""
import json,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
url='http://127.0.0.1:'+sys.argv[1]
fixture=Path(sys.argv[2]);exe=sys.argv[3];out=Path(sys.argv[4])
out.mkdir(parents=True,exist_ok=True)
md=json.loads((fixture/'dist/server/qa355/metadata.mjs').read_text(encoding='utf8').strip().removeprefix('export default ').rstrip(';')) if sys.version_info>=(3,9) else json.loads((fixture/'dist/server/qa355/metadata.mjs').read_text(encoding='utf8').strip()[len('export default '):].rstrip(';'))
def ev():return json.load(urllib.request.urlopen(url+'/evidence',timeout=120))
def call(name,args):
 m=json.dumps({'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':name,'arguments':args}}).encode()
 r=json.load(urllib.request.urlopen(urllib.request.Request(url+'/rpc',data=m,headers={'Content-Type':'application/json'}),timeout=180))['result'];assert not r.get('isError'),r
 return r['structuredContent']
baseline=ev();rows=baseline['current']['inventory'];assert len(rows)==2
motion=next(x for x in rows if x.get('motion'));still=next(x for x in rows if not x.get('motion'))
def opening_for(x):
 d=call('open_separate_opening_still',{**md['scope'],'acceptedPin':md['acceptedPin'],'block':x['block'],'miniBlock':x['miniBlock'],'shot':x['shot']})
 assert d['readbackVerified'] is True and d['originalPin']==md['scope']['originalPin'] and d['acceptedPin']==md['acceptedPin']
 assert d['screenplayRevision']==md['scope']['expectedScreenplayRevision'] and d['screenplaySha256']==md['scope']['expectedScreenplaySha256']
 assert d['engineRevision']==baseline['current']['engineRevision'] and d['timelineRevision']==baseline['current']['timelineRevision']
 return [next(t['text'] for t in d['openingEvidence'] if t['id']==i) for i in x['passageIds']]
texts={x['engineShot']:opening_for(x) for x in rows}
def open_editor(page,w):
 page.goto(url);f=page.frame_locator('#app')
 f.get_by_text('Native host connected').wait_for(timeout=20000)
 lib=f.locator('#ppStudioBody [data-page="Library"]')
 if not lib.is_visible():f.locator('#toggle').click()
 lib.click();f.locator('#page section article').filter(has_text='Fictional fictional-film').get_by_role('button',name='Resume story',exact=True).click();f.locator('.pp-map').wait_for(timeout=30000)
 nav=f.locator('[data-view="Editor"]')
 if not nav.is_visible() and f.locator('#toggle').is_visible():f.locator('#toggle').click()
 if not nav.is_visible():f.locator('[data-pp-nav-group="Edit"]').click()
 nav.click();ed=f.locator('.pp-et');ed.wait_for(timeout=20000)
 expect(ed.locator('.pe-sum')).to_contain_text('2 planned pictures',timeout=30000)
 return f,ed
def select(ed,x):
 ed.locator('.pe-clip[data-engine-shot="%d"]'%x['engineShot']).click()
def exact_text(ed,x):
 sc=ed.locator('.pe-script-copy')
 expect(sc).to_be_visible(timeout=40000);expect(sc.locator('p')).to_have_count(len(texts[x['engineShot']]),timeout=40000)
 assert sc.locator('p').all_text_contents()==texts[x['engineShot']]
 assert ed.locator('.pe-clip[aria-pressed="true"]').get_attribute('data-engine-shot')==str(x['engineShot'])
 assert ed.get_by_text('Read-only selected clip · no word-level timing',exact=True).is_visible()
 assert ed.get_by_role('button',name='Play cut').is_disabled()
 assert ed.get_by_role('button',name='Open Script').is_enabled()
 assert sc.evaluate("el=>getComputedStyle(el).overflowY==='auto'&&el.tabIndex===0")
 return sc
def current_clock(ed):return ed.locator('.pe-caption code').inner_text()
def safe_rect(f,ed):
 assert f.locator('html').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
 assert ed.locator('.pe-pic').bounding_box()['y']<=ed.locator('.pe-script').bounding_box()['y']
 assert ed.locator('.pe-script-copy').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
result={'widths':[],'denials':[],'noHostedClaim':True}
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=exe,headless=True)
 for w in [1440,768,360]:
  page=b.new_page(viewport={'width':w,'height':1000});page.on('pageerror',lambda x:errors.append(str(x)));f,ed=open_editor(page,w)
  select(ed,still);exact_text(ed,still);expect(ed.locator('.pe-ins')).to_contain_text('Planned · verified original');safe_rect(f,ed)
  select(ed,motion);exact_text(ed,motion);expect(ed.locator('.pe-ins')).to_contain_text('Planned · verified motion original');safe_rect(f,ed)
  native=ed.get_by_label('Verified selected motion original')
  if native.is_visible():
   native.evaluate('v=>{v.currentTime=2;v.dispatchEvent(new Event("timeupdate"))}')
   expect(ed.locator('.pe-caption code')).not_to_contain_text('00:00:00:00 /');assert ed.locator('.pe-line').first.evaluate('(el)=>parseFloat(el.style.left)')>0
   playback='native selected motion currentTime -> timeline frame; no word sync'
  else:
   ed.get_by_label('Decoded video preview').wait_for(timeout=15000)
   if w==1440:
    cv=ed.get_by_label('Decoded video preview');first=cv.evaluate('c=>c.toDataURL()')
    ed.get_by_role('button',name='Play',exact=True).click();ed.get_by_text('frame 120 / 120',exact=False).wait_for(timeout=15000);assert cv.evaluate('c=>c.toDataURL()')!=first
   playback='verified decoder; selected clip highlight only; no fabricated clock'
  if w==1440:
   ed.get_by_role('button',name='Open Script').click()
   expect(f.locator('.pp-et')).to_have_count(0,timeout=10000)
   expect(f.get_by_text('Separate working screenplay proposal',exact=False).first).to_be_visible(timeout=10000)
  result['widths'].append({'width':w,'stillExact':True,'motionExact':True,'playback':playback,'noHorizontalOverflow':True});page.close()
 # Negative source/receipt checks intercept read-only opening read only, no mutation.
 for mutation in ('source','engine','timeline','missing','duplicate','inventory'):
  page=b.new_page(viewport={'width':768,'height':1000});page.on('pageerror',lambda x:errors.append(str(x)));f,ed=open_editor(page,768)
  def alter(route):
   m=route.request.post_data_json
   a=m.get('params',{}).get('arguments',{})
   if m.get('params',{}).get('name')!='open_separate_opening_still' or a.get('shot')!=still['shot'] or a.get('block')!=still['block']:return route.continue_()
   response=route.fetch();j=response.json();d=j['result']['structuredContent']
   if mutation=='source':d['screenplaySha256']='0'*64
   elif mutation=='engine':d['engineRevision']-=1
   elif mutation=='timeline':d['timelineRevision']-=1
   elif mutation=='missing':d['openingEvidence']=[p for p in d['openingEvidence'] if p['id']!=still['passageIds'][0]]
   elif mutation=='duplicate':d['openingEvidence'].append(next(p for p in d['openingEvidence'] if p['id']==still['passageIds'][0]))
   elif mutation=='inventory':next(q for q in d['production']['inventory'] if q['engineShot']==still['engineShot'])['passageIds']=['not-mapped']
   route.fulfill(response=response,json=j)
  page.route('**/rpc',alter);select(ed,still)
  expect(ed.locator('.pe-script')).to_contain_text('Exact screenplay passages unavailable',timeout=40000);assert ed.locator('.pe-script-copy p').count()==0
  assert ed.get_by_role('button',name='Open Script').is_disabled();result['denials'].append(mutation);page.close()
 # Delayed verified still receipt must not paint after selecting another exact clip.
 page=b.new_page(viewport={'width':768,'height':1000});f,ed=open_editor(page,768);held=[]
 def delay(route):
  m=route.request.post_data_json;a=m.get('params',{}).get('arguments',{})
  if not held and m.get('params',{}).get('name')=='open_separate_opening_still' and a.get('shot')==still['shot'] and a.get('block')==still['block']:
   held.append((route,route.fetch()));return
  route.continue_()
 page.route('**/rpc',delay);select(ed,still)
 for _ in range(100):
  if held:break
  page.wait_for_timeout(50)
 assert held
 select(ed,motion);exact_text(ed,motion)
 r,z=held[0];r.fulfill(response=z);page.wait_for_timeout(300);exact_text(ed,motion);result['staleReplyDiscarded']=True;page.close();b.close()
final=ev();assert final['writeCount']==baseline['writeCount']==0 and final['current']==baseline['current'] and final['oldUnchanged'] and not errors,errors
result['zeroWrites']=True;result['engineRevision']=final['current']['engineRevision'];result['timelineRevision']=final['current']['timelineRevision']
(out/'picture-script-local-native-receipt.json').write_text(json.dumps(result,indent=2))
print(json.dumps(result))
