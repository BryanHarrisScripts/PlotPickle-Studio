"""Build reviewed private native QA overlay only (no account binding, deployment, project data)."""
import argparse,hashlib,json,re
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from sync_design_refinement_262 import ROOT,NATIVE,sync
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path,required=True);a=p.parse_args();sync(True)
sha=lambda b:hashlib.sha256(b).hexdigest();overlay=(NATIVE/'integrated-learn-overlay.mjs').read_bytes();anchor=b"from './integrated-learn-lessons.mjs'"
if overlay.count(anchor)!=1:raise ValueError('unexpected Learn module boundary')
files={'replacement-runtime/native/story-intake.mjs':(NATIVE/'story-intake.mjs').read_bytes(),'replacement-runtime/native/integrated-learn-overlay.mjs':overlay.replace(anchor,b"from '../integrated-learn-lessons.mjs'",1),'replacement-runtime/integrated-learn-lessons.mjs':(NATIVE/'integrated-learn-lessons.mjs').read_bytes()}
for n,b in files.items():
    if re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b):raise ValueError('unexpected account binding '+n)
a.output.parent.mkdir(parents=True,exist_ok=True)
if a.output.exists():raise ValueError('choose a new output')
with ZipFile(a.output,'w') as z:
    for n,b in sorted(files.items()):
        i=ZipInfo(n);i.create_system=3;z.writestr(i,b,compress_type=ZIP_DEFLATED)
with ZipFile(a.output) as z:
    assert z.testzip() is None and set(z.namelist())==set(files) and all(z.read(n)==b for n,b in files.items())
print(json.dumps({'archive':str(a.output),'sha256':sha(a.output.read_bytes()),'members':{n:sha(b) for n,b in files.items()},'separateStep':'Patch exact existing QA core only using sync_design_refinement_262.py --worker <private QA replacement-runtime/studio.mjs>; refuses mismatched anchors. Preserve prior QA harness and bindings. Do not substitute clean-kit core for actual Site core.'},indent=2))
