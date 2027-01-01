#!/usr/bin/env python3
"""Isolated Picture + Script prerelease builder; no network/deploy/publication. 
Reconstruct exact 3.1.55 archives, preserve all previous members, and allow
only the two accepted UI modules plus version aliases/ledger/README updates.
A TESTED row produces candidate-only packages; LOCKED gate is required for release.
"""
from pathlib import Path
from zipfile import ZipFile
import argparse,hashlib,json,runpy,subprocess,tempfile,shutil,re,sys
BASE='3.1.55'; VERSION='3.1.56'; SOURCE='93f3c9aefb8e32535eaab4cdbafe257c24f42b62'; TREE='4248558dd6c18ed6622bf1f5d0c66d316f43f743'
PREVIOUS_RECORD='6e1d7744605111a735e7b5101aeb36ff05be8a612acf3069d23d6fc206965570'
BASE_ASSETS={'PlotPickle-Studio-3.1.55-cloud-install-kit-preview.zip':'4cbe5b1625888e8022dfcf690c9d1d51f6f5a4559a5d385c351da45cc913b68d','PlotPickle-Studio-3.1.55.zip':'5fa64890466bd8fed183811b58c6481e1f598534116a6b9ad4dc4d192f94e66d','SHA256SUMS-cloud-install-kit-preview.txt':'edf3925e29c1b687a9eae14670bd9f7a12bacd031bcb16a5a24e114cb8f522b1','SHA256SUMS.txt':'b973e54686f2c44da7566d33e350a4c7e21fbadb033ae63488f828b79ab5b62a'}
EDITORS={'native/editor-timeline.mjs':'1d42f9104d06aa1dab79bb3d1b8579b0194f1c7a9b77348bbc60fa49f0b2518d','native/isolated-workspace-panel.mjs':'320d6159a34f359e9fc4031b7053dbdc15f6b2e65c5d444240e04843b0fbecd9'}
VERSION_FILES=['release.mjs','native/native-launch.mjs','native/native-panel.mjs','native/native-registration.mjs']
TEST_FILES=['intake.test.mjs','learn.test.mjs','private-export-host.test.mjs','runtime/clean-worker.mjs']
PREASSEMBLED='native/native-panel-preassembled.mjs'
QA_PANEL='e4d0cecd25bcbe56a7b5aac926ac117833e09faf3390fbfdb2f5fc7f907c98db'
LEDGER='skills/plotpickle-release-lock/references/release-index.v1.json'
MANIFESTS=['plugin.json','.codex-plugin/plugin.json']
HELPER='scripts/fixtures/separate-production-251/precompose-native-panel.mjs'
NATIVE='web-components/native-studio/'
def need(ok,m):
 if not ok:raise RuntimeError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def dump(d):return (json.dumps(d,sort_keys=True,indent=2)+'\n').encode()
def md(files):return {k:sha(v) for k,v in sorted(files.items())}
def fingerprint(files):return sha(''.join(sha(v)+'  '+k+'\n' for k,v in sorted(files.items())).encode())
def read_files(root):return {p.relative_to(root).as_posix():p.read_bytes() for p in root.rglob('*') if p.is_file()}
def write_files(root,d):
 for n,b in d.items():
  f=root/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
def version(b,n):
 need(BASE.encode() in b,n+' missing old version')
 b=b.replace(BASE.encode(),VERSION.encode())
 if n.endswith('native-registration.mjs'):
  need(b.count(b"'3.1.54'].map")==2,'Legacy alias anchor missing')
  b=b.replace(b"'3.1.54'].map",b"'3.1.54','3.1.55'].map")
 if n.endswith('learn.test.mjs'):
  a=b"uri.replace('3.1.56','3.1.54')"; anchor=b"uri.replace('3.1.56','3.1.53')"
  # add legacy 3.1.55 immediately after exact known prior alias.
  need(b.count(anchor)==1,'Learn old URI expected exactly once')
  b=b.replace(anchor,anchor+b",uri.replace('3.1.56','3.1.55')",1)
 return b
def compose(rt,root):
 f=rt/PREASSEMBLED
 if f.exists(): f.unlink()
 j=json.loads(subprocess.check_output(['node',str(root/HELPER),str(rt),str(f)]))
 need(j['exactRoundTrip'] and j['bytes']<=3400000,'preassembly failed')
 return j
def check_source(root, old, published, ledger_state):
 # Exact tested Editor and isolated workspace source; cannot accidentally import speed work.
 oldsha=subprocess.check_output(['git','-C',str(root),'rev-parse',SOURCE+'^{tree}']).decode().strip()
 need(oldsha==TREE,'Wrong original candidate tree')
 need(subprocess.run(['git','-C',str(root),'merge-base','--is-ancestor',SOURCE,'HEAD']).returncode==0,'Candidate not descended from QA source')
 need(all(sha((root/NATIVE/n.split('/')[-1]).read_bytes())==h for n,h in EDITORS.items()),'Editor source drift')
 for n in MANIFESTS:
  j=json.loads((root/n).read_bytes());need(j==dict(json.loads(old[n]),version=VERSION),'Manifest semantics drift '+n)
 for n in VERSION_FILES:
  source=NATIVE+n.split('/')[-1]
  prior=subprocess.check_output(['git','-C',str(root),'show',SOURCE+':'+source])
  actual=(root/source).read_bytes()
  need(actual.replace(b'\r\n',b'\n')==version(prior,source).replace(b'\r\n',b'\n'),'Source version conversion drift '+source)
 l=json.loads((root/LEDGER).read_bytes());oldl=json.loads(old[LEDGER])
 if ledger_state=='base':
  need(l==oldl and l['currentVersion']==BASE,'Pre-stage ledger changed')
 else:
  need(len(l['releases'])==145 and l['releases'][:-1]==oldl['releases'] and oldl['releases'][-1]['recordDigest']==PREVIOUS_RECORD,'Prior locked ledger changed')
  gate=runpy.run_path(str(root/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](l)
  row=l['releases'][-1];need(row['version']==VERSION and row['state'] in ('TESTED','LOCKED') and row['deploymentVerified'] is False,'Wrong release row')
  if ledger_state=='LOCKED': need(row['state']=='LOCKED' and row['ownerReleaseApproval'],'Release lock required')
 return l
def build(root,published,out,prod=None,qa=None,phase='stage'):
 from runpy import run_path
 old=run_path(str(root/'scripts/build_cloud_preview_31155.py'))
 for n,h in BASE_ASSETS.items():need(sha((published/n).read_bytes())==h,'Wrong base '+n)
 portable=old['unzip'](published/'PlotPickle-Studio-3.1.55.zip'); cloud=old['unzip'](published/'PlotPickle-Studio-3.1.55-cloud-install-kit-preview.zip')
 need(json.loads(cloud.pop('FILE-SHA256.json'))==md(cloud),'Prior cloud inventory mismatch')
 need(all(cloud['skills-overlay/'+n]==b for n,b in portable.items() if n.startswith('skills/')),'Prior skill overlay mismatch')
 ledger=check_source(root,portable,published,'base' if phase=='stage' else phase)
 newp=dict(portable);newc=dict(cloud)
 for n in MANIFESTS:newp[n]=(root/n).read_bytes()
 newp[LEDGER]=(root/LEDGER).read_bytes();newc['skills-overlay/'+LEDGER]=newp[LEDGER]
 for n in TEST_FILES:newc[n]=version(newc[n],n)
 for n in VERSION_FILES:newc['runtime/'+n]=version(newc['runtime/'+n],n)
 for n,h in EDITORS.items():newc['runtime/'+n]=(root/NATIVE/n.split('/')[-1]).read_bytes()
 newc['README.md']=(root/'releases/3.1.56-preview/cloud-setup.md').read_bytes()
 need(not out.exists(),'Output already exists');out.mkdir(parents=True)
 with tempfile.TemporaryDirectory(prefix='pp356-picture-compose-') as t:
  rt=Path(t);write_files(rt,{n[len('runtime/'):]:b for n,b in newc.items() if n.startswith('runtime/') and n!='runtime/'+PREASSEMBLED})
  panel=compose(rt,root);newc['runtime/'+PREASSEMBLED]=(rt/PREASSEMBLED).read_bytes()
 need(set(newp)==set(portable) and set(newc)==set(cloud),'Unexpected new/missing public member')
 need({n for n,b in newp.items() if portable[n]!=b}<=set(MANIFESTS+[LEDGER]),'Unexpected portable change')
 allowed=set(TEST_FILES+['runtime/'+n for n in VERSION_FILES+list(EDITORS)+[PREASSEMBLED]]+['README.md','skills-overlay/'+LEDGER])
 need({n for n,b in newc.items() if cloud[n]!=b}<=allowed,'Unexpected cloud member change')
 need(newc['runtime/studio.mjs']==cloud['runtime/studio.mjs'],'Engine changed')
 need(all(b==newc[n] for n,b in cloud.items() if n not in allowed),'Unrelated member changed')
 old['counts'](newp,newc,root);old['security'](newp,newc)
 source_fp=fingerprint({n:b for n,b in newp.items() if n.startswith('skills/') and n!=LEDGER})
 runtime_fp=fingerprint({n[len('runtime/'):]:b for n,b in newc.items() if n.startswith('runtime/')})
 report=dict(baseAssets=BASE_ASSETS,phase=phase,sourceCandidate=SOURCE,sourceTree=TREE,sourceFingerprint=source_fp,version=VERSION,testedPanelSourceSha256=sha((root/NATIVE/'native-panel.mjs').read_bytes()),cloudPanel=panel,cloudRuntimeSha256=runtime_fp,changedPortable={n:sha(b) for n,b in newp.items() if portable[n]!=b},changedCloud={n:sha(b) for n,b in newc.items() if cloud[n]!=b},deploymentVerified=False,publicationVerified=False,stablePromotion=False,independentAccountVerified=False)
 if prod:
  need(qa is not None,'Require exact QA runtime')
  frozen=json.loads((prod.parent.parent.parent/'frozen-manifest.json').read_bytes())
  source_base=prod.parent.parent
  for n,row in frozen.items():
   raw=(source_base/n).read_bytes();need(sha(raw)==row['sha256'] and len(raw)==row['bytes'],'Prior frozen Site mismatch '+n)
  baseprod=read_files(prod);q=read_files(qa);diff=sorted(n for n,b in q.items() if baseprod.get(n)!=b)
  need(diff==[PREASSEMBLED],'Hosted QA closure differs outside panel '+str(diff))
  p=out/'site-runtime'
  write_files(p,baseprod)
  for n,h in EDITORS.items():(p/n).write_bytes((root/NATIVE/n.split('/')[-1]).read_bytes())
  raw=compose(p,root)
  need(raw['sha256']==QA_PANEL and (p/PREASSEMBLED).read_bytes()==q[PREASSEMBLED],'Exact hosted QA panel reconstruction differs')
  for n in VERSION_FILES:(p/n).write_bytes(version((p/n).read_bytes(),n))
  actual=compose(p,root)
  # The final versioned panel must differ only in 3.1.55 labels/URI, no logic.
  oldq=q[PREASSEMBLED];qhtml=json.loads(oldq.decode().split('export default ',1)[1].rstrip('\n;'))
  finalraw=(p/PREASSEMBLED).read_bytes();finalhtml=json.loads(finalraw.decode().split('export default ',1)[1].rstrip('\n;'))
  need(qhtml.replace(BASE,VERSION)==finalhtml,'Final hosted panel changes beyond version')
  final=read_files(p);changed={n:sha(b) for n,b in final.items() if baseprod.get(n)!=b};need(set(final)==set(baseprod) and set(changed)==set(list(EDITORS)+VERSION_FILES+[PREASSEMBLED]),'Unexpected production change')
  report.update(siteRuntimeSha256=fingerprint(final),hostedQaPanel=raw,sitePanel=actual,siteChanged=changed,siteFullManifest={n:{'sha256':sha(b),'bytes':len(b)} for n,b in sorted(final.items())})
 if phase!='stage':
  newrow=ledger['releases'][-1];need(newrow['sourceFingerprint']==source_fp and newrow['testedPanelSha256']==report['testedPanelSourceSha256'],'Ledger source/panel mismatch')
  report['releaseRecordDigest']=newrow['recordDigest']
 file_manifest=md(newc);newc['FILE-SHA256.json']=dump(file_manifest)
 # Private runtime extraction for deterministic local tests.
 write_files(out/'cloud-runtime',newc)
 assets={}
 for n,files,s in [('PlotPickle-Studio-3.1.56.zip',newp,'SHA256SUMS.txt'),('PlotPickle-Studio-3.1.56-cloud-install-kit-preview.zip',newc,'SHA256SUMS-cloud-install-kit-preview.txt')]:
  old['write_zip'](out/n,files);h=sha((out/n).read_bytes());(out/s).write_bytes(f'{h}  {n}\n'.encode());assets[n]=h;assets[s]=sha((out/s).read_bytes())
 report.update(assets=assets,memberFingerprints={'PlotPickle-Studio-3.1.56.zip':fingerprint(newp),'PlotPickle-Studio-3.1.56-cloud-install-kit-preview.zip':fingerprint(newc)})
 (out/'private-build-report.json').write_bytes(dump(report))
 print(json.dumps({k:v for k,v in report.items() if k!='siteFullManifest'},indent=2))
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--root',type=Path,required=True);ap.add_argument('--published',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--prod',type=Path);ap.add_argument('--qa',type=Path);ap.add_argument('--phase',choices=['stage','TESTED','LOCKED'],default='stage')
 a=ap.parse_args();build(a.root,a.published,a.out,a.prod,a.qa,a.phase)
