"""Build exact 3.0.16 developer preview from the immutable 3.0.15 kit."""
import argparse, hashlib, json, re, tempfile
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from prepare_film_qa_316 import stage, KIT
from verify_release_sync import ROOT, require, strictly_json, verify_zip
VERSION='3.0.16'; TAG='v3.0.16-preview.1'; BASE_DIGEST=KIT
PORTABLE='PlotPickle-Studio-3.0.16.zip'; CLOUD='PlotPickle-Studio-3.0.16-cloud-install-kit-preview.zip'; SUM='SHA256SUMS-cloud-install-kit-preview.txt'
PREVIEW=ROOT/'releases/3.0.16-preview'; COMPONENTS=ROOT/'web-components/native-studio'

def sha(data):return hashlib.sha256(data).hexdigest()
def build(base,artifacts):
    require(sha(base.read_bytes())==KIT,'immutable 3.0.15 base changed')
    with ZipFile(base) as z:
        require(strictly_json(z.read('FILE-SHA256.json'))=={n:sha(z.read(n)) for n in z.namelist() if n!='FILE-SHA256.json'},'base manifest changed')
    verify_zip((artifacts/PORTABLE).read_bytes(),(artifacts/'SHA256SUMS.txt').read_bytes(),PORTABLE,VERSION)
    with tempfile.TemporaryDirectory(prefix='plotpickle-316-kit-') as tmp:
        trial=Path(tmp)/'trial';stage(base,trial)
        files={p.relative_to(trial).as_posix():p.read_bytes() for p in trial.rglob('*') if p.is_file() and p.name!='BASE-KIT-FILE-SHA256.json'}
    files={n:v for n,v in files.items() if not n.startswith('skills-overlay/skills/')}
    with ZipFile(artifacts/PORTABLE) as z:
        for n in z.namelist():
            if n.startswith('skills/'):
                require(z.read(n)==(ROOT/n).read_bytes(),'portable skill changed '+n);files['skills-overlay/'+n]=z.read(n)
    for n in ['native-registration.mjs','native-launch.mjs','native-panel.mjs']:
        files['runtime/native/'+n]=(COMPONENTS/n).read_bytes()
    files['runtime/release.mjs']=(COMPONENTS/'release.mjs').read_bytes()
    for n in ['runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs','intake.test.mjs','learn.test.mjs','private-export-host.test.mjs']:
        files[n]=files[n].replace(b'3.0.15',b'3.0.16')
    files['learn.test.mjs']=files['learn.test.mjs'].replace(b"uri.replace('3.0.16','3.0.14')",b"uri.replace('3.0.16','3.0.14'),uri.replace('3.0.16','3.0.15')")
    files['README.md']=(PREVIEW/'cloud-setup.md').read_bytes()
    for n,data in files.items():
        require(not re.search(rb'(?:appgprj_[a-f0-9]{32}|asdk_app_sites_[a-f0-9]{32}|libfile_[a-f0-9]{32}|oaiapp_[a-f0-9]{32,}|plotpickle-studio-300\.avairis)',data), 'bound identity in '+n)
    files['FILE-SHA256.json']=(json.dumps({n:sha(v) for n,v in files.items()},indent=2,sort_keys=True)+'\n').encode()
    output=artifacts/CLOUD
    with ZipFile(output,'w') as z:
        for n in sorted(files):
            entry=ZipInfo(n);entry.create_system=3;z.writestr(entry,files[n],compress_type=ZIP_DEFLATED)
    (artifacts/SUM).write_bytes((sha(output.read_bytes())+'  '+CLOUD+'\n').encode())
    return output
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--artifacts',type=Path,default=ROOT/'dist');a=p.parse_args();print(build(a.base,a.artifacts))
