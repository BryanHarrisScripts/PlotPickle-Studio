#!/usr/bin/env python3
"""Rebuild private 3.1.57 from immutable 3.1.56; no hosting/deployment."""
from pathlib import Path
import argparse,hashlib,json,runpy,subprocess,tempfile
BASE='3.1.56'; VERSION='3.1.57'; SOURCE='0f82c1f20def93422762f3036c1f3c6fd216744d'; TREE='9df8b0196607b5dff6215de5b2f8ae2d9c9cf336'
PREVIOUS_RECORD='8132cab6100aa3564c67930ee43d07649e67ca071fc324828b382bac56534c97'
BASE_ASSETS={'PlotPickle-Studio-3.1.56-cloud-install-kit-preview.zip':'66839fa595c162334d15b541d56c8093944db640f0e921c0c2f28d376d88316a','PlotPickle-Studio-3.1.56.zip':'5fb13df8db881e4a2472155883bdaabe3558e89092161a81193b75dad83c47d1','SHA256SUMS-cloud-install-kit-preview.txt':'b46117694b64a66a1c1e6632bb2498543eb89b341c06414430c4f46cc13178f9','SHA256SUMS.txt':'b66095ac476e6d68178088277603f9324ae230c5ece441ba6713a6e9488ced70'}
BASE_SITE='a21ff9355cc697332b6f39e1b456422716bd1dfacbf4d51a2e01635e84465fb0'; BASE_CLOUD='329de0ffbcc10f046c3c5f8f0f01ece7745d74c30d05eec0158b8856895903b5'
ENGINE={'site':'d19bdf35b377c6310e272f84dda9451c87ed258c574307019c5b56958779a93b','cloud':'f877f80ac420e66884ab1598cdf25ac9badf160f6f76ca69124f3aa82093937d'}
MODULES={'native/knowledge-retrieval.mjs':'1d671cd15d21c977550b16eab2bbeab149e56dff80061fd5c34f86d7615a9563','native/locked-still-revision-engine.mjs':'8b134c284344ad8ccd63a1d5fd90e6aa235c23c2765c1e8da352be70688e7144','native/separate-production-opening.mjs':'302498db90e926e143c59134206d1a9be0264c305a3f0b7f30ef7548236a2ebc','native/separate-still-revision.mjs':'694ddc4075ceda86feefd42407aa37542b5161a15e2ebe7129c66b76b8cb9b6f'}
REF='skills/plotpickle-creative/references/action-lines-to-cinematic-decisions.md'; REF_SHA='2b99503f11aacbdaaa456ec434c06fcfd87fb7dfa5a8ef17f80ba171b8e985c4'
LEDGER='skills/plotpickle-release-lock/references/release-index.v1.json'; MANIFESTS=['plugin.json','.codex-plugin/plugin.json']; NATIVE='web-components/native-studio/'
VFILES=['release.mjs','native/native-launch.mjs','native/native-panel.mjs','native/native-registration.mjs']; TFILES=['intake.test.mjs','learn.test.mjs','private-export-host.test.mjs','runtime/clean-worker.mjs']; PRE='native/native-panel-preassembled.mjs'
def need(x,m):
 if not x:raise RuntimeError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def dump(j):return (json.dumps(j,sort_keys=True,indent=2)+'\n').encode()
def md(d):return {n:sha(b) for n,b in sorted(d.items())}
def fp(d):return sha(''.join(sha(b)+'  '+n+'\n' for n,b in sorted(d.items())).encode())
def rf(p):return {x.relative_to(p).as_posix():x.read_bytes() for x in p.rglob('*') if x.is_file()}
def wr(p,d):
 for n,b in d.items():
  f=p/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
def version(b,n):
 need(BASE.encode() in b,n+' missing version');b=b.replace(BASE.encode(),VERSION.encode())
 if n.endswith('native-registration.mjs'):
  need(b.count(b"'3.1.55'].map")==2,'Alias anchors');b=b.replace(b"'3.1.55'].map",b"'3.1.55','3.1.56'].map")
 if n.endswith('learn.test.mjs'):
  a=b"uri.replace('3.1.57','3.1.55')";need(b.count(a)==1,'Learn alias anchor');b=b.replace(a,a+b",uri.replace('3.1.57','3.1.56')")
 return b
def compose(rt,root):
 path=rt/PRE
 if path.exists():path.unlink()
 j=json.loads(subprocess.check_output(['node',str(root/'scripts/fixtures/separate-production-251/precompose-native-panel.mjs'),str(rt),str(path)]));need(j['exactRoundTrip'] and j['bytes']<=3400000,'precompose failed');return j
def runtime(old,root,kind):
 need(fp(old)==(BASE_SITE if kind=='site' else BASE_CLOUD),'Bad base '+kind)
 new=dict(old)
 patch=runpy.run_path(str(root/'scripts/fixtures/separate-production-251/patch-locked-still-revision-engine.py'))['patch']
 new['studio.mjs']=patch(old['studio.mjs']);need(sha(new['studio.mjs'])==ENGINE[kind],'Tested engine differs')
 for n,h in MODULES.items():
  b=(root/NATIVE/n.split('/')[-1]).read_bytes();need(sha(b)==h,'Tested module drift '+n);new[n]=b
 for n in VFILES:new[n]=version(old[n],n)
 with tempfile.TemporaryDirectory(prefix='pp357-compose-') as t:
  p=Path(t);wr(p,{n:b for n,b in new.items() if n!=PRE});panel=compose(p,root);new[PRE]=(p/PRE).read_bytes()
 # No new native panel logic: only the presented release labels/URIs change.
 decode=lambda b:json.loads(b.decode().split('export default ',1)[1].rstrip('\n;'))
 need(decode(old[PRE]).replace(BASE,VERSION)==decode(new[PRE]),'Panel changed beyond version')
 allowed=set(MODULES)|set(VFILES)|{PRE,'studio.mjs'}
 need(set(new)-set(old)=={'native/locked-still-revision-engine.mjs','native/separate-still-revision.mjs'} and set(old)<=set(new),'Unexpected members')
 need({n for n,b in new.items() if old.get(n)!=b}==allowed,'Runtime drift outside allowlist')
 return new,panel

def build(root,published,out,site=None,phase='stage'):
 old=runpy.run_path(str(root/'scripts/build_cloud_preview_31155.py'))
 need(subprocess.check_output(['git','-C',str(root),'rev-parse',SOURCE+'^{tree}']).decode().strip()==TREE,'Wrong tested source tree');need(subprocess.run(['git','-C',str(root),'merge-base','--is-ancestor',SOURCE,'HEAD']).returncode==0,'Wrong ancestor')
 for n,h in BASE_ASSETS.items():need(sha((published/n).read_bytes())==h,'Bad old asset '+n)
 pp=old['unzip'](published/'PlotPickle-Studio-3.1.56.zip');cc=old['unzip'](published/'PlotPickle-Studio-3.1.56-cloud-install-kit-preview.zip');need(json.loads(cc.pop('FILE-SHA256.json'))==md(cc),'Base cloud inventory');need(all(cc['skills-overlay/'+n]==b for n,b in pp.items() if n.startswith('skills/')),'Base skill parity')
 p,c=dict(pp),dict(cc)
 for n in MANIFESTS:
  b=(root/n).read_bytes();need(json.loads(b)==dict(json.loads(pp[n]),version=VERSION),'Manifest drift '+n);p[n]=b
 p[REF]=(root/REF).read_bytes();need(sha(p[REF])==REF_SHA,'Tested reference drift')
 p[LEDGER]=(root/LEDGER).read_bytes();l=json.loads(p[LEDGER]);prior=json.loads(pp[LEDGER]);need(prior['releases'][-1]['recordDigest']==PREVIOUS_RECORD,'Wrong last good')
 if phase=='stage':need(l==prior,'Prior ledger changed')
 else:
  need(l['releases'][:-1]==prior['releases'] and len(l['releases'])==146,'Prior ledger changes');gate=runpy.run_path(str(root/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](l);row=l['releases'][-1];need(row['version']==VERSION and row['state']==phase and row['deploymentVerified'] is False,'Wrong state');
  if phase=='LOCKED':gate['check_lock'](row)
 for n in (REF,LEDGER):c['skills-overlay/'+n]=p[n]
 rt={n[8:]:b for n,b in cc.items() if n.startswith('runtime/')};rt,panel=runtime(rt,root,'cloud');c.update({'runtime/'+n:b for n,b in rt.items()})
 for n in TFILES:c[n]=version(c[n],n)
 c['README.md']=(root/'releases/3.1.57-preview/cloud-setup.md').read_bytes()
 need(set(p)==set(pp) and {n for n,b in p.items() if pp[n]!=b}<=set(MANIFESTS+[REF,LEDGER]),'Portable drift')
 allowed=set(TFILES+['README.md','skills-overlay/'+REF,'skills-overlay/'+LEDGER]+['runtime/'+n for n in list(MODULES)+VFILES+[PRE,'studio.mjs']]);need({n for n,b in c.items() if cc.get(n)!=b}<=allowed,'Cloud drift')
 old['counts'](p,c,root);old['security'](p,c);need(not out.exists(),'Output must be new');out.mkdir(parents=True)
 report=dict(version=VERSION,phase=phase,sourceCandidate=SOURCE,sourceTree=TREE,baseAssets=BASE_ASSETS,sourceFingerprint=fp({n:b for n,b in p.items() if n.startswith('skills/') and n!=LEDGER}),testedPanelSourceSha256=sha((root/NATIVE/'native-panel.mjs').read_bytes()),cloudPanel=panel,cloudRuntimeSha256=fp({n[8:]:b for n,b in c.items() if n.startswith('runtime/')}),changedPortable={n:sha(b) for n,b in p.items() if pp[n]!=b},changedCloud={n:sha(b) for n,b in c.items() if cc.get(n)!=b},deploymentVerified=False,publicationVerified=False,stablePromotion=False,independentAccountVerified=False)
 if site:
  s,sp=runtime(rf(site),root,'site');wr(out/'site-runtime',s);report.update(siteRuntimeSha256=fp(s),sitePanel=sp,siteFullManifest={n:{'sha256':sha(b),'bytes':len(b)} for n,b in sorted(s.items())})
 if phase!='stage':
  need(row['sourceFingerprint']==report['sourceFingerprint'] and row['testedPanelSha256']==report['testedPanelSourceSha256'],'Ledger source/panel mismatch');report['releaseRecordDigest']=row['recordDigest']
 c['FILE-SHA256.json']=dump(md(c));wr(out/'cloud-runtime',c);assets={};members={}
 for n,files,sums in [('PlotPickle-Studio-3.1.57.zip',p,'SHA256SUMS.txt'),('PlotPickle-Studio-3.1.57-cloud-install-kit-preview.zip',c,'SHA256SUMS-cloud-install-kit-preview.txt')]:
  old['write_zip'](out/n,files);h=sha((out/n).read_bytes());(out/sums).write_bytes(f'{h}  {n}\n'.encode());assets[n]=h;assets[sums]=sha((out/sums).read_bytes());members[n]=fp(files)
 report.update(assets=assets,memberFingerprints=members);(out/'private-build-report.json').write_bytes(dump(report));print(json.dumps({k:v for k,v in report.items() if k!='siteFullManifest'},indent=2))
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--published',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--site',type=Path);ap.add_argument('--phase',choices=['stage','TESTED','LOCKED'],default='stage');a=ap.parse_args();build(a.root,a.published,a.out,a.site,a.phase)
