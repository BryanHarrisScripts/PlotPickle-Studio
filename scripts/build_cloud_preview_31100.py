"""Stage or build the 3.1.10 candidate from an independently verified 3.1.9 release.
Stage mode is isolated synthetic QA; package mode requires the existing release lock.
"""
import argparse, hashlib, json, re, runpy, subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from package_studio_download import ROOT,package,tracked_skills
from verify_release_sync import LEDGER,require,strictly_json,verify_zip
from sync_cinematic_look_recipes import process as sync_looks
from sync_evening_benchmark_learning import process as sync_evening

VERSION='3.1.10'
BASE='3.1.9'
BASE_COMMIT='30b9e9e32f4f4fbcf973157097285c664fef099d'
NATIVE=ROOT/'web-components/native-studio'
OUT=ROOT/'dist'
def digest(b):return hashlib.sha256(b).hexdigest()
def base_files(published):
    evidence=strictly_json((ROOT/'releases/3.1.9-preview/preview-evidence.json').read_bytes())
    require(evidence['version']==BASE and evidence['assets']['PlotPickle-Studio-3.1.9-cloud-install-kit-preview.zip']=='43383448632ef101995ca0aca758c671778674f250bd393eb6a5ee32eb4f7e41','Unexpected baseline')
    for n,h in evidence['assets'].items():require(digest((published/n).read_bytes())==h,'Baseline bytes differ '+n)
    with ZipFile(published/'PlotPickle-Studio-3.1.9-cloud-install-kit-preview.zip') as z:
        files={n:z.read(n) for n in z.namelist() if n!='FILE-SHA256.json'}
        require(len(z.namelist())==len(set(z.namelist())) and z.testzip() is None,'Baseline ZIP integrity')
        require(strictly_json(z.read('FILE-SHA256.json'))=={n:digest(b) for n,b in files.items()},'Baseline inventory')
    return files
def assemble(published,locked=False):
    sync_looks(True);sync_evening(True)
    files=base_files(published)
    changed=set(subprocess.check_output(['git','diff','--name-only',BASE_COMMIT,'--','skills'],cwd=ROOT,text=True).splitlines())
    with ZipFile(published/'PlotPickle-Studio-3.1.9.zip') as old:
        old_names={n for n in old.namelist() if n.startswith('skills/')}
        names=tracked_skills()
        require(old_names<=names and all(n in changed for n in names-old_names),'Unexpected skill ownership')
        require(sum(n.endswith('/SKILL.md') for n in names)==51,'Skill count drift')
        prior=strictly_json(old.read(LEDGER))['releases'];current=strictly_json((ROOT/LEDGER).read_bytes())['releases']
        if locked:
            require(current[:-1]==prior and current[-1]['version']==VERSION and current[-1]['state']=='LOCKED' and current[-1]['ownerReleaseApproval'],'Missing exact release lock')
            gate=runpy.run_path(str(ROOT/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](strictly_json((ROOT/LEDGER).read_bytes()))
        else:require(current==prior or (current[:-1]==prior and current[-1]['version']==VERSION),'Ledger drift')
        for n in names:
            raw=(ROOT/n).read_bytes()
            if n not in changed and n!=LEDGER:require(raw==old.read(n),'Unexpected unchanged skill bytes '+n)
            files['skills-overlay/'+n]=raw
        cate=old.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json')
        require(cate==(ROOT/'skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json').read_bytes(),'Catalogue drift')
        cat=strictly_json(cate);require(cat['count']==len(cat['files'])==340 and len({x['blob'] for x in cat['files']})==339,'Catalogue counts')
        idx=strictly_json((ROOT/'skills/plotpickle-creative/data/curriculum-index.json').read_bytes());require((idx['lessonCount'],idx['topicCount'],idx['sourceCount'])==(116,17,162),'Curriculum drift')
    for n in ('intake.test.mjs','learn.test.mjs','private-export-host.test.mjs','runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs'):
        require(BASE.encode() in files[n],'Missing base version '+n);files[n]=files[n].replace(BASE.encode(),VERSION.encode())
    anchor=b"uri.replace('3.1.10','3.1.8')";require(files['learn.test.mjs'].count(anchor)==1,'Launcher alias check')
    files['learn.test.mjs']=files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.10','3.1.9')",1)
    files['README.md']=(ROOT/'releases/3.1.10-preview/cloud-setup.md').read_bytes()
    files['runtime/release.mjs']=(NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs']=(NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','integrated-learn-overlay.mjs','studio-design-overlay.mjs','story-intake.mjs'):
        b=(NATIVE/n).read_bytes()
        if n=='native-panel.mjs':
            a=b"'../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'}";require(b.count(a)==1,'Catalogue import');b=b.replace(a,b"'../educational-screenplay-inventory.mjs'",1)
        if n in ('integrated-learn-overlay.mjs','studio-design-overlay.mjs'):
            a=b"from './integrated-learn-lessons.mjs'";require(b.count(a)==1,'Learn import');b=b.replace(a,b"from '../integrated-learn-lessons.mjs'",1)
        files['runtime/native/'+n]=b
    # Existing production host and all other runtime members are byte-identical.
    for n,b in files.items():
        require(not n.lower().endswith(('.pdf','.ppf','.fdx','.env','.mp4','mcp.json','site-config.json','.app.json')),'Private member '+n)
        require(not re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b),'Bound identity '+n)
    return files
def stage(published,dest):
    files=assemble(published);require(not dest.exists(),'New isolated stage only')
    for n,b in files.items():
        p=(dest/n).resolve();require(dest.resolve() in p.parents,'Unsafe path');p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    print('Verified 3.1.9 baseline and staged 3.1.10 candidate; no publication.')
def build(published):
    files=assemble(published,True);portable=package(OUT,'v'+VERSION)
    verify_zip(portable.read_bytes(),(OUT/'SHA256SUMS.txt').read_bytes(),portable.name,VERSION)
    with ZipFile(portable) as z,ZipFile(published/'PlotPickle-Studio-3.1.9.zip') as old:
        for n in z.namelist():
            if n.startswith('skills/'):require(files['skills-overlay/'+n]==z.read(n),'Skill overlay mismatch '+n)
            elif n not in ('plugin.json','.codex-plugin/plugin.json'):require(z.read(n)==old.read(n),'Unrelated package delta '+n)
    files['FILE-SHA256.json']=(json.dumps({n:digest(b) for n,b in files.items()},sort_keys=True,indent=2)+'\n').encode()
    kit=OUT/'PlotPickle-Studio-3.1.10-cloud-install-kit-preview.zip'
    with ZipFile(kit,'w') as z:
        for n in sorted(files):
            info=ZipInfo(n);info.create_system=3;z.writestr(info,files[n],compress_type=ZIP_DEFLATED)
    with ZipFile(kit) as z:require(z.testzip() is None and all(z.read(n)==b for n,b in files.items()),'Cloud readback')
    (OUT/'SHA256SUMS-cloud-install-kit-preview.txt').write_bytes((digest(kit.read_bytes())+'  '+kit.name+'\n').encode())
    for p in (portable,kit):print(digest(p.read_bytes()),p.name)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--published',type=Path,required=True);p.add_argument('--stage',type=Path);a=p.parse_args()
    if a.stage:stage(a.published,a.stage)
    else:build(a.published)
