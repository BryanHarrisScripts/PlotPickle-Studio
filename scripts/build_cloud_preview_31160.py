#!/usr/bin/env python3
"""Exact focused source-validator preview from immutable 3.1.59 assets, no deployment."""
from pathlib import Path
import argparse,hashlib,json,runpy,subprocess,tempfile
BASE='3.1.59'; VERSION='3.1.60'; SOURCE='63a0cd51c5389e395c26d9e33d9d6ba6139d3b89'; TREE='5478ac2052c6029c9a0d37796e2f7093d723a374'
PREVIOUS_RECORD='8eb99874c43873ffd0e90813c389bb48578087e3d1d327fc12db0a96d8aee2fa'
FINAL={'site':'3001e40dce2b1b36c32cd03ea65ec77d78ba1a5fe4e2478a80d9b8261a8c4fa4','cloud':'b3904d28792c33e031f4090cd2bc3156c0a6fe9eb05c2c040b8ad92ce9a74193'}
BASE_SITE='3059a8f762f559f292845e31a856310d47f5d53a8a4ef43310723e0865086b25'; BASE_CLOUD='edd44cef9159b1b990ea5366ea0510b50502bd8b990bae4e987b55ad967861e0'
BASE_ASSETS={'PlotPickle-Studio-3.1.59-cloud-install-kit-preview.zip':'75408957441662a161f7669d3dc4e58c7ede1caad82dc58cf5cc1d88648ce8f6','PlotPickle-Studio-3.1.59.zip':'46cbc7bcbe75384c99f04061918c1d38310aafabf399539107d82416d4e88704','SHA256SUMS-cloud-install-kit-preview.txt':'c6db9383c495cead8dbca3c0d66138c2be89ac6cd6f7a2091c95a0051b4a2069','SHA256SUMS.txt':'0359aad4cf1c31c96ef47b097a22d8b672471a0ef86518c827e44a425f7effa1'}
VERIFIER='native/separate-production-fountain.mjs'; VERIFIER_SHA='0971ea43a7be052ee0ccaa9dfc99ec3a760bba158097da363fb6e0e605d68c6d'
LEDGER='skills/plotpickle-release-lock/references/release-index.v1.json'; MANIFESTS=['plugin.json','.codex-plugin/plugin.json']; NATIVE='web-components/native-studio/'; PRE='native/native-panel-preassembled.mjs'
VFILES=['release.mjs','native/native-launch.mjs','native/native-panel.mjs','native/native-registration.mjs']; TFILES=['intake.test.mjs','learn.test.mjs','private-export-host.test.mjs']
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
 if n.endswith('learn.test.mjs'):
  a=b"uri.replace('3.1.60','3.1.58')";need(b.count(a)==1,'Learn alias anchor');b=b.replace(a,a+b",uri.replace('3.1.60','3.1.59')")
 return b
def runtime(old,root,kind):
 need(fp(old)==(BASE_SITE if kind=='site' else BASE_CLOUD),'Wrong immutable base '+kind)
 new=dict(old)
 for n in VFILES:
  b=version(old[n],n)
  if n.endswith('native-registration.mjs'):
   a=b"'3.1.58'].map";need(b.count(a)==2,'registration alias anchor');b=b.replace(a,b"'3.1.58','3.1.59'].map")
  expected=(root/NATIVE/Path(n).name).read_bytes()
  if kind=='site' and n.endswith('native-registration.mjs'):
   expected=expected.replace(b"const domain = '__PP_SITE_ORIGIN__';",b"// Hosts may retain launch names across releases. Keep the version in the panel and resource metadata.\nconst domain = 'https://plotpickle-studio-300.avairis.chatgpt.site';")
  # Deployed panel may retain the host-specific placeholder representation. All
  # version-only changes are applied to exact prior runtime bytes.
  if n!='native/native-panel.mjs':need(b==expected,'Source/runtime drift '+n)
  new[n]=b
 need(sha(old[VERIFIER])=='393131ba18f79eefdb7891f58d4f56c5ce35dfd46209b2d9721e570fa73f1187','Original verifier differs')
 new[VERIFIER]=(root/NATIVE/Path(VERIFIER).name).read_bytes();need(sha(new[VERIFIER])==VERIFIER_SHA,'Hosted-tested verifier drift')
 if kind=='cloud':new['clean-worker.mjs']=version(old['clean-worker.mjs'],'clean-worker.mjs')
 with tempfile.TemporaryDirectory(prefix='pp360-compose-') as t:
  p=Path(t);wr(p,{n:b for n,b in new.items() if n!=PRE});path=p/PRE
  j=json.loads(subprocess.check_output(['node',str(root/'scripts/fixtures/separate-production-251/precompose-native-panel.mjs'),str(p),str(path)]));need(j['exactRoundTrip'] and j['bytes']<=3400000,'Panel cap or roundtrip failed');new[PRE]=path.read_bytes().split(b'\n',1)[1]
 need(fp(new)==FINAL[kind],'Exact tested runtime drift '+kind)
 need(set(new)==set(old),'Runtime inventory changed')
 need({n for n,b in new.items() if old[n]!=b}==set(VFILES+[VERIFIER,PRE])|({'clean-worker.mjs'} if kind=='cloud' else set()),'Unexpected runtime changes')
 return new,j
def build(root,published,out,site,phase):
 old=runpy.run_path(str(root/'scripts/build_cloud_preview_31155.py'))
 need(subprocess.check_output(['git','-C',str(root),'rev-parse',SOURCE+'^{tree}']).decode().strip()==TREE,'Wrong tested source tree')
 need(subprocess.run(['git','-C',str(root),'merge-base','--is-ancestor',SOURCE,'HEAD']).returncode==0,'Wrong source ancestor')
 for n,h in BASE_ASSETS.items():need(sha((published/n).read_bytes())==h,'Wrong old asset '+n)
 pp=old['unzip'](published/'PlotPickle-Studio-3.1.59.zip');cc=old['unzip'](published/'PlotPickle-Studio-3.1.59-cloud-install-kit-preview.zip');need(json.loads(cc.pop('FILE-SHA256.json'))==md(cc),'Base cloud inventory');need(all(cc['skills-overlay/'+n]==b for n,b in pp.items() if n.startswith('skills/')),'Base skill parity')
 p,c=dict(pp),dict(cc)
 for n in MANIFESTS:
  b=(root/n).read_bytes();need(json.loads(b)==dict(json.loads(pp[n]),version=VERSION),'Manifest drift '+n);p[n]=b
 p[LEDGER]=(root/LEDGER).read_bytes();l=json.loads(p[LEDGER]);prior=json.loads(pp[LEDGER]);need(prior['releases'][-1]['recordDigest']==PREVIOUS_RECORD,'Wrong last good')
 if phase=='stage':need(l==prior,'Prior ledger altered')
 else:
  need(l['releases'][:-1]==prior['releases'] and len(l['releases'])==149,'Prior ledger changed');gate=runpy.run_path(str(root/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](l);row=l['releases'][-1];need(row['version']==VERSION and row['state']==phase and row['deploymentVerified'] is False,'Wrong state')
  if phase=='LOCKED':gate['check_lock'](row)
 c['skills-overlay/'+LEDGER]=p[LEDGER]
 rt={n[8:]:b for n,b in cc.items() if n.startswith('runtime/')};rt,panel=runtime(rt,root,'cloud');c.update({'runtime/'+n:b for n,b in rt.items()})
 for n in TFILES:c[n]=version(c[n],n)
 c['README.md']=(root/'releases/3.1.60-preview/cloud-setup.md').read_bytes()
 need(set(p)==set(pp) and {n for n,b in p.items() if pp[n]!=b}<=set(MANIFESTS+[LEDGER]),'Portable drift')
 allowed=set(TFILES+['README.md','skills-overlay/'+LEDGER]+['runtime/'+n for n in VFILES+[VERIFIER,PRE,'clean-worker.mjs']]);need(set(c)==set(cc) and {n for n,b in c.items() if cc[n]!=b}<=allowed,'Cloud drift')
 old['counts'](p,c,root);old['security'](p,c);need(not out.exists(),'Output must be new');out.mkdir(parents=True)
 report=dict(version=VERSION,phase=phase,sourceCandidate=SOURCE,sourceTree=TREE,baseAssets=BASE_ASSETS,sourceFingerprint=fp({n:b for n,b in p.items() if n.startswith('skills/') and n!=LEDGER}),testedPanelSourceSha256=sha((root/NATIVE/'native-panel.mjs').read_bytes()),cloudPanel=panel,cloudRuntimeSha256=fp(rt),changedPortable={n:sha(b) for n,b in p.items() if pp[n]!=b},changedCloud={n:sha(b) for n,b in c.items() if cc[n]!=b},deploymentVerified=False,publicationVerified=False,stablePromotion=False,independentAccountVerified=False)
 if site:
  s,sp=runtime(rf(site),root,'site');wr(out/'site-runtime',s);report.update(siteRuntimeSha256=fp(s),sitePanel=sp,siteFullManifest={n:{'sha256':sha(b),'bytes':len(b)} for n,b in sorted(s.items())})
 if phase!='stage':
  need(row['sourceFingerprint']==report['sourceFingerprint'] and row['testedPanelSha256']==report['testedPanelSourceSha256'],'Ledger source/panel mismatch');report['releaseRecordDigest']=row['recordDigest']
 c['FILE-SHA256.json']=dump(md(c));wr(out/'cloud-runtime',c);assets={};members={}
 for n,files,sums in [('PlotPickle-Studio-3.1.60.zip',p,'SHA256SUMS.txt'),('PlotPickle-Studio-3.1.60-cloud-install-kit-preview.zip',c,'SHA256SUMS-cloud-install-kit-preview.txt')]:
  old['write_zip'](out/n,files);h=sha((out/n).read_bytes());(out/sums).write_bytes(f'{h}  {n}\n'.encode());assets[n]=h;assets[sums]=sha((out/sums).read_bytes());members[n]=fp(files)
 report.update(assets=assets,memberFingerprints=members);(out/'private-build-report.json').write_bytes(dump(report));print(json.dumps({k:v for k,v in report.items() if k!='siteFullManifest'},indent=2))
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--published',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--site',type=Path);ap.add_argument('--phase',choices=['stage','TESTED','LOCKED'],default='stage');a=ap.parse_args();build(a.root,a.published,a.out,a.site,a.phase)
