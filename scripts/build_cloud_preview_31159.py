#!/usr/bin/env python3
"""Byte-exact locally and hosted qualified 3.1.59 developer preview; no deployment."""
from pathlib import Path
import argparse,hashlib,json,runpy,subprocess,tempfile
BASE='3.1.58'; VERSION='3.1.59'; SOURCE='e8c1d7b98d67f73c35b17fd250281a980cb6514c'; TREE='70bf20bd3c4afc1897b391e257fcdc8a7b615a3b'
PREVIOUS_RECORD='ef91bba5c7d1a857d1dbf55d7f5a6ce7ffe55ebe239e7b284494d3a48cd231bd'
BASE_SITE='e9e3ec9131d0fb2988940e5b260447f516b827c5ffb15f112d5a66c7ca77936c'; BASE_CLOUD='90555bc464f5199558646dfd91f2512b6a27842d40e71ebc7f2dc05b447a1e91'
FINAL={'site':'3059a8f762f559f292845e31a856310d47f5d53a8a4ef43310723e0865086b25','cloud':'edd44cef9159b1b990ea5366ea0510b50502bd8b990bae4e987b55ad967861e0'}
ENGINE={'site':'4a27f3f14e4a705c3fff7ad5bfc8f490e2708b8eddd977b5da595b93fe393267','cloud':'9df03d0f15160062292f2b98a8e1d9e4f8d7d13ee982d7111440fec85bff3a5e'}
ENGINE_FINAL={'site':'74bf2eb70b13d110260441276be7904a575a8f74a281331fe72f688969442ae6','cloud':'2fe50a54be40abdc3b1c443fb58f4bd8baba05d37564c00ef713d02980a9f7a8'}
BASE_ASSETS={'PlotPickle-Studio-3.1.58-cloud-install-kit-preview.zip': '2ce1ba54d0f05261b9d8a7fc395c1f2964e9e64fa8ec3e8039dafd99db04862b', 'PlotPickle-Studio-3.1.58.zip': '2142dec5d4e7e408b31176278af53d2dacf7209e0f8cf8a203789828e3caf830', 'SHA256SUMS-cloud-install-kit-preview.txt': '9468643e4d3a3fbdb0d61025b04de3218ac43b5b4c4ab245475aa16aaea21f68', 'SHA256SUMS.txt': '8d13b7c327376a245955f9c2f218a368187f3ecc37697e8905ab1d371235b652'}
MODULES={'release.mjs': '26918e031f8eb6a4c19a69714d7ac5b67524b533e9de6cd9e50fec662f09b65a', 'native/bound-ambience-revision.mjs': '4dd68170dbe8ee40dc926257e0aee89ada2da8d8db2bba32d29ab7e4a84f7745', 'native/control-graph.mjs': '18b6328db1f220266a52d903417bef9a688272da9dd3fddf75f3c859d71814aa', 'native/editor-timeline.mjs': '4b5a9b25a43d7978bf7bc6181c7a037e3ef4c390766defb0d909d8d5ca777bcb', 'native/isolated-workspace-panel.mjs': 'acf2bbca0f3cec18e42adadae78537bdb03d4fac34cfa5beb51dc0595758d79d', 'native/knowledge-retrieval.mjs': '93c8b8b46e3d34e829a6dcf9ce5b3ed96910741d2cedbc626a47fcab0a075e13', 'native/learn-action.mjs': '86eabe942c9869182e7ab83a4ce109b0d950dbd7b135687379d0a01187afd6b3', 'native/locked-still-revision-engine.mjs': 'c69b84ba65baa0311f23efb151036cd63044810cdb86cb05cdb23f0bf81a0fe2', 'native/native-launch.mjs': '7f8e913aa8a6c708d895e4e7eb4cbb102e55f5e928f974aa9d3f4b08bd1536b7', 'native/separate-production-opening.mjs': '44c2baf596474fd6e4cd95f170439ae1b4baf1703a9f9b1486b4ca226c969ad7', 'native/separate-still-revision.mjs': 'fcae37ed5c0f32f7a2601799547ca8946ec0da614f9b1f880dc944ec64e721c9'}
REFS={'skills/plotpickle-creative/references/action-lines-to-cinematic-decisions.md': '4fede2d32c30cb1f309ae8365964831cf8c7210fa6e8d8192487effb0af4c84c', 'skills/plotpickle-creative/references/opening-titles-and-musical-identity.md': '6276728a73d85885121e2697728eff01d3e9227244e67981bf81e7a2c36c4503'}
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
 if n.endswith('learn.test.mjs'):
  a=b"uri.replace('3.1.59','3.1.57')";need(b.count(a)==1,'Learn alias anchor');b=b.replace(a,a+b",uri.replace('3.1.59','3.1.58')")
 return b
def compose(rt,root):
 path=rt/PRE
 if path.exists():path.unlink()
 j=json.loads(subprocess.check_output(['node',str(root/'scripts/fixtures/separate-production-251/precompose-native-panel.mjs'),str(rt),str(path)]));need(j['exactRoundTrip'] and j['bytes']<=3400000,'precompose failed');return j

def runtime(old,root,kind):
 need(fp(old)==(BASE_SITE if kind=='site' else BASE_CLOUD),'Wrong immutable base '+kind)
 new=dict(old);raw=old['studio.mjs'];need(sha(raw)==ENGINE[kind],'Engine base mismatch')
 anchor=b'lockedStillRevisionInternal(name,request,env,args,{readState,hashBytes,mediaKey,keyFor})'
 need(raw.count(anchor)==1,'Engine anchor mismatch')
 raw=raw.replace(anchor,b'lockedStillRevisionInternal(name,request,env,args,{readState,hashBytes,mediaKey,keyFor,audioKey,inspectAudio,approvalStateView})')
 need(sha(raw)==ENGINE_FINAL[kind],'Hosted engine mismatch');new['studio.mjs']=raw
 for n,h in MODULES.items():
  b=(root/NATIVE/Path(n).name).read_bytes();need(sha(b)==h,'Tested module drift '+n);new[n]=b
 for n in ['native/native-panel.mjs']:new[n]=version(old[n],n)
 n='native/native-registration.mjs';new[n]=(root/NATIVE/Path(n).name).read_bytes()
 if kind=='site':
  new[n]=new[n].replace(b"const domain = '__PP_SITE_ORIGIN__';",b"// Hosts may retain launch names across releases. Keep the version in the panel and resource metadata.\nconst domain = 'https://plotpickle-studio-300.avairis.chatgpt.site';")
 if kind=='cloud':new['clean-worker.mjs']=version(old['clean-worker.mjs'],'clean-worker.mjs')
 with tempfile.TemporaryDirectory(prefix='pp359-compose-') as t:
  p=Path(t);wr(p,{n:b for n,b in new.items() if n!=PRE});panel=compose(p,root);new[PRE]=(p/PRE).read_bytes().split(b'\n',1)[1]
 need(fp(new)==FINAL[kind],'Exact hosted-tested runtime drift '+kind)
 need(set(new)-set(old)=={'native/bound-ambience-revision.mjs'} and set(old)<=set(new),'Runtime inventory drift')
 need({n for n,b in new.items() if old.get(n)!=b}==set(MODULES)|{'studio.mjs',PRE,'native/native-panel.mjs','native/native-registration.mjs'}|({'clean-worker.mjs'} if kind=='cloud' else set()),'Unexpected runtime changes')
 return new,panel
def build(root,published,out,site=None,phase='stage'):
 old=runpy.run_path(str(root/'scripts/build_cloud_preview_31155.py'))
 need(subprocess.check_output(['git','-C',str(root),'rev-parse',SOURCE+'^{tree}']).decode().strip()==TREE,'Wrong tested source tree');need(subprocess.run(['git','-C',str(root),'merge-base','--is-ancestor',SOURCE,'HEAD']).returncode==0,'Wrong ancestor')
 for n,h in BASE_ASSETS.items():need(sha((published/n).read_bytes())==h,'Bad old asset '+n)
 pp=old['unzip'](published/'PlotPickle-Studio-3.1.58.zip');cc=old['unzip'](published/'PlotPickle-Studio-3.1.58-cloud-install-kit-preview.zip');need(json.loads(cc.pop('FILE-SHA256.json'))==md(cc),'Base cloud inventory');need(all(cc['skills-overlay/'+n]==b for n,b in pp.items() if n.startswith('skills/')),'Base skill parity')
 p,c=dict(pp),dict(cc)
 for n in MANIFESTS:
  b=(root/n).read_bytes();need(json.loads(b)==dict(json.loads(pp[n]),version=VERSION),'Manifest drift '+n);p[n]=b
 for n,h in REFS.items():
  p[n]=(root/n).read_bytes();need(sha(p[n])==h,'Tested reference drift '+n)
 p[LEDGER]=(root/LEDGER).read_bytes();l=json.loads(p[LEDGER]);prior=json.loads(pp[LEDGER]);need(prior['releases'][-1]['recordDigest']==PREVIOUS_RECORD,'Wrong last good')
 if phase=='stage':need(l==prior,'Prior ledger changed')
 else:
  need(l['releases'][:-1]==prior['releases'] and len(l['releases'])==148,'Prior ledger changes');gate=runpy.run_path(str(root/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](l);row=l['releases'][-1];need(row['version']==VERSION and row['state']==phase and row['deploymentVerified'] is False,'Wrong state');
  if phase=='LOCKED':gate['check_lock'](row)
 for n in (*REFS,LEDGER):c['skills-overlay/'+n]=p[n]
 rt={n[8:]:b for n,b in cc.items() if n.startswith('runtime/')};rt,panel=runtime(rt,root,'cloud');c.update({'runtime/'+n:b for n,b in rt.items()})
 for n in TFILES:
  if not n.startswith("runtime/"):c[n]=version(c[n],n)
 c['README.md']=(root/'releases/3.1.59-preview/cloud-setup.md').read_bytes()
 need(set(p)-set(pp)=={list(REFS)[1]} and set(pp)<=set(p) and {n for n,b in p.items() if pp.get(n)!=b}<=set(MANIFESTS+list(REFS)+[LEDGER]),'Portable drift')
 allowed=set(TFILES+['README.md','skills-overlay/'+LEDGER]+['skills-overlay/'+n for n in REFS]+['runtime/'+n for n in list(MODULES)+VFILES+[PRE,'studio.mjs']]);need({n for n,b in c.items() if cc.get(n)!=b}<=allowed,'Cloud drift')
 old['counts'](p,c,root);old['security'](p,c);need(not out.exists(),'Output must be new');out.mkdir(parents=True)
 report=dict(version=VERSION,phase=phase,sourceCandidate=SOURCE,sourceTree=TREE,baseAssets=BASE_ASSETS,sourceFingerprint=fp({n:b for n,b in p.items() if n.startswith('skills/') and n!=LEDGER}),testedPanelSourceSha256=sha((root/NATIVE/'native-panel.mjs').read_bytes()),cloudPanel=panel,cloudRuntimeSha256=fp({n[8:]:b for n,b in c.items() if n.startswith('runtime/')}),changedPortable={n:sha(b) for n,b in p.items() if pp.get(n)!=b},changedCloud={n:sha(b) for n,b in c.items() if cc.get(n)!=b},deploymentVerified=False,publicationVerified=False,stablePromotion=False,independentAccountVerified=False)
 if site:
  s,sp=runtime(rf(site),root,'site');wr(out/'site-runtime',s);report.update(siteRuntimeSha256=fp(s),sitePanel=sp,siteFullManifest={n:{'sha256':sha(b),'bytes':len(b)} for n,b in sorted(s.items())})
 if phase!='stage':
  need(row['sourceFingerprint']==report['sourceFingerprint'] and row['testedPanelSha256']==report['testedPanelSourceSha256'],'Ledger source/panel mismatch');report['releaseRecordDigest']=row['recordDigest']
 c['FILE-SHA256.json']=dump(md(c));wr(out/'cloud-runtime',c);assets={};members={}
 for n,files,sums in [('PlotPickle-Studio-3.1.59.zip',p,'SHA256SUMS.txt'),('PlotPickle-Studio-3.1.59-cloud-install-kit-preview.zip',c,'SHA256SUMS-cloud-install-kit-preview.txt')]:
  old['write_zip'](out/n,files);h=sha((out/n).read_bytes());(out/sums).write_bytes(f'{h}  {n}\n'.encode());assets[n]=h;assets[sums]=sha((out/sums).read_bytes());members[n]=fp(files)
 report.update(assets=assets,memberFingerprints=members);(out/'private-build-report.json').write_bytes(dump(report));print(json.dumps({k:v for k,v in report.items() if k!='siteFullManifest'},indent=2))
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--published',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--site',type=Path);ap.add_argument('--phase',choices=['stage','TESTED','LOCKED'],default='stage');a=ap.parse_args();build(a.root,a.published,a.out,a.site,a.phase)
