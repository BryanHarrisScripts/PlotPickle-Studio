"""Build the scoped 3.1.8 packages from immutable verified 3.1.7 inputs.

Stage mode produces only a private synthetic-test tree. Normal package mode
requires the explicit 3.1.8 LOCKED record. No publishing or account changes.
"""
import argparse, hashlib, json, re, runpy
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip
from sync_cinematic_look_recipes import process
from sync_hosted_cinematic_look_recipes import verified_bytes

VERSION='3.1.8'
BASE='3.1.7'
PREVIOUS=ROOT/'releases/3.1.7-preview/preview-evidence.json'
NATIVE=ROOT/'web-components/native-studio'
OUT=ROOT/'dist'
ADDED={'skills/plotpickle-creative/data/cinematic-look-recipes.v1.json','skills/plotpickle-creative/references/cinematic-look-lab.md'}
AUTHORIZED={
  "skills/plotpickle-animation-motion-v1/SKILL.md": "281310a9f7347eed710dd4e105a1d396ff2b12642edd32a7ef3a663c7180ca9d",
  "skills/plotpickle-cinematographer/SKILL.md": "d38873452404556a51d6d2c31a7e601c13d3d3fff0ca8b62912d4cd7ceb9b52f",
  "skills/plotpickle-continuity/SKILL.md": "ed2f8d0b2581347211212e78dcc59bd217dfb5633172d6e5cdf1c855515bbd6f",
  "skills/plotpickle-creative/SKILL.md": "928187356cee1bb424647dc2c0e59193d77698da10add763fdf2097517518e8e",
  "skills/plotpickle-creative/data/cinematic-look-recipes.v1.json": "b01e8a126f7838b746d437807e59953202e8178384bdb8418755e0f1fbcef136",
  "skills/plotpickle-creative/data/curriculum-index.json": "62fb116cc89807bc72c45a2751339c7527acf431ff1bebfe97d3083a53b41dd3",
  "skills/plotpickle-creative/data/curriculum-package-manifest.json": "c2ebb4e1513ca4f801a7cce423e6d07ea3f73928c561dade966707c54cc5d202",
  "skills/plotpickle-creative/data/learn/visual-storytelling.json": "0646e1308c64b0a91ae55a6e0a6275b795325953c1b853f5bddf13fa4890760f",
  "skills/plotpickle-creative/references/cinematic-look-lab.md": "2bded51f894eb91d2436c69980cefdb7a4899c6e503f943f20b1c30a7730030d",
  "skills/plotpickle-design/SKILL.md": "2d3e08d75cced2d3b32e93730ecb2bb618ac956649a0836d692c01f9d98c6a89",
  "skills/plotpickle-director/SKILL.md": "abc8a329792a201ea527105bee119d7fc5d36254ae0037f5552e9a6a82de0f4f",
  "skills/plotpickle-elara/SKILL.md": "5d443b107ddcabd38194ddbf247bd94ab7d0e0e9a7cd97486f5653420aee363b",
  "skills/plotpickle-image-production/SKILL.md": "6bc2372f20fb1b9cc215fe6a73ad5b5bd94651f848c9fc64c00d4e200e2db4bc"
}

def digest(b): return hashlib.sha256(b).hexdigest()

def verify_base(published):
    record=strictly_json(PREVIOUS.read_bytes())
    require(record['version']==BASE and record['assets']['PlotPickle-Studio-3.1.7-cloud-install-kit-preview.zip']=='7e81ea882201fd67f7296e1ceac3b6ef4ae3f8951dd4f28d907357442eda1e1d','Unexpected baseline')
    for name,d in record['assets'].items():
        require(digest((published/name).read_bytes())==d,'Prior release differs: '+name)
    for name in ('PlotPickle-Studio-3.1.7.zip','PlotPickle-Studio-3.1.7-cloud-install-kit-preview.zip'):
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
    anchor=b"uri.replace('3.1.8','3.1.6')"
    require(files['learn.test.mjs'].count(anchor)==1,'Launcher alias check')
    files['learn.test.mjs']=files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.8','3.1.7')",1)
    files['README.md']=(ROOT/'releases/3.1.8-preview/cloud-setup.md').read_bytes()
    files['runtime/release.mjs']=(NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs']=(NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','integrated-learn-overlay.mjs','studio-design-overlay.mjs'):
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
    files['runtime/studio.mjs']=verified_bytes(files['runtime/studio.mjs'])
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
    print('Verified 3.1.8 runtime ready for isolated signed-in synthetic QA; no deploy.')

def build(published):
    files=assemble(published,True)
    portable=package(OUT,'v'+VERSION)
    verify_zip(portable.read_bytes(),(OUT/'SHA256SUMS.txt').read_bytes(),portable.name,VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.7.zip') as prev:
        require(set(z.namelist())==set(prev.namelist())|ADDED,'Portable members')
        for n in z.namelist():
            if n.startswith('skills/'):require(files['skills-overlay/'+n]==z.read(n),'Skill overlay drift '+n)
            elif n not in ('plugin.json','.codex-plugin/plugin.json'):require(z.read(n)==prev.read(n),'Unrelated package delta '+n)
    details=source_presentation()
    # Keep published hash inventory distinct from transient QA stage.
    hashes={n:digest(b) for n,b in files.items()}
    files['FILE-SHA256.json']=(json.dumps(hashes,sort_keys=True,indent=2)+'\n').encode()
    kit=OUT/'PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip'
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
