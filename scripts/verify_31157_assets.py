#!/usr/bin/env python3
"""Independent exact 3.1.57 preview artifact verification, no writes or deploy."""
from pathlib import Path
from zipfile import ZipFile
import argparse,hashlib,json,runpy
ROOT=Path(__file__).resolve().parents[1]
PORT='PlotPickle-Studio-3.1.57.zip';KIT='PlotPickle-Studio-3.1.57-cloud-install-kit-preview.zip'
LEDGER='skills/plotpickle-release-lock/references/release-index.v1.json'
sha=lambda b:hashlib.sha256(b).hexdigest()
def verify(directory,rebuild=False):
 record=json.loads((ROOT/'releases/3.1.57-preview/preview-evidence.json').read_bytes())
 assert record['version']=='3.1.57' and record['tag']=='v3.1.57-preview.1' and record['scope']=='hosted-studio-and-developer-preview'
 assert record['status'] in ('tested','approved')
 if record['status']=='approved':assert record['ownerReleaseApproval'] and record['delegatedApproval']
 else:assert not record['ownerReleaseApproval'] and not record['delegatedApproval']
 assert not record['deploymentVerified'] and not record['independentAccountVerified'] and not record['stableReleaseVerified'] and record['stable']=='3.0.0'
 gate=runpy.run_path(str(ROOT/'skills/plotpickle-release-lock/scripts/release_lock.py'))
 ledger=json.loads((ROOT/LEDGER).read_bytes()); gate['validate'](ledger);row=ledger['releases'][-1]
 if record['status']=='approved':gate['check_lock'](row)
 else:assert row['state']=='TESTED' and rebuild
 assert row['state']==('LOCKED' if record['status']=='approved' else 'TESTED') and row['recordDigest']==record['approvedRecordDigest'] and record['testedSource'] in row['evidence']
 assert not row['deploymentVerified'] and len(ledger['releases'])==146
 assets={};files={}
 for n,s in ((PORT,'SHA256SUMS.txt'),(KIT,'SHA256SUMS-cloud-install-kit-preview.txt')):
  h=sha((directory/n).read_bytes());raw=(directory/s).read_bytes();assert raw==f'{h}  {n}\n'.encode();assets[n]=h;assets[s]=sha(raw)
  with ZipFile(directory/n) as z:
   names=z.namelist();assert len(names)==len(set(names)) and z.testzip() is None
   d={k:z.read(k) for k in names};files[n]=d
   fingerprint=sha(''.join(sha(v)+'  '+k+'\n' for k,v in sorted(d.items())).encode())
   assert fingerprint==record['memberFingerprints'][n],n
 if not rebuild:assert assets==record['assets'],'Immutable release ZIP/checksum mismatch'
 p,c=files[PORT],files[KIT]
 assert p[LEDGER]==(ROOT/LEDGER).read_bytes()==c['skills-overlay/'+LEDGER]
 assert all(c['skills-overlay/'+k]==v for k,v in p.items() if k.startswith('skills/'))
 assert json.loads(c['FILE-SHA256.json'])=={k:sha(v) for k,v in c.items() if k!='FILE-SHA256.json'}
 for n in ('plugin.json','.codex-plugin/plugin.json'):assert json.loads(p[n])['version']=='3.1.57'
 assert sha(c['runtime/native/native-panel.mjs'])==record['testedPanelSha256']
 assert sha(''.join(sha(v)+'  '+k[len('runtime/'):]+'\n' for k,v in sorted(c.items()) if k.startswith('runtime/')).encode())==record['testedRuntimeSha256']
 assert len(p)==496 and len(c)==633
 return {'version':'3.1.57','independentlyVerified':True,'rebuild':rebuild,'assets':assets,'memberFingerprints':record['memberFingerprints'],'recordDigest':row['recordDigest'],'state':row['state'],'deploymentVerified':False}
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('directory',type=Path);ap.add_argument('--rebuild',action='store_true');a=ap.parse_args();print(json.dumps(verify(a.directory,a.rebuild),indent=2))
