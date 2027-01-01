#!/usr/bin/env python3
"""Rebuild privately tested 3.1.58 from immutable 3.1.57; no hosting/deployment."""
from pathlib import Path
import argparse,hashlib,json,runpy,subprocess,tempfile
BASE='3.1.57'; VERSION='3.1.58'; SOURCE='d43554de9d7fd4f252d99fa19fd5232325b41e9d'; TREE='e511ccb06abb336f96bf32aaa121b7ba7229bcd6'
PREVIOUS_RECORD='c6428540baa8443da1cadd9f201476bd1d11ef4a5a911e4871fc79d5319202ee'
BASE_ASSETS={'PlotPickle-Studio-3.1.57-cloud-install-kit-preview.zip': '34f1d7eccb630b83c60c40b232324ac4abd8ecbf3e4056dc75dc78ae4e271772', 'PlotPickle-Studio-3.1.57.zip': '56f55061b5edea97430d4c70470295c1885249ea0e543c7784efb19891a00c64', 'SHA256SUMS-cloud-install-kit-preview.txt': '14d5db22dbe2512b23e132f86760b05e52d6671f98e4f564a731951c214db758', 'SHA256SUMS.txt': 'b19b3d6504ed5a84c78813d20de6c42c8dad75c80a4a034fdae259197ff42d14'}
BASE_SITE='43b3927a6be282579ce16e13a7904127d2b2f5b7c1004386fb327653faf8449e'; BASE_CLOUD='c971816d741ea84a73207e32f74c75308f4b050165791685bf5513b6d08e22fc'
ENGINE={'site':'d19bdf35b377c6310e272f84dda9451c87ed258c574307019c5b56958779a93b','cloud':'f877f80ac420e66884ab1598cdf25ac9badf160f6f76ca69124f3aa82093937d'}
MODULES={'native/first-image-draft.mjs': '05da09b8c19e5359f5ac0306442dcf5b1dccb8c4e4576ebd0eac8f47e24bf7c2', 'native/batch-proof-job.mjs': '7ab4edd3ffb7b8782307cfd5681e3530d71d2c2b5aea1339d713285ed273bbd0', 'native/durable-engine-adapter.mjs': '6368de3b066d975fabb7285d6217a4861bcf5e39743ca539431dd1e12b99d2b9', 'native/durable-opening-step.mjs': '169d230b5da6b202244477841ccf79f44ba54eec646bb3e7dd35e44568273022', 'native/editor-timeline.mjs': 'dd5ea942c1836c3221b4dd8063b88d53f7dbe0d3669046a82964af38807cc159', 'native/isolated-workspace-panel.mjs': 'a424b27471edbc05ee72a2c6a04737ddcd1429f690f493b7fdfaf06d9b8c6d7a', 'native/separate-opening-batch.mjs': '4f1c7b7894d9d884bb4a3ea1c2ad34bd5fdb54caeeabba3ec64efa93223b3977', 'native/separate-opening-surface.mjs': 'c36d3dab1a72f83c1f45b24354ace2b0ed1ae75858e1b7339a2bbdee0be1c74e', 'native/separate-production-capacity.mjs': 'b3445768b67d0509d2d32259f2c0fb1c96f2dab25e9eb33eca4cb30f408c9dcf', 'native/separate-production-opening.mjs': '43d0e7f7e00d72118bddf445320e0577b0b3a577ae1210afcef7ad2598249ede', 'native/separate-production-source.mjs': '23b7579f75fed5e0a306a71c63b94e6d5616ec08a82cbb2dcd788c1438416c01'}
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
  need(b.count(b"'3.1.56'].map")==2,'Alias anchors');b=b.replace(b"'3.1.56'].map",b"'3.1.56','3.1.57'].map")
 if n.endswith('learn.test.mjs'):
  a=b"uri.replace('3.1.58','3.1.56')";need(b.count(a)==1,'Learn alias anchor');b=b.replace(a,a+b",uri.replace('3.1.58','3.1.57')")
 return b
def compose(rt,root):
 path=rt/PRE
 if path.exists():path.unlink()
 j=json.loads(subprocess.check_output(['node',str(root/'scripts/fixtures/separate-production-251/precompose-native-panel.mjs'),str(rt),str(path)]));need(j['exactRoundTrip'] and j['bytes']<=3400000,'precompose failed');return j
def runtime(old,root,kind):
 need(fp(old)==(BASE_SITE if kind=='site' else BASE_CLOUD),'Bad base '+kind)
 new=dict(old)
 raw=old['studio.mjs'];need(sha(raw)==ENGINE[kind],'Exact original engine required')
 fixture=root/'scripts/fixtures/separate-production-251'
 patch=fixture/'patch-transfer-perf-engine.py'
 code=patch.read_text(encoding='utf-8').replace("if sha256(data).hexdigest() not in {","if sha256(data).hexdigest() not in {'"+ENGINE[kind]+"',")
 ns={};exec(code,ns);raw=ns['patch'](raw)
 def rep(data,a,b):
  a,b=a.encode(),b.encode();need(data.count(a)==1,'Exact audited anchor mismatch '+a[:100].decode());return data.replace(a,b,1)
 raw=rep(raw,"import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';","import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';\nimport {createDurableEngineAdapter} from './native/durable-engine-adapter.mjs';")
 raw=rep(raw,"export default {prepareSeparateStructuralRender:prepareRender,","export default {separateDurableBatch:createDurableEngineAdapter({readState,hashBytes,inspectCandidate,mediaKey,keyFor,catalogSnapshot,cloudScenePass,approvalStateView,exactWorkingCopyApproval,localPictureKind,localMotionKey,audioKey,audioLocked,inspectOriginalMp4,inspectAudio,withStudioWrite,catalogSaved,catalogId}),prepareSeparateStructuralRender:prepareRender,")
 new['studio.mjs']=raw
 if kind=='site':need(sha(raw)=='4a27f3f14e4a705c3fff7ad5bfc8f490e2708b8eddd977b5da595b93fe393267','Hosted-tested exact engine drift')
 else:need(sha(raw)=='9df03d0f15160062292f2b98a8e1d9e4f8d7d13ee982d7111440fec85bff3a5e','Exact packaged cloud engine drift')
 worker='native/production-native-worker.mjs';source=(root/NATIVE/'production-native-worker.mjs').read_text(encoding='utf-8');a=source.index('      prepareStructural:state=>');b=source.index('      readOriginal:originalPin',a)
 new[worker]=rep(old[worker],'      readOriginal:originalPin',source[a:b]+'      readOriginal:originalPin')
 new[worker]=rep(new[worker],'PLOTPICKLE_SEPARATE_CAPACITY:true}),j=await r.json();','PLOTPICKLE_SEPARATE_CAPACITY:true,PLOTPICKLE_SEPARATE_BATCH:/^studio_(?:preview|begin|stage|commit)_image_batch$|^studio_image_batch_status$/.test(name)}),j=await r.json();')
 need(sha(new[worker])=='aedc723cdf2896303cafeecdb7c9031ff301d2fd8fce55344e2d28c4ce93c81f','Hosted-tested worker differs')
 for n,h in MODULES.items():
  b=(root/NATIVE/n.split('/')[-1]).read_bytes();need(sha(b)==h,'Tested module drift '+n);new[n]=b
 for n in VFILES:new[n]=version(old[n],n)
 with tempfile.TemporaryDirectory(prefix='pp357-compose-') as t:
  p=Path(t);wr(p,{n:b for n,b in new.items() if n!=PRE});panel=compose(p,root);new[PRE]=(p/PRE).read_bytes()
 # Exact tested functional source plus version-only labels and aliases.
 allowed=set(MODULES)|set(VFILES)|{PRE,'studio.mjs',worker}
 need(set(new)-set(old)=={'native/batch-proof-job.mjs','native/durable-engine-adapter.mjs','native/durable-opening-step.mjs','native/separate-opening-batch.mjs'} and set(old)<=set(new),'Unexpected runtime members')
 need({n for n,b in new.items() if old.get(n)!=b}==allowed,'Runtime drift outside allowlist')
 return new,panel

def build(root,published,out,site=None,phase='stage'):
 old=runpy.run_path(str(root/'scripts/build_cloud_preview_31155.py'))
 need(subprocess.check_output(['git','-C',str(root),'rev-parse',SOURCE+'^{tree}']).decode().strip()==TREE,'Wrong tested source tree');need(subprocess.run(['git','-C',str(root),'merge-base','--is-ancestor',SOURCE,'HEAD']).returncode==0,'Wrong ancestor')
 for n,h in BASE_ASSETS.items():need(sha((published/n).read_bytes())==h,'Bad old asset '+n)
 pp=old['unzip'](published/'PlotPickle-Studio-3.1.57.zip');cc=old['unzip'](published/'PlotPickle-Studio-3.1.57-cloud-install-kit-preview.zip');need(json.loads(cc.pop('FILE-SHA256.json'))==md(cc),'Base cloud inventory');need(all(cc['skills-overlay/'+n]==b for n,b in pp.items() if n.startswith('skills/')),'Base skill parity')
 p,c=dict(pp),dict(cc)
 for n in MANIFESTS:
  b=(root/n).read_bytes();need(json.loads(b)==dict(json.loads(pp[n]),version=VERSION),'Manifest drift '+n);p[n]=b
 p[REF]=(root/REF).read_bytes();need(sha(p[REF])==REF_SHA,'Tested reference drift')
 p[LEDGER]=(root/LEDGER).read_bytes();l=json.loads(p[LEDGER]);prior=json.loads(pp[LEDGER]);need(prior['releases'][-1]['recordDigest']==PREVIOUS_RECORD,'Wrong last good')
 if phase=='stage':need(l==prior,'Prior ledger changed')
 else:
  need(l['releases'][:-1]==prior['releases'] and len(l['releases'])==147,'Prior ledger changes');gate=runpy.run_path(str(root/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](l);row=l['releases'][-1];need(row['version']==VERSION and row['state']==phase and row['deploymentVerified'] is False,'Wrong state');
  if phase=='LOCKED':gate['check_lock'](row)
 for n in (REF,LEDGER):c['skills-overlay/'+n]=p[n]
 rt={n[8:]:b for n,b in cc.items() if n.startswith('runtime/')};rt,panel=runtime(rt,root,'cloud');c.update({'runtime/'+n:b for n,b in rt.items()})
 for n in TFILES:c[n]=version(c[n],n)
 c['README.md']=(root/'releases/3.1.58-preview/cloud-setup.md').read_bytes()
 need(set(p)==set(pp) and {n for n,b in p.items() if pp[n]!=b}<=set(MANIFESTS+[REF,LEDGER]),'Portable drift')
 allowed=set(TFILES+['README.md','skills-overlay/'+REF,'skills-overlay/'+LEDGER]+['runtime/'+n for n in list(MODULES)+VFILES+[PRE,'studio.mjs','native/production-native-worker.mjs']]);need({n for n,b in c.items() if cc.get(n)!=b}<=allowed,'Cloud drift')
 old['counts'](p,c,root);old['security'](p,c);need(not out.exists(),'Output must be new');out.mkdir(parents=True)
 report=dict(version=VERSION,phase=phase,sourceCandidate=SOURCE,sourceTree=TREE,baseAssets=BASE_ASSETS,sourceFingerprint=fp({n:b for n,b in p.items() if n.startswith('skills/') and n!=LEDGER}),testedPanelSourceSha256=sha((root/NATIVE/'native-panel.mjs').read_bytes()),cloudPanel=panel,cloudRuntimeSha256=fp({n[8:]:b for n,b in c.items() if n.startswith('runtime/')}),changedPortable={n:sha(b) for n,b in p.items() if pp[n]!=b},changedCloud={n:sha(b) for n,b in c.items() if cc.get(n)!=b},deploymentVerified=False,publicationVerified=False,stablePromotion=False,independentAccountVerified=False)
 if site:
  s,sp=runtime(rf(site),root,'site');wr(out/'site-runtime',s);report.update(siteRuntimeSha256=fp(s),sitePanel=sp,siteFullManifest={n:{'sha256':sha(b),'bytes':len(b)} for n,b in sorted(s.items())})
 if phase!='stage':
  need(row['sourceFingerprint']==report['sourceFingerprint'] and row['testedPanelSha256']==report['testedPanelSourceSha256'],'Ledger source/panel mismatch');report['releaseRecordDigest']=row['recordDigest']
 c['FILE-SHA256.json']=dump(md(c));wr(out/'cloud-runtime',c);assets={};members={}
 for n,files,sums in [('PlotPickle-Studio-3.1.58.zip',p,'SHA256SUMS.txt'),('PlotPickle-Studio-3.1.58-cloud-install-kit-preview.zip',c,'SHA256SUMS-cloud-install-kit-preview.txt')]:
  old['write_zip'](out/n,files);h=sha((out/n).read_bytes());(out/sums).write_bytes(f'{h}  {n}\n'.encode());assets[n]=h;assets[sums]=sha((out/sums).read_bytes());members[n]=fp(files)
 report.update(assets=assets,memberFingerprints=members);(out/'private-build-report.json').write_bytes(dump(report));print(json.dumps({k:v for k,v in report.items() if k!='siteFullManifest'},indent=2))
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--published',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--site',type=Path);ap.add_argument('--phase',choices=['stage','TESTED','LOCKED'],default='stage');a=ap.parse_args();build(a.root,a.published,a.out,a.site,a.phase)
