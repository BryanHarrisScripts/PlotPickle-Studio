"""Build 3.0.18 preview from immutable, published 3.0.17 and exact reviewed recovery code."""
import argparse, hashlib, importlib.util, json, re, tempfile
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from verify_release_sync import ROOT, require, strictly_json, verify_zip
VERSION='3.0.18'; TAG='v3.0.18-preview.1'
BASE_DIGEST='2212a4acb55510e694d5a9195f3cc8dbe0ff2087921cdec7c6673a3ed587e902'
PORTABLE='PlotPickle-Studio-3.0.18.zip'; CLOUD='PlotPickle-Studio-3.0.18-cloud-install-kit-preview.zip'
SUM='SHA256SUMS-cloud-install-kit-preview.txt'
PREVIEW=ROOT/'releases/3.0.18-preview'
def sha(data):return hashlib.sha256(data).hexdigest()
def one(b,a,c):
    require(b.count(a)==1,'Unexpected version anchor: '+str(a));return b.replace(a,c)
def member_fingerprint(path):
    with ZipFile(path) as z:
        require(len(set(z.namelist()))==len(z.namelist()) and z.testzip() is None,'corrupt or duplicate ZIP')
        return sha(''.join(sha(z.read(n))+'  '+n+'\n' for n in sorted(z.namelist())).encode())
def stage_from_public(base,dest):
    require(sha(base.read_bytes())==BASE_DIGEST,'immutable 3.0.17 base changed')
    with tempfile.TemporaryDirectory(prefix='pp317-base-') as temp:
        path=Path(temp)
        with ZipFile(base) as z:
            require(strictly_json(z.read('FILE-SHA256.json'))=={n:sha(z.read(n)) for n in z.namelist() if n!='FILE-SHA256.json'},'base manifest changed')
            z.extractall(path)
        spec=importlib.util.spec_from_file_location('recovery_stage',ROOT/'scripts/fixtures/recovery-318/stage_recovery.py')
        stage=importlib.util.module_from_spec(spec);spec.loader.exec_module(stage)
        stage.stage(path,dest,published=True)
def build(base,artifacts):
    verify_zip((artifacts/PORTABLE).read_bytes(),(artifacts/'SHA256SUMS.txt').read_bytes(),PORTABLE,VERSION)
    with tempfile.TemporaryDirectory(prefix='pp318-stage-') as temp:
        dest=Path(temp)/'trial';stage_from_public(base,dest)
        files={p.relative_to(dest).as_posix():p.read_bytes() for p in dest.rglob('*') if p.is_file() and p.name!='BASE-317-FILE-SHA256.json' and not p.relative_to(dest).as_posix().startswith('skills-overlay/skills/')}
    with ZipFile(artifacts/PORTABLE) as z:
        for n in z.namelist():
            if n.startswith('skills/'):
                require(z.read(n)==(ROOT/n).read_bytes(),'portable skill changed '+n)
                files['skills-overlay/'+n]=z.read(n)
    for n in ('intake.test.mjs','learn.test.mjs','private-export-host.test.mjs','runtime/clean-worker.mjs','runtime/release.mjs','runtime/native/native-launch.mjs','runtime/native/native-panel.mjs','runtime/native/native-registration.mjs','runtime/native/production-native-worker.mjs'):
        require(b'3.0.17' in files[n],'Missing previous release version '+n)
        b=files[n].replace(b'3.0.17',b'3.0.18')
        if n.endswith('native-registration.mjs'):
            require(b.count(b"'3.0.15','3.0.16']")==2,'previous version aliases')
            b=b.replace(b"'3.0.15','3.0.16']",b"'3.0.15','3.0.16','3.0.17']")
        if n=='learn.test.mjs':
            x=b"uri.replace('3.0.18','3.0.16')"
            b=one(b,x,x+b",uri.replace('3.0.18','3.0.17')")
        files[n]=b
    index=strictly_json((ROOT/'skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json').read_bytes())
    require(index['count']==len(index['files'])==318,'inventory differs')
    require(index==strictly_json((ROOT/'education/screenplay-inventory.v1.json').read_bytes()),'staged catalogue differs')
    files['runtime/educational-screenplay-inventory.mjs']=('// Generated from the pinned public GitHub tree; contains no PDF bytes.\nexport default '+json.dumps(index,ensure_ascii=False,separators=(',',':'))+';\n').encode('utf8')
    files['README.md']=(PREVIEW/'cloud-setup.md').read_bytes()
    for n,b in files.items():
        require(not re.search(rb'(?:appgprj_[a-f0-9]{32}|asdk_app_sites_[a-f0-9]{32}|libfile_[a-f0-9]{32}|oaiapp_[a-f0-9]{32,}|plotpickle-studio-300\.avairis)',b),'bound private identity '+n)
        require(not n.lower().endswith(('.pdf','.ppf','.fdx','.mp4','.env','site-config.json','.openai/hosting.json','.app.json','mcp.json')),'unexpected cloud member '+n)
    files['FILE-SHA256.json']=(json.dumps({n:sha(b) for n,b in files.items()},indent=2,sort_keys=True)+'\n').encode()
    output=artifacts/CLOUD
    with ZipFile(output,'w') as z:
        for n in sorted(files):
            entry=ZipInfo(n); entry.create_system=3;z.writestr(entry,files[n],compress_type=ZIP_DEFLATED)
    (artifacts/SUM).write_bytes((sha(output.read_bytes())+'  '+CLOUD+'\n').encode())
    return output
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--artifacts',type=Path,default=ROOT/'dist');a=p.parse_args();print(build(a.base,a.artifacts))
