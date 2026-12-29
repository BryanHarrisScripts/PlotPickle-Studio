"""Stage a private #273 test tree from the verified 3.1.9 preview; no deployment/version change."""
import argparse,hashlib,json,subprocess
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
ROOT=Path(__file__).resolve().parents[1];NATIVE=ROOT/'web-components/native-studio';sha=lambda b:hashlib.sha256(b).hexdigest()
def overlay():
    p=(NATIVE/'integrated-learn-overlay.mjs').read_bytes();anchor=b"from './integrated-learn-lessons.mjs'"
    if p.count(anchor)!=1:raise ValueError('Learn projection boundary')
    return {'replacement-runtime/native/story-intake.mjs':(NATIVE/'story-intake.mjs').read_bytes(),'replacement-runtime/native/integrated-learn-overlay.mjs':p.replace(anchor,b"from '../integrated-learn-lessons.mjs'",1),'replacement-runtime/integrated-learn-lessons.mjs':(NATIVE/'integrated-learn-lessons.mjs').read_bytes()}
def stage(published,dest):
    evidence=json.loads((ROOT/'releases/3.1.9-preview/preview-evidence.json').read_bytes())
    for n,expected in evidence['assets'].items():
        if sha((published/n).read_bytes())!=expected:raise ValueError('Previous public asset mismatch '+n)
    if dest.exists():raise ValueError('Choose fresh private destination')
    with ZipFile(published/'PlotPickle-Studio-3.1.9-cloud-install-kit-preview.zip') as z:
        if z.testzip() or len(z.namelist())!=len(set(z.namelist())):raise ValueError('Unsafe prior ZIP')
        files={n:z.read(n) for n in z.namelist() if n!='FILE-SHA256.json'}
        if json.loads(z.read('FILE-SHA256.json'))!={n:sha(b) for n,b in files.items()}:raise ValueError('Prior member mismatch')
    for n,b in overlay().items():files[n.replace('replacement-runtime/','runtime/',1)]=b
    paths=subprocess.check_output(['git','diff','--name-only','30b9e9e32f4f4fbcf973157097285c664fef099d','--','skills/'],cwd=ROOT,text=True).splitlines()+subprocess.check_output(['git','ls-files','--others','--exclude-standard','skills/'],cwd=ROOT,text=True).splitlines()
    for n in sorted(set(paths)):
        if not n.startswith('skills/') or 'release-index.v1.json' in n:raise ValueError('Unexpected scope '+n)
        files['skills-overlay/'+n]=(ROOT/n).read_bytes()
    for name,body in files.items():
        p=(dest/name).resolve();assert dest.resolve() in p.parents;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(body)
    print('Verified private 3.1.9 #273 test runtime; core unchanged; no project access')
def qa(dest):
    if dest.exists():raise ValueError('Choose new archive')
    files=overlay();dest.parent.mkdir(parents=True,exist_ok=True)
    with ZipFile(dest,'w') as z:
        for n,b in sorted(files.items()):
            i=ZipInfo(n);i.create_system=3;z.writestr(i,b,compress_type=ZIP_DEFLATED)
    with ZipFile(dest) as z:assert z.testzip() is None and all(z.read(n)==b for n,b in files.items())
    print(json.dumps({'sha256':sha(dest.read_bytes()),'members':{n:sha(b) for n,b in files.items()},'core':'UNCHANGED; existing 3.1.9 hosted lesson projection already imports current exports. Apply only to isolated signed-in fictional QA.'},indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--published',type=Path);p.add_argument('--destination',type=Path);p.add_argument('--qa-overlay',type=Path);a=p.parse_args()
    if a.qa_overlay and not a.published and not a.destination:qa(a.qa_overlay)
    elif a.published and a.destination and not a.qa_overlay:stage(a.published,a.destination)
    else:p.error('Choose --published and --destination OR --qa-overlay')