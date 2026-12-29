"""Build the scoped 3.1.9 packages from immutable verified 3.1.8 inputs.

Stage mode produces only a private synthetic-test tree. Normal package mode
requires the explicit 3.1.9 LOCKED record. No publishing or account changes.
"""
import argparse, hashlib, json, re, runpy
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip
from sync_cinematic_look_recipes import process
from sync_design_refinement_262 import patch_host, sync

VERSION='3.1.9'
BASE='3.1.8'
PREVIOUS=ROOT/'releases/3.1.8-preview/preview-evidence.json'
NATIVE=ROOT/'web-components/native-studio'
OUT=ROOT/'dist'
ADDED={'skills/plotpickle-creative/data/design-refinement-labs.v1.json', 'skills/plotpickle-creative/references/design-refinement-labs.md', 'skills/plotpickle-creative/references/audience-discovery-lab.md', 'skills/plotpickle-studio-design/references/design-refinement-qa.md'}
AUTHORIZED={
  "skills/plotpickle-animation-motion-v1/SKILL.md": "b55e4314699a611bee6b14cf64ff56a220b502f78f1b06c60e42b6ab94d7294f",
  "skills/plotpickle-character-psychology/SKILL.md": "1ed0e23df95b7397c73b27b841ebb51ea5d4171d183b9465777944800fd69382",
  "skills/plotpickle-cinematographer/SKILL.md": "cacb761277777b4740a9052f41648fc5894c0ee3337d1b1a69b8462478daf27d",
  "skills/plotpickle-continuity/SKILL.md": "541e22752633780d60b4b207bf8d68bad4cd27afb98003ce07dd17344c30650a",
  "skills/plotpickle-creative-editor/SKILL.md": "5d778ced84bf2695e4738cd5cefbf81c27820afd0d2f874d444eef68bff6688c",
  "skills/plotpickle-creative/SKILL.md": "a1b322dbd3eaaea1f47eae7d6c1666a302dc490ba82281a50e451c22dabdc096",
  "skills/plotpickle-creative/data/curriculum-index.json": "eeca84f8d9b3d7326fdac31ddc2ab2aeb6db599285cebd647b53e99ff8d981f9",
  "skills/plotpickle-creative/data/curriculum-package-manifest.json": "e0fd23722f611d95369dd188b4fc0917c674fc87f74a379c49fe41f1edbf29bb",
  "skills/plotpickle-creative/data/design-refinement-labs.v1.json": "698476a24febadd25ae37b21460c9aa41606e527a9f6338ca2c29416add56427",
  "skills/plotpickle-creative/data/learn/collaboration.json": "2483903d26d5aea7d71a7192ba48e1c4e5d895f48198778298804768bac397ff",
  "skills/plotpickle-creative/data/learn/visual-storytelling.json": "e9b9d698b4d5c7190e8deb5d334151386b767f3c55e9155c32440300825ffdbc",
  "skills/plotpickle-creative/data/learn/world.json": "4e49d8bc6c9ffd5c47d01e7ed11fc8d31d86a80414c44e008a14c11031712ca3",
  "skills/plotpickle-creative/data/learn/writing-craft-lab.json": "98a908b923f914c5dd2e6c5f502140868868a8b23cc7acb551f60c31255106c2",
  "skills/plotpickle-creative/references/audience-discovery-lab.md": "deec5ddc026ae62bd31d48118b7e09775dfa7ab36ef4de090ad758b25a0e92e5",
  "skills/plotpickle-creative/references/design-refinement-labs.md": "c97e2e97796d345bfd1c8e00cc2e313f4eede121e4aca7ec75e6efe0cafc4a0b",
  "skills/plotpickle-design/SKILL.md": "d0ddf0f3495848228bcf77f1b7bd2a6d6455d2d5abd75fb79b9b51175f50c556",
  "skills/plotpickle-director/SKILL.md": "e57e3df7974404c7f90da80ca3607b9f8d8bdc98c50d116364469ab2dc566bc4",
  "skills/plotpickle-elara/SKILL.md": "b5c02a7a1107840a4ab4f5ea17ff13ae4fed60190aeb95fffc9460eaea84a419",
  "skills/plotpickle-pitch-deck/SKILL.md": "c141b46821b53715f1e2837a41a6f67373319a017e26a2695c97b182abf03a46",
  "skills/plotpickle-posters/SKILL.md": "104077d82ec025cd9476ee8c4b0faee4c862aab8bd2e85ff7a90db8c711b552b",
  "skills/plotpickle-studio-design/SKILL.md": "14d087dc5fc9438e35c3804dfc981b3d802a656e68af4bc0f3c01e6405c51884",
  "skills/plotpickle-studio-design/references/design-refinement-qa.md": "6a3666edc02ae4010db21e169c0c4b26529980d500913b4bd384c4710a184779"
}

def digest(b): return hashlib.sha256(b).hexdigest()

def verify_base(published):
    record=strictly_json(PREVIOUS.read_bytes())
    require(record['version']==BASE and record['assets']['PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip']=='ba77c7ad82ae480fba5c3530ff4e7b8ff3f2c9982f3d10b26733c1243130993a','Unexpected baseline')
    for name,d in record['assets'].items():
        require(digest((published/name).read_bytes())==d,'Prior release differs: '+name)
    for name in ('PlotPickle-Studio-3.1.8.zip','PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip'):
        checksum='SHA256SUMS-cloud-install-kit-preview.txt' if 'cloud-install' in name else 'SHA256SUMS.txt'
        require((published/checksum).read_bytes()==(record['assets'][name]+'  '+name+'\n').encode(),'Old checksum mismatch')
    return record

def source_presentation():
    ans=None
    prior=json.loads((ROOT/'plugin.json').read_bytes())
    no_version=('displayName','shortDescription','longDescription')
    for n in ('plugin.json','.codex-plugin/plugin.json'):
        d=strictly_json((ROOT/n).read_bytes())
        ui=d['interface'] if n.startswith('.') else d['extensions']['com.openai']['interface']
        require(d['name']=='plotpickle-studio' and d['version']==VERSION and not d.get('apps'),'Manifest wrong')
        require(ui['displayName']=='PlotPickle Studio' and all(not re.search(r'\d+\.\d+',ui[k]) for k in no_version) and not re.search(r'\d+\.\d+',d['description']),'Versioned description')
        selected={k:ui[k] for k in ('displayName','shortDescription','longDescription','logo','composerIcon')}
        require(ans is None or ans==selected,'Manifest presentation drift')
        ans=selected
    return ans

def assemble(published,require_lock):
    verify_base(published)
    process(True)
    sync(True)
    base=published/('PlotPickle-Studio-'+BASE+'-cloud-install-kit-preview.zip')
    with ZipFile(base) as z:
        require(len(z.namelist())==len(set(z.namelist())) and z.testzip() is None,'Baseline archive corrupt')
        files={n:z.read(n) for n in z.namelist() if n!='FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json'))=={n:digest(b) for n,b in files.items()},'Baseline archive inventory')
    with ZipFile(published/('PlotPickle-Studio-'+BASE+'.zip')) as prev:
        prior_names={n for n in prev.namelist() if n.startswith('skills/')}
        names=tracked_skills()
        require(names==prior_names|ADDED,'Unexpected skill scope')
        require(sum(n.endswith('/SKILL.md') for n in names)==51,'Skill count')
        old_ledger=strictly_json(prev.read(LEDGER))['releases']
        new_ledger=strictly_json((ROOT/LEDGER).read_bytes())['releases']
        if require_lock:
            require(new_ledger[:-1]==old_ledger and new_ledger[-1]['version']==VERSION and new_ledger[-1]['state']=='LOCKED' and new_ledger[-1]['ownerReleaseApproval'],'Prior ledger changed or current record not LOCKED')
            gate=runpy.run_path(str(ROOT/'skills/plotpickle-release-lock/scripts/release_lock.py'))
            gate['validate'](strictly_json((ROOT/LEDGER).read_bytes()))
        else:
            require(new_ledger==old_ledger or (new_ledger[:-1]==old_ledger and new_ledger[-1]['version']==VERSION),'Prior ledger changed')
        for n in names:
            raw=(ROOT/n).read_bytes()
            require(n==LEDGER or (digest(raw)==AUTHORIZED[n] if n in AUTHORIZED else raw==prev.read(n)),'Unreviewed skill bytes '+n)
            files['skills-overlay/'+n]=raw
        catalogue=prev.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json')
        require(catalogue==(ROOT/'skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json').read_bytes(),'Catalogue drift')
        cat=strictly_json(catalogue)
        require(cat['count']==len(cat['files'])==340 and len({x['blob'] for x in cat['files']})==339 and cat['revision']=='1a21a338a9dd1c63c613cedc371da614a2ae8ecd','Catalogue pinned evidence')
        require(cat==strictly_json((ROOT/'education/screenplay-inventory.v1.json').read_bytes()),'Catalogue data mismatch')
        idx=strictly_json((ROOT/'skills/plotpickle-creative/data/curriculum-index.json').read_bytes())
        require((idx['lessonCount'],idx['topicCount'],idx['sourceCount'])==(116,17,162),'Curriculum drift')
    for n in ('intake.test.mjs','learn.test.mjs','private-export-host.test.mjs','runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs'):
        require(BASE.encode() in files[n],'Missing baseline '+n)
        files[n]=files[n].replace(BASE.encode(),VERSION.encode())
    anchor=b"uri.replace('3.1.9','3.1.7')"
    require(files['learn.test.mjs'].count(anchor)==1,'Launcher alias check')
    files['learn.test.mjs']=files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.9','3.1.8')",1)
    files['README.md']=(ROOT/'releases/3.1.9-preview/cloud-setup.md').read_bytes()
    files['runtime/release.mjs']=(NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs']=(NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','integrated-learn-overlay.mjs','studio-design-overlay.mjs','story-intake.mjs'):
        b=(NATIVE/n).read_bytes()
        if n=='native-panel.mjs':
            anchor=b"'../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'}"
            require(b.count(anchor)==1,'Inventory source boundary')
            b=b.replace(anchor,b"'../educational-screenplay-inventory.mjs'",1)
        if n in ('integrated-learn-overlay.mjs','studio-design-overlay.mjs'):
            anchor=b"from './integrated-learn-lessons.mjs'"
            require(b.count(anchor)==1,'Learn module boundary')
            b=b.replace(anchor,b"from '../integrated-learn-lessons.mjs'",1)
        files['runtime/native/'+n]=b
    files['runtime/studio.mjs']=patch_host(files['runtime/studio.mjs'])
    for n,b in files.items():
        require(not n.lower().endswith(('.pdf','.ppf','.fdx','.env','.mp4','mcp.json','site-config.json','.app.json')),'Private member '+n)
        require(not re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b),'Bound identity '+n)
    return files

def stage(published,dest):
    files=assemble(published,False)
    require(not dest.exists(),'Choose new private test directory')
    for n,b in files.items():
        p=(dest/n).resolve()
        require(dest.resolve() in p.parents,'Unsafe path')
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_bytes(b)
    print('Verified 3.1.9 runtime ready for isolated signed-in synthetic QA; no deploy.')

def build(published):
    files=assemble(published,True)
    portable=package(OUT,'v'+VERSION)
    verify_zip(portable.read_bytes(),(OUT/'SHA256SUMS.txt').read_bytes(),portable.name,VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.8.zip') as prev:
        require(set(z.namelist())==set(prev.namelist())|ADDED,'Portable members')
        for n in z.namelist():
            if n.startswith('skills/'):require(files['skills-overlay/'+n]==z.read(n),'Skill overlay drift '+n)
            elif n not in ('plugin.json','.codex-plugin/plugin.json'):require(z.read(n)==prev.read(n),'Unrelated package delta '+n)
    details=source_presentation()
    # Keep published hash inventory distinct from transient QA stage.
    hashes={n:digest(b) for n,b in files.items()}
    files['FILE-SHA256.json']=(json.dumps(hashes,sort_keys=True,indent=2)+'\n').encode()
    kit=OUT/'PlotPickle-Studio-3.1.9-cloud-install-kit-preview.zip'
    with ZipFile(kit,'w') as z:
        for n in sorted(files):
            info=ZipInfo(n);info.create_system=3
            z.writestr(info,files[n],compress_type=ZIP_DEFLATED)
    with ZipFile(kit) as z:require(z.testzip() is None and all(z.read(n)==b for n,b in files.items()),'Cloud verification')
    (OUT/'SHA256SUMS-cloud-install-kit-preview.txt').write_bytes((digest(kit.read_bytes())+'  '+kit.name+'\n').encode())
    (OUT/'app-details-review.json').write_bytes((json.dumps(details,indent=2)+'\n').encode())
    for path in (portable,kit):print(digest(path.read_bytes()),path.name)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--published',type=Path,required=True)
    p.add_argument('--stage',type=Path)
    a=p.parse_args()
    if a.stage:stage(a.published,a.stage)
    else:build(a.published)
