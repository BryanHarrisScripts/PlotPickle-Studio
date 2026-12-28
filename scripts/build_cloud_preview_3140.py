"""Build private validation inputs only. Never publish or alter an App binding."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip

VERSION = '3.1.4'
BASE = '3.1.3'
NATIVE = ROOT / 'web-components/native-studio'
PREVIOUS = ROOT / 'releases/3.1.3-preview/preview-evidence.json'
OUT = ROOT / 'dist'


ADDED = set()
AUTHORIZED = {
    "skills/plotpickle-creative/data/curriculum-index.json": "1ffe16ed6af93ba6907925509ec27c2c6ba820a660fa7ad27d6558efbe98c044",
    "skills/plotpickle-creative/data/curriculum-package-manifest.json": "697df1bddc1930eb9391b974468a84a9ad5ec4597d61c56924264afef4da5fc0",
    "skills/plotpickle-creative/data/learn/writing-craft-lab.json": "c69d60f9cc4be9fd7119925dfbe385a42b03b72a628493f8505842df192b06f4",
    "skills/plotpickle-creative/references/pitch-readiness-greenlight.md": "6b6a19825d358f60ba380472a23135e80d4e123d58332ddf5f2e85513c53df2f"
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
    require(digest(base.read_bytes()) == '49fd521e16dad5f020bbee6dfff831fdb3e08a0c1cbd8fc08d2a4c9e20a9b13f', 'unexpected base')
    with ZipFile(base) as z:
        files = {n: z.read(n) for n in z.namelist() if n != 'FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json')) == {n:digest(b) for n,b in files.items()}, 'base inventory')
    portable = package(OUT, 'v'+VERSION)
    verify_zip(portable.read_bytes(), (OUT/'SHA256SUMS.txt').read_bytes(), portable.name, VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.3.zip') as prev:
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
    anchor = b"uri.replace('3.1.4','3.1.2')"
    require(files['learn.test.mjs'].count(anchor)==1, 'launcher alias check')
    files['learn.test.mjs'] = files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.4','3.1.3')")
    files['README.md'] = (ROOT/'releases/3.1.4-preview/cloud-setup.md').read_bytes()
    files['runtime/release.mjs'] = (NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs'] = (NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','study-menu.mjs','integrated-learn-overlay.mjs',
              'studio-design-overlay.mjs','storymap.mjs','native-engine-projection.mjs'):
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
    kit = OUT/'PlotPickle-Studio-3.1.4-cloud-install-kit-preview.zip'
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
    parser.add_argument('--published',type=Path,required=True,help='Verified 3.1.3 release files')
    build(parser.parse_args().published)
