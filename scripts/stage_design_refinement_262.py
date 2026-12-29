"""Stage only exact previous verified package, then two Learn projections in an isolated temp folder."""
import argparse,hashlib,json,subprocess
from pathlib import Path
from zipfile import ZipFile
from sync_design_refinement_262 import ROOT,NATIVE,patch_host,sync
p=argparse.ArgumentParser();p.add_argument('--published',type=Path,required=True);p.add_argument('--destination',type=Path,required=True);a=p.parse_args();sync(True)
sha=lambda b:hashlib.sha256(b).hexdigest()
e=json.loads((ROOT/'releases/3.1.8-preview/preview-evidence.json').read_bytes());name='PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip';kit=a.published/name
for n,expected in e['assets'].items():
    if sha((a.published/n).read_bytes())!=expected:raise ValueError('Previous published artifact changed')
if a.destination.exists():raise ValueError('Private stage must be new')
with ZipFile(kit) as z:
    if z.testzip() or len(z.namelist())!=len(set(z.namelist())):raise ValueError('Invalid source ZIP')
    files={n:z.read(n) for n in z.namelist() if n!='FILE-SHA256.json'}
    if json.loads(z.read('FILE-SHA256.json'))!={n:sha(b) for n,b in files.items()}:raise ValueError('Base member hash mismatch')
files['runtime/studio.mjs']=patch_host(files['runtime/studio.mjs']);files['runtime/integrated-learn-lessons.mjs']=(NATIVE/'integrated-learn-lessons.mjs').read_bytes();overlay=(NATIVE/'integrated-learn-overlay.mjs').read_bytes();anchor=b"from './integrated-learn-lessons.mjs'"
if overlay.count(anchor)!=1:raise ValueError('Projection anchor mismatch')
files['runtime/native/integrated-learn-overlay.mjs']=overlay.replace(anchor,b"from '../integrated-learn-lessons.mjs'",1)
# In the combined review candidate, preserve the exact guarded #253 native module.
files['runtime/native/story-intake.mjs']=(NATIVE/'story-intake.mjs').read_bytes()
# A clean-kit host's regression suite compares bundled canonical lessons with
# runtime responses, so stage the exact reviewed skill deltas as well. Prior
# ZIP/member verification above remains independent; ledger stays untouched.
reviewed=subprocess.check_output(['git','diff','--name-only','4da49677ca65fe34a5ee29b4d682e5e76c94eb39','HEAD','--','skills/'],cwd=ROOT,text=True).splitlines()
for n in reviewed:
    if not n.startswith('skills/') or 'release-index.v1.json' in n:raise ValueError('Unsafe skill scope '+n)
    q=ROOT/n
    if not q.is_file():raise ValueError('Missing reviewed skill '+n)
    files['skills-overlay/'+n]=q.read_bytes()
for n,b in files.items():
    path=(a.destination/n).resolve()
    if a.destination.resolve() not in path.parents:raise ValueError('Unsafe path')
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b)
print('Isolated 3.1.8 #253/#261/#262 private host staged. No deployment, provider, media or real project.')
