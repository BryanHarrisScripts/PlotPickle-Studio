"""Verify the specific 3.0.7 preview. Never report a coordinated stable release."""
import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile

from build_cloud_preview_307 import CLOUD, PORTABLE, PREVIEW, SUM, TAG, VERSION, BASE_DIGEST, sha
from verify_release_candidate import audit_candidate
from verify_release_sync import ROOT, require, strictly_json


# These two reproducible builds are for PR validation only. They cannot be
# substituted for the original downloads or used to validate a stable tag.
SOURCE_ONLY = {
    PORTABLE: '58bbf5b2fc3a47b8f450702e1057fbc0914c30d4aef0d9db56eec846634cd25f',
    CLOUD: 'e68ee1ec1e15a36d7c51df47e6a0f39f0e5d2f9255c61c5ac5654f7b8625f118',
}


def validate(artifacts, *, published=None):
    record = strictly_json((PREVIEW/'preview-evidence.json').read_bytes())
    require(record['tag']==TAG and record['version']==VERSION and record['scope']=='developer-preview'
            and record['stable']=='3.0.0' and record['independentAccountVerified'] is False
            and record['stableReleaseVerified'] is False and record['baseSha256']==BASE_DIGEST,
            'release scope or base changed')
    result = audit_candidate(ROOT,artifacts,VERSION)
    require(not result['errors'] and result['source']=='verified' and result['candidate']=='verified'
            and result['strictSource']==result['strictCoordination']=='failed'
            and result['coordinatedRelease']=='blocked','preview cannot certify a stable release')
    digests = {n:sha((artifacts/n).read_bytes()) for n in [CLOUD,PORTABLE]}
    if published is None:
        require(record['assets']==digests,'preview bytes differ from pinned release')
    else:
        require(digests == SOURCE_ONLY, 'maintenance build differs from pinned source')
        for name, checksum in ((PORTABLE, 'SHA256SUMS.txt'), (CLOUD, SUM)):
            expected = record['assets'][name]
            require(sha((published/name).read_bytes()) == expected, 'published ZIP changed: '+name)
            require((published/checksum).read_text().splitlines() == [expected+'  '+name],
                    'published checksum changed: '+name)
            with ZipFile(published/name) as prior, ZipFile(artifacts/name) as current:
                require(prior.namelist() == current.namelist(), 'archive member list changed: '+name)
        record = dict(record, status='source-only', sourceBuilds=digests)
    require((artifacts/SUM).read_text().splitlines()==[digests[CLOUD]+'  '+CLOUD], 'wrong cloud checksum')
    with ZipFile(artifacts/CLOUD) as z, ZipFile(artifacts/PORTABLE) as p:
        names=z.namelist()
        require(len(names)==len(set(n.casefold() for n in names))==438 and z.testzip() is None,'cloud ZIP member drift')
        for info in z.infolist():
            name=info.filename
            require(all(v not in ('','.','..') for v in name.split('/')) and not re.search(r'[\\:\x00-\x1f]',name)
                    and not name.lower().endswith(('.pdf','.ppf','.fdx','.mp4','.env'))
                    and (info.external_attr>>16)&0o170000 in (0,0o100000),'unexpected member '+name)
        files={name:z.read(name) for name in names if name!='FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json'))=={k:sha(v) for k,v in files.items()},'cloud manifest mismatch')
        require(not any(n.endswith(('site-config.json','.openai/hosting.json','.app.json','mcp.json')) for n in names),
                'account configuration included')
        require(strictly_json(files['site-config.example.json'])=={'siteOrigin':'REPLACE_WITH_NEW_PRIVATE_SITE_ORIGIN'},
                'configured example')
        require('Developer preview' in files['README.md'].decode() and 'Do not upload this ZIP' in files['README.md'].decode(),
                'cloud warning missing')
        require(len([n for n in p.namelist() if n.endswith('/SKILL.md')])==51,'skill count mismatch')
        require('skills/plotpickle-character-psychology/SKILL.md' in p.namelist(),'psychology skill missing')
        for n in p.namelist():
            if n.startswith('skills/'):
                require(files['skills-overlay/'+n] == p.read(n) == (ROOT/n).read_bytes(), 'skill drift: '+n)
        for n in names:
            if n.startswith('skills-overlay/assets/branding-locked/'):
                require(z.read(n)==(ROOT/n[len('skills-overlay/'):]).read_bytes(),'approved branding changed')
        idx=strictly_json(p.read('skills/plotpickle-creative/data/curriculum-index.json'))
        require((idx['lessonCount'],idx['topicCount'])==(116,17),'curriculum drift')
    return dict(record,coordinatedRelease='blocked',strictSource=result['strictSource'],
                strictCoordination=result['strictCoordination'],lessonCount=116,topicCount=17,skills=51)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--artifacts',type=Path,default=ROOT/'dist')
    args.add_argument('--report',type=Path)
    args.add_argument('--compare-published',type=Path,help='Require both original downloads and the separate source-only maintenance build')
    opts=args.parse_args()
    output=json.dumps(validate(opts.artifacts,published=opts.compare_published),indent=2)+'\n'
    if opts.report:
        opts.report.write_text(output,encoding='utf8')
    print(output)
