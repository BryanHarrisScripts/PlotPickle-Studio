"""Build private validation inputs only. Never publish or alter an App binding."""
import argparse
import hashlib
import json
import re
from tempfile import TemporaryDirectory
from sync_production_craft_labs import sync
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip

VERSION = '3.1.7'
BASE = '3.1.6'
NATIVE = ROOT / 'web-components/native-studio'
PREVIOUS = ROOT / 'releases/3.1.6-preview/preview-evidence.json'
OUT = ROOT / 'dist'


ADDED = {'skills/plotpickle-creative/references/production-craft-labs.md'}
AUTHORIZED = {'skills/plotpickle-animation-motion-v1/SKILL.md': '85b06f28c84d4a91f18abbbb81677c46aecdea46e4aaab7339ab6c64c5bb02de', 'skills/plotpickle-assets/SKILL.md': '93259c6b708d917c6ea035f3d0a794292c196689cb1f65659acb5bae44b01cb9', 'skills/plotpickle-creative-editor/SKILL.md': 'dfc86da1581e98a63fee0fff47c2f7c7209fabef285f6131fa21de063f08df3f', 'skills/plotpickle-creative/SKILL.md': 'd37b3be50d561a14f4d7da2bcd37456eeb407fd109f732865672ff63a4fe3d6f', 'skills/plotpickle-creative/data/curriculum-index.json': '572638dd4212f9a3bb50b20bedc37c1dd4444aa4a77fd2a252895c37c5e0056e', 'skills/plotpickle-creative/data/curriculum-package-manifest.json': '90e4aecb70e6df6c57c336200a6a051e2e426d480906507031e736f527cdd2f1', 'skills/plotpickle-creative/data/learn/visual-storytelling.json': '9a4facedc43c23ad8cb420372b7cef6548f2e10c90ec41233972efa90bb439e5', 'skills/plotpickle-creative/data/learn/writing-craft-lab.json': '9505bbc82a22a95121b864f8720ed17aa7812ba429c6ff18a615b76b44219033', 'skills/plotpickle-creative/references/production-craft-labs.md': 'd77b0d39daad2bf3e68f541ba55d21ffdf7fcc447a48708ab32295de56a97070', 'skills/plotpickle-editor/SKILL.md': '7a4f387b88c3623bb68ec3f3b30ad42c2d9ab842e98854efc13957cfac5858ec', 'skills/plotpickle-elara/SKILL.md': 'd81b2e2073f2921c1e48dce5f184824040b62aa17b189b80c7f3a5d4d5faf6fb'}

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
    require(digest(base.read_bytes()) == '640ff3bb54890bf9b0b10f0df8cee6083f93e74fdf13a64f53e853ba3712f613', 'unexpected base')
    with ZipFile(base) as z:
        files = {n: z.read(n) for n in z.namelist() if n != 'FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json')) == {n:digest(b) for n,b in files.items()}, 'base inventory')
    portable = package(OUT, 'v'+VERSION)
    verify_zip(portable.read_bytes(), (OUT/'SHA256SUMS.txt').read_bytes(), portable.name, VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.6.zip') as prev:
        require(set(z.namelist()) == set(prev.namelist()) | ADDED, 'portable member drift')
        require(sum(n.endswith('/SKILL.md') for n in z.namelist()) == 51, 'skill drift')
        require(strictly_json(z.read(LEDGER))['releases'][:-1] == strictly_json(prev.read(LEDGER))['releases'], 'history changed')
        details = presentation(z.read)
        for n in tracked_skills():
            require(n == LEDGER or (digest(z.read(n)) == AUTHORIZED[n] if n in AUTHORIZED else z.read(n) == prev.read(n)), 'unrelated skill drift: '+n)
            files['skills-overlay/'+n] = z.read(n)
        data = strictly_json(z.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json'))
        require(z.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json') == prev.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json'), 'catalogue changed')
        require(data['count']==len(data['files'])==340 and len({x['blob'] for x in data['files']})==339 and data['revision']=='1a21a338a9dd1c63c613cedc371da614a2ae8ecd','inventory pin')
        files['runtime/educational-screenplay-inventory.mjs'] = b'export default '+json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()+b';\n'
        hosted = files['runtime/educational-screenplay-inventory.mjs'].split(b'export default ',1)[1].strip().rstrip(b';')
        require(data == strictly_json(hosted) == strictly_json((ROOT/'education/screenplay-inventory.v1.json').read_bytes()), 'finder drift')
        counts = strictly_json(z.read('skills/plotpickle-creative/data/curriculum-index.json'))
        require((counts['lessonCount'],counts['topicCount']) == (116,17), 'curriculum drift')
    for n in ('intake.test.mjs','learn.test.mjs','private-export-host.test.mjs',
              'runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs','README.md'):
        require(BASE.encode() in files[n], 'missing baseline '+n)
        files[n] = files[n].replace(BASE.encode(),VERSION.encode())
    anchor = b"uri.replace('3.1.7','3.1.5')"
    require(files['learn.test.mjs'].count(anchor)==1, 'launcher alias check')
    files['learn.test.mjs'] = files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.7','3.1.6')")
    files['README.md'] = (ROOT/'releases/3.1.7-preview/cloud-setup.md').read_bytes()
    files['runtime/release.mjs'] = (NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs'] = (NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','study-menu.mjs','integrated-learn-overlay.mjs',
              'workspace-resume.mjs','studio-design-overlay.mjs','storymap.mjs','native-engine-projection.mjs'):
        b = (NATIVE/n).read_bytes()
        if n == 'native-panel.mjs':
            anchor = b"'../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'}"
            require(b.count(anchor)==1, 'inventory import')
            b = b.replace(anchor,b"'../educational-screenplay-inventory.mjs'")
        if n == 'integrated-learn-overlay.mjs':
            b = b.replace(b"from './integrated-learn-lessons.mjs'",b"from '../integrated-learn-lessons.mjs'")
        files['runtime/native/'+n] = b
    # Exact source-pinned transformation: connect the canonical Motion/Editing sections.
    with TemporaryDirectory() as d:
        worker = Path(d)/'studio.mjs'
        worker.write_bytes(files['runtime/studio.mjs'])
        sync(worker)
        files['runtime/studio.mjs'] = worker.read_bytes()
    for n,b in files.items():
        require(not n.lower().endswith(('.pdf','.ppf','.fdx','.env','.mp4','mcp.json','site-config.json','.app.json')), 'private member '+n)
        require(not re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b),'bound identity '+n)
    hashes = {n:digest(b) for n,b in files.items()}
    files['FILE-SHA256.json'] = (json.dumps(hashes,sort_keys=True,indent=2)+'\n').encode()
    kit = OUT/'PlotPickle-Studio-3.1.7-cloud-install-kit-preview.zip'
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
    parser.add_argument('--published',type=Path,required=True,help='Verified 3.1.6 release files')
    build(parser.parse_args().published)
