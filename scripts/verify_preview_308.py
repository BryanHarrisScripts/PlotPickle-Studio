"""Check the unpublished 3.0.8 PR build and preserve the prior public artifacts.

A successful result is explicitly insufficient to tag, publish or deploy.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile

from build_cloud_preview_308 import BASE_DIGEST, CLOUD, PORTABLE, PREVIEW, SUM, TAG, VERSION, sha
from package_studio_download import FILES, tracked_skills
from verify_release_candidate import audit_candidate
from verify_release_sync import LEDGER, ROOT, require, strictly_json

OLD_PORTABLE = 'PlotPickle-Studio-3.0.7.zip'
OLD_CLOUD = 'PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip'
PUBLISHED = {
    OLD_PORTABLE: '12dcf85c38f04f21dd2bdd5edd7b84ac1d6be29fe1530946ecaa805723d4aea4',
    OLD_CLOUD: 'a758b5fea96833a6cb8f369537903bc3b2393b104f4c4570bc616647d3d8f021',
    'SHA256SUMS.txt': 'acb61f16bec87ed35a14970bffa9ffd4e7d4eabf4f3b45961aff757ee4b08011',
    SUM: '90d79ef96f03e353b2859d85c5b67fc8735437a207140bba7bbf78ab5410db6b',
}
EXTRA_SKILLS = {
    'skills/plotpickle-creative/references/drama-production-handoff.md',
    'skills/plotpickle-creative/references/long-form-story-integrity.md',
    'skills/plotpickle-creative/references/screenplay-craft-calibration.md',
    'skills/plotpickle-fal-production/scripts/test-recovery-advice.py',
    'skills/plotpickle-produce/scripts/test-render-audit.py',
    'skills/plotpickle-studio/references/resume-and-screenplay.md',
    'skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py',
}
EXTRA_CLOUD = {'intake.test.mjs', 'runtime/native/screenplay-source.mjs', 'runtime/native/story-intake.mjs'}
CANDIDATE = (PORTABLE, CLOUD, 'SHA256SUMS.txt', SUM)


def compare_public(published):
    prior = strictly_json((ROOT/'releases/3.0.7-preview/preview-evidence.json').read_bytes())
    require(prior['assets'] == {n: PUBLISHED[n] for n in [OLD_CLOUD, OLD_PORTABLE]}
            and BASE_DIGEST == PUBLISHED[OLD_CLOUD], 'base must be the original public 3.0.7 release')
    for name, digest in PUBLISHED.items():
        require(sha((published/name).read_bytes()) == digest, 'published bytes changed: '+name)
    for name, checksum in [(OLD_CLOUD, SUM), (OLD_PORTABLE, 'SHA256SUMS.txt')]:
        require((published/checksum).read_bytes() == (PUBLISHED[name]+'  '+name+'\n').encode(),
                'published checksums differ: '+name)


def validate_inputs(artifacts, record):
    require(record['version'] == VERSION and record['tag'] == TAG and record['stable'] == '3.0.0'
            and record['status'] == 'unpublished' and record['scope'] == 'developer-preview-candidate'
            and record['baseSha256'] == BASE_DIGEST and record['ownerReleaseApproval'] is False
            and record['independentAccountVerified'] is False and record['stableReleaseVerified'] is False
            and record['deploymentVerified'] is False, 'incorrect preview status, version or base')
    hashes = {name: sha((artifacts/name).read_bytes()) for name in CANDIDATE}
    require(hashes == record['assets'], 'candidate differs from pinned draft bytes')
    for name, checksum in [(PORTABLE, 'SHA256SUMS.txt'), (CLOUD, SUM)]:
        require((artifacts/checksum).read_bytes() == (hashes[name]+'  '+name+'\n').encode(),
                'checksum does not describe this candidate: '+name)
    names = tracked_skills() - {Path(LEDGER).as_posix()}
    tree = ''.join(sha((ROOT/n).read_bytes())+'  '+n+'\n' for n in sorted(names))
    ledger = strictly_json((ROOT/LEDGER).read_bytes())['releases'][-1]
    require(ledger['sourceFingerprint'] == sha(tree.encode()) and not ledger['ownerReleaseApproval']
            and ledger['deploymentVerified'] is False and ledger['state'] == 'TESTED'
            and ledger['checks'] == {'unit': True, 'integration': False, 'preservation': False},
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
        require(b'Unpublished developer preview' in files['README.md'] and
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
        return {'portableFiles': len(expected), 'cloudVerifiedFiles': len(files), 'skills': len(prior_routes),
                'lessonCount': 116, 'topicCount': 17, 'sourceCount': 162}


def validate(artifacts, published):
    record = strictly_json((PREVIEW/'preview-evidence.json').read_bytes())
    compare_public(published)
    validate_inputs(artifacts, record)
    review = audit_candidate(ROOT, artifacts, VERSION)
    require(not review['errors'] and review['source'] == review['candidate'] == 'verified'
            and review['strictSource'] == review['strictCoordination'] == 'failed'
            and review['coordinatedRelease'] == 'blocked', 'incorrect candidate or stable-release status')
    counts = validate_members(artifacts, published)
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    return dict(record, **counts, head=head, priorPublishedAssets='verified', coordinatedRelease='blocked',
                candidate='verified', strictSource=review['strictSource'],
                strictCoordination=review['strictCoordination'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--artifacts', type=Path, default=ROOT/'dist')
    parser.add_argument('--compare-published', type=Path, required=True,
                        help='Directory with the immutable original v3.0.7-preview.1 files')
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    result = json.dumps(validate(args.artifacts, args.compare_published), indent=2)+'\n'
    if args.report:
        args.report.write_bytes(result.encode())
    print(result)
