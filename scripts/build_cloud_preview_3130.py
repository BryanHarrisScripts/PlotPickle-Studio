"""Build private validation inputs only. Never publish or alter an App binding."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip

VERSION = '3.1.3'
BASE = '3.1.2'
NATIVE = ROOT / 'web-components/native-studio'
PREVIOUS = ROOT / 'releases/3.1.2-preview/preview-evidence.json'
OUT = ROOT / 'dist'


ADDED = {'skills/plotpickle-creative/references/openai-first-sound.md'}
AUTHORIZED = {
    "skills/plotpickle-assets/SKILL.md": "d29957664c15518b840853c199cf5a228788f7fc449ff5332ff629311b4f9409",
    "skills/plotpickle-creative/SKILL.md": "7eb993ae72182274b427f56f00038906bc1c65ff73289ab5571735595acca5bf",
    "skills/plotpickle-creative/data/curriculum-index.json": "4652c7397f0278f3572035754d04135e6c26ef8bb753a90fa8ff8fa2ad720c36",
    "skills/plotpickle-creative/data/curriculum-package-manifest.json": "ec7f95c3871383639605c797a44e466c272f91adac567c33213de528a53530b9",
    "skills/plotpickle-creative/data/learn/writing-craft-lab.json": "b5108770ebfd0e07819de727aac95c498b7c8ebe42a0462706d109fda44bd331",
    "skills/plotpickle-creative/references/connected-services.md": "e21ff48077b49700f8f0613bc862e3e90e5766713b5dab708d26c4c41552e8b3",
    "skills/plotpickle-creative/references/openai-first-sound.md": "cb2da51572fd7c43e487f7102e7f1f724bb0e2c8bd2f2c85a6922a9d419a3ff7",
    "skills/plotpickle-editor/SKILL.md": "9816d21fba86a2080adbeda441bec6020135a8c5d929e575c8af33e1af92e827",
    "skills/plotpickle-elara/SKILL.md": "c67eed272633f876019c668c379ab6e5521c4d44b7c7d8a10a33b115c86a987f",
    "skills/plotpickle-produce/SKILL.md": "25a14d3f4ee1f82f670321595ce42f36a3e4a5f2235280ef4b82a6a30b671d3a"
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
    require(digest(base.read_bytes()) == '6d08f134e50dc577de66f4d857ee22ee33bded26c91ff1893a3ccfbc5702a8d8', 'unexpected base')
    with ZipFile(base) as z:
        files = {n: z.read(n) for n in z.namelist() if n != 'FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json')) == {n:digest(b) for n,b in files.items()}, 'base inventory')
    portable = package(OUT, 'v'+VERSION)
    verify_zip(portable.read_bytes(), (OUT/'SHA256SUMS.txt').read_bytes(), portable.name, VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.2.zip') as prev:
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
    anchor = b"uri.replace('3.1.3','3.1.1')"
    require(files['learn.test.mjs'].count(anchor)==1, 'launcher alias check')
    files['learn.test.mjs'] = files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.3','3.1.2')")
    files['README.md'] = (ROOT/'releases/3.1.3-preview/cloud-setup.md').read_bytes()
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
    kit = OUT/'PlotPickle-Studio-3.1.3-cloud-install-kit-preview.zip'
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
    parser.add_argument('--published',type=Path,required=True,help='Verified 3.1.2 release files')
    build(parser.parse_args().published)
