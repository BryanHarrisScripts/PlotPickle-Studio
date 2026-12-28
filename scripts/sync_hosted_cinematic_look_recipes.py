"""Read-only private QA staging from the independently verified live baseline.
Patch only the existing Learn projection and native Lookbook selectors.
No release package, provider, publication, app binding or project writes.
"""
import argparse, hashlib,json
from pathlib import Path
from zipfile import ZipFile
from sync_cinematic_look_recipes import process, ROOT

NATIVE=ROOT/'web-components/native-studio'
OLD_IMPORT=b"import { INTEGRATED_LEARN_TOPICS, PRODUCTION_CRAFT_LABS } from './integrated-learn-lessons.mjs';"
NEW_IMPORT=b"import { INTEGRATED_LEARN_TOPICS, PRODUCTION_CRAFT_LABS, CINEMATIC_LOOK_LABS } from './integrated-learn-lessons.mjs';"
OLD_SECTION=b"const section = PRODUCTION_CRAFT_LABS[topic.topic.id + '/' + lesson.id];"
NEW_SECTION=b"const section = PRODUCTION_CRAFT_LABS[topic.topic.id + '/' + lesson.id] ?? CINEMATIC_LOOK_LABS[topic.topic.id + '/' + lesson.id];"

def digest(b): return hashlib.sha256(b).hexdigest()
def verified_bytes(b):
    if b.count(NEW_IMPORT)==b.count(NEW_SECTION)==1 and not b.count(OLD_IMPORT) and not b.count(OLD_SECTION): return b
    if b.count(OLD_IMPORT)!=1 or b.count(OLD_SECTION)!=1 or NEW_IMPORT in b or NEW_SECTION in b:
        raise ValueError('Current hosted production lab boundary changed')
    return b.replace(OLD_IMPORT,NEW_IMPORT,1).replace(OLD_SECTION,NEW_SECTION,1)
def sync(worker):
    process(True)
    b=worker.read_bytes()
    n=verified_bytes(b)
    if n!=b: worker.write_bytes(n)

def stage(published,destination):
    process(True)
    evidence=json.loads((ROOT/'releases/3.1.7-preview/preview-evidence.json').read_bytes())
    name='PlotPickle-Studio-3.1.7-cloud-install-kit-preview.zip'
    for n,expected in evidence['assets'].items():
        if digest((published/n).read_bytes())!=expected: raise ValueError('Published base mismatch: '+n)
    p=published/name
    expected=evidence['assets'][name]
    if digest(p.read_bytes())!=expected: raise ValueError('Published baseline mismatch')
    if destination.exists(): raise ValueError('Stage to a new isolated directory, not an existing worker')
    with ZipFile(p) as z:
        names=z.namelist()
        if len(names)!=len(set(names)) or z.testzip() is not None: raise ValueError('Invalid archive')
        files={n:z.read(n) for n in names if n!='FILE-SHA256.json'}
        if json.loads(z.read('FILE-SHA256.json'))!={n:digest(b) for n,b in files.items()}: raise ValueError('Baseline inventory mismatch')
    files['runtime/studio.mjs']=verified_bytes(files['runtime/studio.mjs'])
    files['runtime/integrated-learn-lessons.mjs']=(NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('studio-design-overlay.mjs','integrated-learn-overlay.mjs'):
        data=(NATIVE/n).read_bytes()
        anchor=b"from './integrated-learn-lessons.mjs'"
        if data.count(anchor)!=1: raise ValueError('Native projection module boundary changed')
        files['runtime/native/'+n]=data.replace(anchor,b"from '../integrated-learn-lessons.mjs'",1)
    for n,b in files.items():
        target=(destination/n).resolve()
        if destination.resolve() not in target.parents: raise ValueError('Invalid private stage path: '+n)
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(b)
    print('Private baseline verified; exact Learn and Lookbook candidate staged. No deploy.')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--worker',type=Path)
    p.add_argument('--published',type=Path)
    p.add_argument('--destination',type=Path)
    a=p.parse_args()
    if a.worker and not a.published and not a.destination: sync(a.worker)
    elif a.published and a.destination and not a.worker: stage(a.published,a.destination)
    else: p.error('Choose --worker OR --published and --destination')
