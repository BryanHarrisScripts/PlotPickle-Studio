"""Validate the locked Studio 3.1.5 developer preview against its tested code.

This verifies package inputs. Deployment, public readback and installation on a
second account each require their own evidence. Stable release checks still apply.
"""
import argparse
import json
from pathlib import Path
import re
import runpy
import subprocess
from zipfile import ZipFile

from build_cloud_preview_318 import sha
VERSION='3.1.5'
TAG='v3.1.5-preview.1'
PREVIEW=Path(__file__).resolve().parents[1]/'releases/3.1.5-preview'
BASE_DIGEST = 'a36f8e65f60b17a8faa2e98da740c3ab2f36da0f307be3feedaee3f014d4857c'
PORTABLE='PlotPickle-Studio-3.1.5.zip'
CLOUD='PlotPickle-Studio-3.1.5-cloud-install-kit-preview.zip'
SUM='SHA256SUMS-cloud-install-kit-preview.txt'
from package_studio_download import FILES, tracked_skills
from verify_release_sync import (
    LEDGER, ORIGIN, ROOT, audit, release_paths, require, strictly_json, verify_manifests, verify_readme,
)

TESTED = '05e393296a4ba65a709bfb4f6a787a00f6d07713'
PANEL = '6b4552e1a55202f72d397e6cd1f9408356210a722a0cf9c6efceb13677baadd3'
RUNTIME = '29baa6bf3db0f99225de2c4bb80ade00c6150bdc29b753eba5ee160bba3eb103'
LOCK = '87bf76aa3cab6e982d74402fee6f728bf03b6ca3807a24c30eb722dde0d32c4c'

OLD_PORTABLE = 'PlotPickle-Studio-3.1.4.zip'
OLD_CLOUD = 'PlotPickle-Studio-3.1.4-cloud-install-kit-preview.zip'
PUBLISHED = {'PlotPickle-Studio-3.1.4.zip': '3e9e6a0125e6ed1771df54b9f11dd685b5141894d0e5fc8a1854023db199f332', 'PlotPickle-Studio-3.1.4-cloud-install-kit-preview.zip': 'a36f8e65f60b17a8faa2e98da740c3ab2f36da0f307be3feedaee3f014d4857c', 'SHA256SUMS.txt': '598ad6ab36f711c56fef784bac0fbcdf377502c77ebe97e9535fbcd3698231ec', 'SHA256SUMS-cloud-install-kit-preview.txt': '387f9b66bd00a497386e958b6a420f76a0a1c949a23ce0c0a954c7fec14c43d3'}
from build_cloud_preview_3150 import ADDED, AUTHORIZED
EXTRA_SKILLS = ADDED
EXTRA_CLOUD = {'runtime/native/workspace-resume.mjs'}
CANDIDATE = (PORTABLE, CLOUD, 'SHA256SUMS.txt', SUM)


def compare_public(published):
    prior = strictly_json((ROOT/'releases/3.1.4-preview/preview-evidence.json').read_bytes())
    require(prior['assets'] == PUBLISHED
            and BASE_DIGEST == PUBLISHED[OLD_CLOUD], 'base must be the original public 3.1.4 release')
    for name, digest in PUBLISHED.items():
        require(sha((published/name).read_bytes()) == digest, 'published bytes changed: '+name)
    for name, checksum in [(OLD_CLOUD, SUM), (OLD_PORTABLE, 'SHA256SUMS.txt')]:
        require((published/checksum).read_bytes() == (PUBLISHED[name]+'  '+name+'\n').encode(),
                'published checksums differ: '+name)


def member_fingerprint(path):
    with ZipFile(path) as z:
        require(len(z.namelist()) == len(set(z.namelist())) and z.testzip() is None, 'duplicate or corrupt ZIP')
        return sha(''.join(sha(z.read(n))+'  '+n+'\n' for n in sorted(z.namelist())).encode())


def validate_inputs(artifacts, record, rebuild=False):
    require(record['version'] == VERSION and record['tag'] == TAG and record['stable'] == '3.0.0'
            and record['status'] == 'approved' and record['scope'] == 'hosted-studio-and-developer-preview'
            and record['testedSource'] == TESTED and record['testedPanelSha256'] == PANEL
            and record['testedRuntimeSha256'] == RUNTIME and record['approvedRecordDigest'] == LOCK
            and record['baseSha256'] == BASE_DIGEST and record['ownerReleaseApproval'] is True
            and record['independentAccountVerified'] is False and record['stableReleaseVerified'] is False
            and record['deploymentVerified'] is False, 'incorrect preview status, version or base')
    hashes = {name: sha((artifacts/name).read_bytes()) for name in CANDIDATE}
    # Deflate bytes may differ across zlib versions. CI rebuild must match every
    # uncompressed member; actual publishing still requires the pinned ZIP bytes.
    require({n: member_fingerprint(artifacts/n) for n in (PORTABLE, CLOUD)}
            == record['memberFingerprints'], 'candidate member bytes differ from pinned preview')
    if not rebuild:
        require(hashes == record['assets'], 'candidate differs from pinned preview bytes')
    for name, checksum in [(PORTABLE, 'SHA256SUMS.txt'), (CLOUD, SUM)]:
        require((artifacts/checksum).read_bytes() == (hashes[name]+'  '+name+'\n').encode(),
                'checksum does not describe this candidate: '+name)
    names = tracked_skills() - {Path(LEDGER).as_posix()}
    tree = ''.join(sha((ROOT/n).read_bytes())+'  '+n+'\n' for n in sorted(names))
    index = strictly_json((ROOT/LEDGER).read_bytes())
    gate = runpy.run_path(str(ROOT/'skills/plotpickle-release-lock/scripts/release_lock.py'))
    gate['validate'](index)
    ledger = index['releases'][-1]
    require(ledger['version'] == VERSION and ledger['recordDigest'] == LOCK
            and ledger['sourceFingerprint'] == sha(tree.encode()) and ledger['ownerReleaseApproval']
            and ledger['testedPanelSha256'] == sha((ROOT/'web-components/native-studio/native-panel.mjs').read_bytes())
            and TESTED in ledger['evidence']
            and ledger['deploymentVerified'] is False and ledger['state'] == 'LOCKED'
            and ledger['checks'] == {'unit': True, 'integration': True, 'preservation': True},
            'candidate skill fingerprint or release gate changed')
    require(all((ROOT/p).is_file() for p in ledger['patternRefs']), 'engineering references missing')
    return hashes


def validate_members(artifacts, published):
    with ZipFile(published/OLD_CLOUD) as prior_kit, ZipFile(published/OLD_PORTABLE) as prior_plugin:
        expected = set(prior_plugin.namelist()) | EXTRA_SKILLS
        cloud_names = set(prior_kit.namelist()) | EXTRA_CLOUD | {'skills-overlay/'+n for n in EXTRA_SKILLS}
        prior_routes = {n for n in prior_plugin.namelist() if n.endswith('/SKILL.md')}
        old_records = strictly_json(prior_plugin.read(Path(LEDGER).as_posix()))['releases']
    with ZipFile(artifacts/CLOUD) as kit, ZipFile(artifacts/PORTABLE) as portable:
        require(set(portable.namelist()) == expected == tracked_skills() | set(FILES) | {'mcp.json'},
                'portable members changed')
        require(strictly_json(portable.read(Path(LEDGER).as_posix()))['releases'][:-1] == old_records,
                'original ledger entries must remain immutable')
        require({n for n in expected if n.endswith('/SKILL.md')} == prior_routes and len(prior_routes) == 51,
                'skill route changed')
        names = kit.namelist()
        require(len(names) == len(set(n.casefold() for n in names)) and set(names) == cloud_names
                and kit.testzip() is None, 'cloud member list or integrity mismatch')
        for item in kit.infolist():
            name = item.filename
            require(name == item.orig_filename and not item.flag_bits & 1
                    and all(part not in ('', '.', '..') and not part.endswith((' ', '.')) for part in name.split('/'))
                    and not re.search(r'[\\:\x00-\x1f]', name)
                    and not name.lower().endswith(('.pdf', '.ppf', '.fdx', '.mp4', '.env', 'site-config.json',
                                                   '.openai/hosting.json', '.app.json', 'mcp.json'))
                    and (item.external_attr >> 16) & 0o170000 in (0, 0o100000), 'unexpected member: '+name)
        files = {name: kit.read(name) for name in names if name != 'FILE-SHA256.json'}
        require(strictly_json(kit.read('FILE-SHA256.json')) == {k: sha(v) for k, v in files.items()},
                'cloud manifest mismatch')
        require(strictly_json(files['site-config.example.json']) == {'siteOrigin':'REPLACE_WITH_NEW_PRIVATE_SITE_ORIGIN'},
                'account identity in example')
        runtime = ''.join(sha(files[n])+'  '+n[len('runtime/'):]+'\n'
                          for n in sorted(files) if n.startswith('runtime/'))
        source = (ROOT/'web-components/native-studio/native-panel.mjs').read_bytes()
        local = b"import inventory from '../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'};"
        hosted = b"import inventory from '../educational-screenplay-inventory.mjs';"
        require(source.startswith(local) and hosted + source[len(local):] == files['runtime/native/native-panel.mjs'],
                'only the pinned inventory import may differ in the cloud panel')
        require(sha(runtime.encode()) == RUNTIME and sha(files['runtime/native/native-panel.mjs'])==PANEL, 'runtime or panel differs from versioned acceptance build')
        require(b'**Developer preview.**' in files['README.md'] and
                b'independent account installation and cross-account isolation still need verification' in files['README.md'] and
                b'Do not upload this ZIP' in files['README.md'], 'cloud warning missing')
        for name in expected:
            if name.startswith('skills/'):
                require(files['skills-overlay/'+name] == portable.read(name) == (ROOT/name).read_bytes(),
                        'skill drift: '+name)
            elif name != 'mcp.json':
                require(portable.read(name) == (ROOT/name).read_bytes(), 'portable drift: '+name)
        for name in names:
            if name.startswith('skills-overlay/assets/branding-locked/'):
                require(files[name] == (ROOT/name[len('skills-overlay/'):]).read_bytes(), 'brand drift')
        catalog=strictly_json(portable.read('skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json'))
        require(catalog['count']==len(catalog['files'])==318 and catalog==strictly_json((ROOT/'education/screenplay-inventory.v1.json').read_bytes()),'screenplay catalogue drift')
        actual=json.loads(files['runtime/educational-screenplay-inventory.mjs'].decode('utf8').split('export default ',1)[1].rstrip().rstrip(';'))
        require(actual==catalog,'host and skill catalogue drift')
        require(sha(files['runtime/studio.mjs'])=='b7ca0629c2312a075e069a113ad62c35e979a52c43a25c46c3eee7cb64f19c07','core recovery host drift')
        require(not any(n.lower().endswith('.pdf') for n in expected),'PDF bytes must not be in portable skill package')
        idx = strictly_json(portable.read('skills/plotpickle-creative/data/curriculum-index.json'))
        require((idx['lessonCount'],idx['topicCount'],idx['sourceCount']) == (116,17,162), 'curriculum drift')
        report_paths = sorted(n for n in expected if re.fullmatch(r'.*/overnight-benchmark-\d{4}-\d{2}-\d{2}\.md',n))
        require(len(report_paths) == 3, 'benchmark inventory drift')
        for name, expected_digest in AUTHORIZED.items():
            require(sha(portable.read(name)) == expected_digest, 'reviewed skill differs: '+name)
        require(files['runtime/integrated-learn-lessons.mjs'] == (ROOT/'web-components/native-studio/integrated-learn-lessons.mjs').read_bytes(), 'native lessons drift')
        for module in ('workspace-resume.mjs','storymap.mjs','studio-design-overlay.mjs','native-engine-projection.mjs','native-launch.mjs'):
            require(files['runtime/native/'+module] == (ROOT/'web-components/native-studio'/module).read_bytes(), 'StoryMap source drift: '+module)
        projection = files['runtime/integrated-learn-lessons.mjs'].decode('utf8')
        reports = json.loads(projection.split('export const OVERNIGHT_BENCHMARK_REPORTS = ',1)[1].rstrip().rstrip(';'))
        require(sum(r['scoredDrafts'] for r in reports) == 48, 'benchmark count drift')
        for path in report_paths:
            item = next(r for r in reports if r['id'] == Path(path).stem)
            require(item['markdown'] == portable.read(path).decode('utf8'), 'report projection drift')
        latest = reports[-1]
        require(len(latest['studies']) == 16, 'Individual study inventory drift')
        for study in latest['studies']:
            path = 'skills/plotpickle-creative/references/' + latest['id'] + '-studies/' + study['id'] + '.md'
            require(study['markdown'] == portable.read(path).decode('utf8'), 'Individual study projection drift')
        return {'portableFiles': len(expected), 'cloudVerifiedFiles': len(files), 'skills': len(prior_routes),
                'lessonCount': 116, 'topicCount': 17, 'sourceCount': 162}


def validate(artifacts, published, rebuild=False):
    record = strictly_json((PREVIEW/'preview-evidence.json').read_bytes())
    compare_public(published)
    hashes = validate_inputs(artifacts, record, rebuild)
    readme = (ROOT/'README.md').read_text(encoding='utf-8')
    _, stable_zip, stable_sum = release_paths(record['stable'])
    verify_readme(readme, record['stable'], stable_zip, stable_sum)
    verify_manifests(lambda path: (ROOT/path).read_bytes(), VERSION)
    require('**3.1.5 developer preview**' in readme and 'stable public release remains 3.0.0' in readme
            and 'A fresh independent Plus-account cloud installation has NOT been verified' in readme,
            'missing release boundary')
    require(all(readme.count(']('+ORIGIN+'/'+TAG+'/'+name+')') == 1 for name in CANDIDATE)
            and readme.count(ORIGIN+'/v'+VERSION) == 4, 'incorrect preview links')
    review = audit(ROOT, artifacts, VERSION, require_coordinated=True)
    require(review['candidate'] == 'verified' and review['packageSha256'] == hashes[PORTABLE]
            and review['source'] == review['coordination'] == 'failed'
            and set(review['errors']) == {'source', 'coordination'}
            and 'README version drift' in review['errors']['source'],
            'incorrect portable or stable-release status')
    counts = validate_members(artifacts, published)
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    return dict(record, **counts, head=head, priorPublishedAssets='verified', coordinatedRelease='blocked',
                candidate='verified', strictSource=review['source'],
                strictCoordination=review['coordination'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--artifacts', type=Path, default=ROOT/'dist')
    parser.add_argument('--compare-published', type=Path, required=True,
                        help='Directory with the immutable original v3.1.4-preview.1 files')
    parser.add_argument('--rebuild', action='store_true', help='Only CI: verify exact members, not platform-specific compression')
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    result = json.dumps(validate(args.artifacts, args.compare_published, args.rebuild), indent=2)+'\n'
    if args.report:
        args.report.write_bytes(result.encode())
    print(result)
