"""Validate the locked Studio 3.0.14 developer preview against its tested code.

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

from build_cloud_preview_314 import BASE_DIGEST, CLOUD, PORTABLE, PREVIEW, SUM, TAG, VERSION, sha
from package_studio_download import FILES, tracked_skills
from verify_release_sync import (
    LEDGER, ORIGIN, ROOT, audit, release_paths, require, strictly_json, verify_manifests, verify_readme,
)

TESTED = 'bb3102727f56fa7fc55452b5efb770af6e8c6acd'
PANEL = 'd604d7a49ead25fe3bc25ca81cc071ed5e0946ad2dfc155548a52e25eed1707f'
RUNTIME = '74fceeed08246b34552981a08368aa8d271e53652cbf1b73a5055fdf30bb30f0'
LOCK = '913ed5344dc2213442364321298ae420528b0b933518ac5aa5ede4d8a5ee5a76'

OLD_PORTABLE = 'PlotPickle-Studio-3.0.13.zip'
OLD_CLOUD = 'PlotPickle-Studio-3.0.13-cloud-install-kit-preview.zip'
PUBLISHED = {'PlotPickle-Studio-3.0.13.zip': '92513db4bb7bdcb246d8465473d08ad265bb4a167155b89d5ef8c25f5fb73680', 'PlotPickle-Studio-3.0.13-cloud-install-kit-preview.zip': '2c6727a2b59fca40e85a9669569d5fdb577578bb8571b16c9aea0f2107eb107b', 'SHA256SUMS.txt': '3c2a5fba1efdbfc83a5c4b90dc9b392ddf8d676206a29168aaab8455102d1765', 'SHA256SUMS-cloud-install-kit-preview.txt': '37097255896bbdf1510b67272fa5e2ba0f0ba42f6c5d2aa90aae401dedc04651'}
EXTRA_SKILLS = {'skills/plotpickle-studio-design/references/loaded-story-design.md'}
EXTRA_CLOUD = {'runtime/native/studio-design-overlay.mjs','runtime/native/private-export-package.mjs','runtime/native/private-export-zip.mjs','runtime/story-design.mjs','story-design.test.mjs','private-export-host.test.mjs'}
CANDIDATE = (PORTABLE, CLOUD, 'SHA256SUMS.txt', SUM)


def compare_public(published):
    prior = strictly_json((ROOT/'releases/3.0.13-preview/preview-evidence.json').read_bytes())
    require(prior['assets'] == PUBLISHED
            and BASE_DIGEST == PUBLISHED[OLD_CLOUD], 'base must be the original public 3.0.13 release')
    for name, digest in PUBLISHED.items():
        require(sha((published/name).read_bytes()) == digest, 'published bytes changed: '+name)
    for name, checksum in [(OLD_CLOUD, SUM), (OLD_PORTABLE, 'SHA256SUMS.txt')]:
        require((published/checksum).read_bytes() == (PUBLISHED[name]+'  '+name+'\n').encode(),
                'published checksums differ: '+name)


def validate_inputs(artifacts, record):
    require(record['version'] == VERSION and record['tag'] == TAG and record['stable'] == '3.0.0'
            and record['status'] == 'approved' and record['scope'] == 'hosted-studio-and-developer-preview'
            and record['testedSource'] == TESTED and record['testedPanelSha256'] == PANEL
            and record['testedRuntimeSha256'] == RUNTIME and record['approvedRecordDigest'] == LOCK
            and record['baseSha256'] == BASE_DIGEST and record['ownerReleaseApproval'] is True
            and record['independentAccountVerified'] is False and record['stableReleaseVerified'] is False
            and record['deploymentVerified'] is False, 'incorrect preview status, version or base')
    hashes = {name: sha((artifacts/name).read_bytes()) for name in CANDIDATE}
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
            and ledger['testedPanelSha256'] == PANEL and TESTED in ledger['evidence']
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
        require(sha(runtime.encode()) == RUNTIME, 'runtime differs from native acceptance build')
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
        idx = strictly_json(portable.read('skills/plotpickle-creative/data/curriculum-index.json'))
        require((idx['lessonCount'],idx['topicCount'],idx['sourceCount']) == (116,17,162), 'curriculum drift')
        report_paths = sorted(n for n in expected if '/overnight-benchmark-2026-' in n)
        require(len(report_paths) == 2, 'benchmark inventory drift')
        projection = files['runtime/integrated-learn-lessons.mjs'].decode('utf8')
        reports = json.loads(projection.split('export const OVERNIGHT_BENCHMARK_REPORTS = ',1)[1].rstrip().rstrip(';'))
        require(sum(r['scoredDrafts'] for r in reports) == 32, 'benchmark count drift')
        for path in report_paths:
            item = next(r for r in reports if r['id'] == Path(path).stem)
            require(item['markdown'] == portable.read(path).decode('utf8'), 'report projection drift')
        return {'portableFiles': len(expected), 'cloudVerifiedFiles': len(files), 'skills': len(prior_routes),
                'lessonCount': 116, 'topicCount': 17, 'sourceCount': 162}


def validate(artifacts, published):
    record = strictly_json((PREVIEW/'preview-evidence.json').read_bytes())
    compare_public(published)
    validate_inputs(artifacts, record)
    readme = (ROOT/'README.md').read_text(encoding='utf-8')
    _, stable_zip, stable_sum = release_paths(record['stable'])
    verify_readme(readme, record['stable'], stable_zip, stable_sum)
    verify_manifests(lambda path: (ROOT/path).read_bytes(), VERSION)
    require('**3.0.14 developer preview**' in readme and 'stable public release remains 3.0.0' in readme
            and 'A fresh independent Plus-account cloud installation has NOT been verified' in readme,
            'missing release boundary')
    require(all(readme.count(']('+ORIGIN+'/'+TAG+'/'+name+')') == 1 for name in CANDIDATE)
            and readme.count(ORIGIN+'/v'+VERSION) == 4, 'incorrect preview links')
    review = audit(ROOT, artifacts, VERSION, require_coordinated=True)
    require(review['candidate'] == 'verified' and review['packageSha256'] == record['assets'][PORTABLE]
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
                        help='Directory with the immutable original v3.0.13-preview.1 files')
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    result = json.dumps(validate(args.artifacts, args.compare_published), indent=2)+'\n'
    if args.report:
        args.report.write_bytes(result.encode())
    print(result)
