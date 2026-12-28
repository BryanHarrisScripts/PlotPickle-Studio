"""Build private validation inputs only. Never publish or alter an App binding."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip

VERSION = '3.1.2'
BASE = '3.1.1'
NATIVE = ROOT / 'web-components/native-studio'
PREVIOUS = ROOT / 'releases/3.1.1-preview/preview-evidence.json'
OUT = ROOT / 'dist'


ADDED = {'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-05-Crazy-Rich-Asians.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-16-First-Cow.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-09-Women-Talking.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-14-LA-Confidential.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-11-All-Quiet-on-the-Western-Front.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-13-Spider-Man-Across-the-Spider-Verse.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-12-The-Big-Sick.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-02-Nightcrawler.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-08-Promising-Young-Woman.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-15-The-Northman.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-03-Soul.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-06-Misery.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-07-The-Fabelmans.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-01-Short-Term-12.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-04-The-Trial-of-the-Chicago-7.md', 'skills/plotpickle-character-psychology/references/personality-motivation.md', 'skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-10-Anora.md', 'skills/plotpickle-creative/references/human-underdog.md'}
AUTHORIZED = {
    "skills/plotpickle-character-psychology/SKILL.md": "09c8a09e38f9e398390ceb17939f5de24462233e5cbbb5902ac5231e39d05d48",
    "skills/plotpickle-character-psychology/references/personality-motivation.md": "a77c0d6a1b9ebd60cc22fa1c7f20c436f4b55a942d9eec0d85d73e49b856262c",
    "skills/plotpickle-creative-editor/SKILL.md": "f4b65b934d4a3ffe64f1a982c801a4402fea91c712749eb790a1484de4aac2fa",
    "skills/plotpickle-creative/SKILL.md": "2ae8a5d1e831b61411958f34c160f4964e9a8c5d009913880986024b51e437c7",
    "skills/plotpickle-creative/data/curriculum-index.json": "8674e536629369ca5a53ba61b71589acd8acd3e3768fa80941cd629184b1f53a",
    "skills/plotpickle-creative/data/curriculum-package-manifest.json": "f94bd0848ab4acd318f6ae957af88638c9ccda9ca9f01af48ec865e3b127bbe0",
    "skills/plotpickle-creative/data/learn/character.json": "65664f8684706ce1864dc49c304b111dfc91ced018e3d08370c53cf379ffb5b7",
    "skills/plotpickle-creative/data/learn/writing-craft-lab.json": "53f151b4e5c90c955e9ffcdbc826216ddf66ce504ca8803ab9ab8ab3e2a1de90",
    "skills/plotpickle-creative/references/human-underdog.md": "bc1814e2c9b69030836a0d9508d2df94ae4b37b96a5889ff2879ff4a9c25560b",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-01-Short-Term-12.md": "60a35d73e0d88071b17066bffd7d1b94737e18d1f2ab1e93b46aef618b88fb0f",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-02-Nightcrawler.md": "f6ff8e1c723fb383fb11f8f11cacaaa3f60be879ac09b78351267730c1045d55",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-03-Soul.md": "9766b2720d0875c96878373821c16426bfbc8ecb83f9957759c0d5476134fca1",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-04-The-Trial-of-the-Chicago-7.md": "34bf7a7473dcecee42220f5ec8e9c1f0e7705079838e451acb3979f4d019fb69",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-05-Crazy-Rich-Asians.md": "00b7213d97eef688d4cfbf37fc7b2860481c14fb84c9e59224642acb35ef8d52",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-06-Misery.md": "1b9b32c1ae2961bbae3f73d06a74927b00d0366581afa0571e0619e97fcbf911",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-07-The-Fabelmans.md": "8da3e4aaf972238c45a1ecaa53b7a22c49052508af9cabd5f4cb768e184addac",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-08-Promising-Young-Woman.md": "9167bd69f1251fd31883b0e674299e3643e6e5bc706027de00dd66fb65d77435",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-09-Women-Talking.md": "7b1c13761b145d2dc92653c733d2767f56eda36ca5e6f18199a116b92b0a73d1",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-10-Anora.md": "6e942d80929ecdf3d09acb41c13683dcbf63abbd7e25711cf268c2ba3bd49c1b",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-11-All-Quiet-on-the-Western-Front.md": "2224069890145e0477873bd12b505b7c04cd3772dc806478f34c1f0a8087e467",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-12-The-Big-Sick.md": "8138571866c022efebc573dfc035a323901a13c9a72a5a1464b9b87b8cf5978a",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-13-Spider-Man-Across-the-Spider-Verse.md": "af5b41bfe8777c6f689924623e8d2d4b873ecdc084f087347dc357ffb67f09f8",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-14-LA-Confidential.md": "e471458a5e175c765a8a7288971601a1546f86ba640fb3ced09d2900e2c6ffb2",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-15-The-Northman.md": "b04f5a58bc8ab4d47082d9c0c49a960d581d7dcc42b2b5f65fed07fe3034dda5",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28-studies/Overnight-Benchmark-3-16-First-Cow.md": "02339007f1fc4116f306baafce45d7999efcdfb70cf6b767baed65d29149a7be",
    "skills/plotpickle-creative/references/overnight-benchmark-2026-12-28.md": "1d5d6040df1e7edbbe3fd14425330c65292c7e263b1d4bb663cd85de2ece5699",
    "skills/plotpickle-creative/references/overnight-benchmark-index.md": "e5b1d38cfcc47a60828d7eb9a35ab8c67ace6e022d2b2a92938075b31d544ba4",
    "skills/plotpickle-creative/references/screenplay-craft-calibration.md": "f200a047535b8e2802f21269f3b684c6a73c230296da56ebb38b00f8108f4c2d",
    "skills/plotpickle-design/SKILL.md": "6fab5e93819e780f171a07ce5c3ba355e6ca2da65f8ec5f5fb2b951495364e58",
    "skills/plotpickle-dialogue-shape/SKILL.md": "8fcdd26e2b09c46d556875797c06447e8d3ec6330f7191b796df3637a3316bdd",
    "skills/plotpickle-director/SKILL.md": "a01fc214ecc9b2dd1438ed35186b772bf3410215b1fab8fc0a7bb2e7ec34fc44",
    "skills/plotpickle-elara/SKILL.md": "e6fec03d76e5b27940214e072ad3dbc6771dc5464bc1da25dd94df0ebe461a29",
    "skills/plotpickle-writer/SKILL.md": "5d0c73d3a810d83b3af2d4818bd27953d2b14b42dfeeb8e05078ecd9270ba3ce"
}

def digest(b):
    return hashlib.sha256(b).hexdigest()


def presentation(read):
    result = None
    for name in ('plugin.json', '.codex-plugin/plugin.json'):
        doc = strictly_json(read(name))
        ui = doc['interface'] if name.startswith('.') else doc['extensions']['com.openai']['interface']
        require(doc['version'] == VERSION and doc['name'] == 'plotpickle-studio', 'package identity')
        require(ui['displayName'] == 'PlotPickle Studio', 'external name must be permanent')
        for value in (doc['description'], ui['shortDescription'], ui['longDescription']):
            require(value.strip() and not re.search(r'\d+\.\d+', value), 'stale description')
        for field, file, sha in [
            ('logo', 'listing-icon-256.png', 'f10acdddc632bb2955c8d8e5234baa2494d686eeaf7a8b7dc16995a4ae530643'),
            ('composerIcon', 'composer-icon.png', 'bc9906956d1b9f64559b17a2b884f3df1122df5ce4e4965a447c98147196184c')
        ]:
            path = 'assets/branding-locked/' + file
            require(ui[field] == './' + path and digest(read(path)) == sha, 'approved branding changed')
        fields = {key: ui[key] for key in ('displayName', 'shortDescription', 'longDescription', 'logo', 'composerIcon')}
        require(result is None or fields == result, 'inconsistent presentation')
        result = fields
    return result


def build(published):
    baseline = strictly_json(PREVIOUS.read_bytes())['assets']
    for name, checksum in baseline.items():
        require(digest((published/name).read_bytes()) == checksum, 'prior release differs: ' + name)
    base = published / ('PlotPickle-Studio-' + BASE + '-cloud-install-kit-preview.zip')
    require(digest(base.read_bytes()) == 'a5e11aab165faaf10b9318de0d92290c0261ca2570372b093ef9ec0a71b91dce', 'unexpected base')
    with ZipFile(base) as z:
        files = {n: z.read(n) for n in z.namelist() if n != 'FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json')) == {n:digest(b) for n,b in files.items()}, 'base inventory')
    portable = package(OUT, 'v'+VERSION)
    verify_zip(portable.read_bytes(), (OUT/'SHA256SUMS.txt').read_bytes(), portable.name, VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.1.zip') as prev:
        require(set(z.namelist()) == set(prev.namelist()) | ADDED, 'portable member drift')
        require(sum(n.endswith('/SKILL.md') for n in z.namelist()) == 51, 'skill drift')
        require(strictly_json(z.read(LEDGER))['releases'][:-1] == strictly_json(prev.read(LEDGER))['releases'], 'history changed')
        details = presentation(z.read)
        for n in tracked_skills():
            require(n == LEDGER or (digest(z.read(n)) == AUTHORIZED[n] if n in AUTHORIZED else z.read(n) == prev.read(n)), 'unrelated skill drift: '+n)
            files['skills-overlay/'+n] = z.read(n)
        data = strictly_json(z.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json'))
        hosted = files['runtime/educational-screenplay-inventory.mjs'].split(b'export default ',1)[1].strip().rstrip(b';')
        require(data == strictly_json(hosted) == strictly_json((ROOT/'education/screenplay-inventory.v1.json').read_bytes()), 'finder drift')
        counts = strictly_json(z.read('skills/plotpickle-creative/data/curriculum-index.json'))
        require((counts['lessonCount'],counts['topicCount']) == (116,17), 'curriculum drift')
    for n in ('intake.test.mjs','learn.test.mjs','private-export-host.test.mjs',
              'runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs','README.md'):
        require(BASE.encode() in files[n], 'missing baseline '+n)
        files[n] = files[n].replace(BASE.encode(),VERSION.encode())
    anchor = b"uri.replace('3.1.2','3.1.0')"
    require(files['learn.test.mjs'].count(anchor)==1, 'launcher alias check')
    files['learn.test.mjs'] = files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.2','3.1.1')")
    files['README.md'] = (ROOT/'releases/3.1.2-preview/cloud-setup.md').read_bytes()
    from patch_character_motivation_3120 import apply
    files['runtime/studio.mjs'] = apply(files['runtime/studio.mjs'])
    files['runtime/release.mjs'] = (NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs'] = (NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','study-menu.mjs','integrated-learn-overlay.mjs'):
        b = (NATIVE/n).read_bytes()
        if n == 'native-panel.mjs':
            anchor = b"'../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'}"
            require(b.count(anchor)==1, 'inventory import')
            b = b.replace(anchor,b"'../educational-screenplay-inventory.mjs'")
        if n == 'integrated-learn-overlay.mjs':
            b = b.replace(b"from './integrated-learn-lessons.mjs'",b"from '../integrated-learn-lessons.mjs'")
        files['runtime/native/'+n] = b
    for n,b in files.items():
        require(not n.lower().endswith(('.pdf','.ppf','.fdx','.env','.mp4','mcp.json','site-config.json','.app.json')), 'private member '+n)
        require(not re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b),'bound identity '+n)
    hashes = {n:digest(b) for n,b in files.items()}
    files['FILE-SHA256.json'] = (json.dumps(hashes,sort_keys=True,indent=2)+'\n').encode()
    kit = OUT/'PlotPickle-Studio-3.1.2-cloud-install-kit-preview.zip'
    with ZipFile(kit,'w') as z:
        for n in sorted(files):
            entry = ZipInfo(n)
            entry.create_system = 3
            z.writestr(entry, files[n], compress_type=ZIP_DEFLATED)
    with ZipFile(kit) as z:
        require(z.testzip() is None and all(z.read(n)==b for n,b in files.items()),'cloud verification')
    (OUT/'SHA256SUMS-cloud-install-kit-preview.txt').write_bytes((digest(kit.read_bytes())+'  '+kit.name+'\n').encode())
    (OUT/'app-details-review.json').write_bytes((json.dumps(details,indent=2)+'\n').encode())
    print('DEVELOPER PREVIEW', VERSION, '51 skills, 116 lessons, 17 topics', len(files), 'kit members')
    for path in (portable,kit):
        print(digest(path.read_bytes()), path.name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--published',type=Path,required=True,help='Verified 3.1.1 release files')
    build(parser.parse_args().published)
