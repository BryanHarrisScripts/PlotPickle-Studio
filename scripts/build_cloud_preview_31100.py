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
# Exact reviewed source b0b31fd; no unrelated package mutations.
AUTHORIZED={
  "skills/plotpickle-animation-motion-v1/SKILL.md": "7c8fcb013f8925a239ad1f3eed358e9f93a30a5d957e08cf715d58258750ab27",
  "skills/plotpickle-assets/SKILL.md": "24113894fd74e455132188ad60ad89a803e767cce66df24b650a4f33dc1954b8",
  "skills/plotpickle-character-psychology/SKILL.md": "9e013c8f240a262d34e819fdbcbeab3494ca781612bbc4456cda05fd943e6ade",
  "skills/plotpickle-cinematographer/SKILL.md": "84f6e5599f7ba7a4b56cfb1022c3906685c56d1b6816e9829f07f44ec9ed877f",
  "skills/plotpickle-continuity/SKILL.md": "06f2c03d24253928c39d2ca6076b24b43adb9b67ca0f449e77feaa01fda1c739",
  "skills/plotpickle-creative-editor/SKILL.md": "8734e7e587ec28bc5aba04ffe43215491b084a1565a4e9e552f35dea15e411ff",
  "skills/plotpickle-creative-reviewer/SKILL.md": "d9c7d572f3706e9b06a36f037217299f6f59bc88a1addc5bc4adeb32b317a6f8",
  "skills/plotpickle-creative/SKILL.md": "c0c8cafe331d17b6dd7350d96e7c7babc890bd13a4d7319aaa0e2bb65b9062df",
  "skills/plotpickle-creative/data/cinematic-look-recipes.v1.json": "a23a20cdaa27b228a2490870a7faa6c1921d699ed531f20f8974758d47cd9403",
  "skills/plotpickle-creative/data/curriculum-index.json": "92d45b91675f5f05ed79e4af92ec5813c654e2df27f2f368edbcfab11981292f",
  "skills/plotpickle-creative/data/curriculum-package-manifest.json": "ea7e8c322f590cdca162019a673a818bb92889c55c197f97db25d75eb7af981b",
  "skills/plotpickle-creative/data/evening-benchmark-learning.v1.json": "9f3e4b1de8b2f52fcaf8f67a03259e874fb855ec7094387c9a49635f278a90ed",
  "skills/plotpickle-creative/data/learn/visual-storytelling.json": "33d96e0ff5d8a4cd3bc41bc9d20a1239f73592427e27ccf75804e6dd4d94e424",
  "skills/plotpickle-creative/data/learn/writing-craft-lab.json": "73acc23f8eb5b8685f3c1efc28217058e6477a9f1fd5633a5fe677ee39b31440",
  "skills/plotpickle-creative/references/cinematic-look-lab.md": "40f6bd3b5856da7299ea3c575a244976c9bb9b7eb22860719356d55c79004e41",
  "skills/plotpickle-creative/references/evening-benchmark-creative-practice.md": "92567a49eaade200645091eb4b9937c74111a7f8860477fb626be36728abb418",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/01-sound-of-metal.md": "5d9e3d6f8298139099bf3052245c18fcb3caa177d3ec1d1cd7c4ec6601fd39d5",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/02-nope.md": "ed5a1cfebd536013c1cca63804675055262175aad57b904ac06ef4118b24e3e4",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/03-aftersun.md": "3bc724a521e8f7a778f7392f714bfc3716155f7b9f60bd67c22dc78f1e023f17",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/04-september-5.md": "20c9d1637463771980e4fddf42c55777e5eba5904c897b81016e18fb940d0040",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening.md": "b546b511ceb84217c87cc92cfa94440b4daaea15570183eb3025a8dedc160337",
  "skills/plotpickle-creative/references/overnight-benchmark-index.md": "16db5d6b4333052aefbbf7fd02316e8b51b790fdf5fdc7d329ca2b862b87e1d0",
  "skills/plotpickle-creative/references/production-craft-labs.md": "9a1fac33fe0ce6f2033f3e329a14041320c43a03895d13514587fa90178f9cdd",
  "skills/plotpickle-creative/references/screenplay-craft-calibration.md": "595a4f246a25c13102e4d35753445266aafef88f78be1871d1279cfbfb0c6883",
  "skills/plotpickle-dialogue-shape/SKILL.md": "ef8c8953d4b1045781af4e98e2f5a5f788bda03edc536771a444005f2c27af8f",
  "skills/plotpickle-director/SKILL.md": "a32db4da8c6ffb703e4b43fb4b6172050087a1058c4b7e8c005b9b7ffb5db83f",
  "skills/plotpickle-editor/SKILL.md": "7be04964bfebe21519b231e38c99c7d4a1e49fc6705928e34183c904c5c481c0",
  "skills/plotpickle-elara/SKILL.md": "020eb78d9cf289411866a73929c572240892a7a18c780d3696252be8d8cb5755",
  "skills/plotpickle-produce/SKILL.md": "1958b571facfc19b930095994c4aaa2379e0973c789d3b989356e0fc247193c8",
  "skills/plotpickle-writer/SKILL.md": "d2aaca309e8e90d704deadfbd95abf5063e453fb67069820db77104388fc936d"
}
ADDED=set([
  "skills/plotpickle-creative/data/evening-benchmark-learning.v1.json",
  "skills/plotpickle-creative/references/evening-benchmark-creative-practice.md",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/01-sound-of-metal.md",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/02-nope.md",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/03-aftersun.md",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening-studies/04-september-5.md",
  "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-evening.md"
])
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
    with ZipFile(published/'PlotPickle-Studio-3.1.9.zip') as old:
        old_names={n for n in old.namelist() if n.startswith('skills/')}
        names=tracked_skills()
        require(names==old_names|ADDED,'Unexpected skill ownership')
        require(sum(n.endswith('/SKILL.md') for n in names)==51,'Skill count drift')
        prior=strictly_json(old.read(LEDGER))['releases'];current=strictly_json((ROOT/LEDGER).read_bytes())['releases']
        if locked:
            require(current[:-1]==prior and current[-1]['version']==VERSION and current[-1]['state']=='LOCKED' and current[-1]['ownerReleaseApproval'],'Missing exact release lock')
            gate=runpy.run_path(str(ROOT/'skills/plotpickle-release-lock/scripts/release_lock.py'));gate['validate'](strictly_json((ROOT/LEDGER).read_bytes()))
        else:require(current==prior or (current[:-1]==prior and current[-1]['version']==VERSION),'Ledger drift')
        for n in names:
            raw=(ROOT/n).read_bytes()
            if n!=LEDGER:require(digest(raw)==AUTHORIZED[n] if n in AUTHORIZED else raw==old.read(n),'Unexpected skill bytes '+n)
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
