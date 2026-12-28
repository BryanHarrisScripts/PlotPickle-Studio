"""Build private validation inputs only. Never publish or alter an App binding."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from package_studio_download import ROOT, package, tracked_skills
from verify_release_sync import LEDGER, require, strictly_json, verify_zip

VERSION = '3.1.1'
BASE = '3.1.0'
NATIVE = ROOT / 'web-components/native-studio'
PREVIOUS = ROOT / 'releases/3.1.0-preview/preview-evidence.json'
OUT = ROOT / 'dist'


ADDED = {'skills/plotpickle-creative/references/first-ten-pages-qa.md', 'skills/plotpickle-creative/references/first-ten-pages.md', 'skills/plotpickle-creative/references/pitch-readiness-qa.md', 'skills/plotpickle-creative/references/pitch-readiness-greenlight.md'}
# Exact bytes for #243 and #244 from ab4134c.
AUTHORIZED = {
    "skills/plotpickle-creative/SKILL.md": "49038eb1802e5a7b28cb9d43cbbbe83bf7d5d0e45ba63c0fcb63c1adb3701fc1",
    "skills/plotpickle-creative/data/curriculum-index.json": "d7543a406e6bfa955542a55561ce28eaee29ffbafbfe5073dbb7aff31b34296f",
    "skills/plotpickle-creative/data/curriculum-package-manifest.json": "c16949de827d9f9f2270365277aad6a9cf887d1b6b615b699d638454c5591065",
    "skills/plotpickle-creative/data/learn/writing-craft-lab.json": "3e321a43cb579367bde5adef6a9d8264bb0a7772a7b6c113899eff8c7e87238a",
    "skills/plotpickle-creative/references/cold-read.md": "cad2c4de1df64f72fd81cc957861b96db13cc9110020c0d25ba4351683e65df6",
    "skills/plotpickle-creative/references/first-ten-pages-qa.md": "b354d5ed20491a6fccaf29f3b3b8f4ab0bcfa381a1eaa0b05da106c7aff0497f",
    "skills/plotpickle-creative/references/first-ten-pages.md": "6f6e886cb89c3368e18b9fe36c4681e4ae53c831038f60a0dbcb0fb13fc5ce8f",
    "skills/plotpickle-creative/references/pitch-readiness-greenlight.md": "144028268833e6e85518c1d342877c9532474830bdc91da7eb4c6a6083c4bdae",
    "skills/plotpickle-creative/references/pitch-readiness-qa.md": "e280144bb3c2f66628de03910afbb6aed4430de692a37010d9562c62d08bd4fd",
    "skills/plotpickle-elara/SKILL.md": "cc09102e7ea5efa1702f6c0b7bbe0f9f00188ee8078434753189fb6630be7f67",
    "skills/plotpickle-pitch-deck/SKILL.md": "4df4946308a70460f3a2445981378ceee12d807a3aee93fb0566d2e39349ae4f",
    "skills/plotpickle-reports/SKILL.md": "5a318d0aac6df0860339dc1f031079b724bee7b222d10e2681f1e08e498ebe60",
    "skills/plotpickle-writer/SKILL.md": "d6c7ed672a4e1e2b753853d916af312662ac34b5f82c7a8084dfe204e6e4cc67"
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
    require(digest(base.read_bytes()) == '48f888debe0f06e786d7af4ef2ac7779001b0c89b86d25f92ffe08523f6dd3ff', 'unexpected base')
    with ZipFile(base) as z:
        files = {n: z.read(n) for n in z.namelist() if n != 'FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json')) == {n:digest(b) for n,b in files.items()}, 'base inventory')
    portable = package(OUT, 'v'+VERSION)
    verify_zip(portable.read_bytes(), (OUT/'SHA256SUMS.txt').read_bytes(), portable.name, VERSION)
    with ZipFile(portable) as z, ZipFile(published/'PlotPickle-Studio-3.1.0.zip') as prev:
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
    anchor = b"uri.replace('3.1.1','3.0.18')"
    require(files['learn.test.mjs'].count(anchor)==1, 'launcher alias check')
    files['learn.test.mjs'] = files['learn.test.mjs'].replace(anchor,anchor+b",uri.replace('3.1.1','3.1.0')")
    files['README.md'] = (ROOT/'releases/3.1.1-preview/cloud-setup.md').read_bytes()
    files['runtime/release.mjs'] = (NATIVE/'release.mjs').read_bytes()
    files['runtime/integrated-learn-lessons.mjs'] = (NATIVE/'integrated-learn-lessons.mjs').read_bytes()
    for n in ('native-launch.mjs','native-registration.mjs','native-panel.mjs','study-menu.mjs'):
        b = (NATIVE/n).read_bytes()
        if n == 'native-panel.mjs':
            anchor = b"'../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'}"
            require(b.count(anchor)==1, 'inventory import')
            b = b.replace(anchor,b"'../educational-screenplay-inventory.mjs'")
        files['runtime/native/'+n] = b
    for n,b in files.items():
        require(not n.lower().endswith(('.pdf','.ppf','.fdx','.env','.mp4','mcp.json','site-config.json','.app.json')), 'private member '+n)
        require(not re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b),'bound identity '+n)
    hashes = {n:digest(b) for n,b in files.items()}
    files['FILE-SHA256.json'] = (json.dumps(hashes,sort_keys=True,indent=2)+'\n').encode()
    kit = OUT/'PlotPickle-Studio-3.1.1-cloud-install-kit-preview.zip'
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
    parser.add_argument('--published',type=Path,required=True,help='Verified 3.1.0 release files')
    build(parser.parse_args().published)
