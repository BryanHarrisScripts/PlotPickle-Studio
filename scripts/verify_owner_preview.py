#!/usr/bin/env python3
"""Validate a specific owner-verified public developer preview; never certify stable release."""
import argparse, hashlib, json, re, subprocess, sys
from pathlib import Path
from zipfile import ZipFile
from verify_release_candidate import audit_candidate
from verify_release_sync import ROOT, require, strictly_json

BASE = Path('releases/3.0.1-preview')
VERSION = '3.0.1'
TAG = 'v3.0.1-preview.1'
CLOUD = f'PlotPickle-Studio-{VERSION}-cloud-install-kit-preview.zip'
PORTABLE = f'PlotPickle-Studio-{VERSION}.zip'
OWNER = {'runtimeVersion': VERSION, 'productionDeployObserved': True,
         'nativeSidebarObserved': True, 'nativeHomeObserved': True,
         'lessonCount': 102, 'topicCount': 15, 'catalogUnchanged': True,
         'localRuntimeTestsPassed': 24}

def inspect_preview(root, artifacts, cloud_artifacts):
    e = strictly_json((root / BASE / 'preview-evidence.json').read_bytes())
    require(e['schema']=='plotpickle.owner-preview.v1' and e['productVersion']==VERSION
        and e['releaseTag']==TAG and e['releaseType']=='developer-preview', 'wrong preview scope')
    require(e['ownerObserved']==OWNER, 'owner runtime readback missing or drifted')
    require(e['independentAccountVerified'] is False and e['stableReleaseVerified'] is False
        and e['legacyOAuthCoordinated'] is False and e['latestStable']=='3.0.0', 'preview may not claim stable or independent acceptance')
    require(e['assets'].keys()=={PORTABLE,CLOUD}, 'unexpected preview assets')
    draft=audit_candidate(root,artifacts,VERSION)
    require(not draft['errors'] and draft['coordinatedRelease']=='blocked'
        and draft['strictSource']==draft['strictCoordination']=='failed', 'strict stable boundary not enforced')
    require(draft['packageSha256']==e['assets'][PORTABLE], 'portable digest drift')
    require(e['assetSourceCommit']=='388c34a7483b5ee62405969b09a47fc9b1a0e10d', 'preview asset source is not pinned')
    cloud=cloud_artifacts/CLOUD
    sha=hashlib.sha256(cloud.read_bytes()).hexdigest()
    require(sha==e['assets'][CLOUD], 'cloud archive digest drift')
    require((cloud_artifacts/'SHA256SUMS-cloud-install-kit-preview.txt').read_text().splitlines()==[f'{sha}  {CLOUD}'], 'cloud checksum mismatch')
    with ZipFile(cloud) as z:
        names=z.namelist(); require(len(names)==425 and len(set(n.casefold() for n in names))==425 and z.testzip() is None, 'cloud entries or ZIP integrity mismatch')
        for n in names:
            require(all(p not in ('','.','..') for p in n.split('/')) and not re.search(r'[\\:\x00-\x1f]',n) and not n.lower().endswith(('.pdf','.ppf')), 'unsafe or private cloud member')
            require((z.getinfo(n).external_attr>>16)&0o170000 in (0,0o100000), 'special ZIP member')
        files={n:z.read(n) for n in names if n!='FILE-SHA256.json'}
        require(strictly_json(z.read('FILE-SHA256.json'))=={n:hashlib.sha256(b).hexdigest() for n,b in files.items()}, 'cloud manifest mismatch')
        require('site-config.json' not in files and '.openai/hosting.json' not in files and not any(n.endswith(('.app.json','.mcp.json','mcp.json')) for n in files), 'configured identity or MCP found in clean kit')
        require(strictly_json(files['site-config.example.json'])=={'siteOrigin':'REPLACE_WITH_NEW_PRIVATE_SITE_ORIGIN'}, 'nonempty per-account origin')
        for n,b in files.items():
            require(not re.search(rb'(?:appgprj_[a-f0-9]{32}|asdk_app_sites_[a-f0-9]{32}|libfile_[a-f0-9]{32}|oaiapp_[a-f0-9]{32,})',b), 'historical/private app or Library ID in cloud kit: '+n)
        md=files['README.md'].decode(); require('PUBLIC DEVELOPER PREVIEW' in md and 'has NOT yet provisioned' in md and 'not a one-click Plugin Creator ZIP' in md,'cloud setup caveat missing')
        require(len([n for n in names if n.startswith('skills-overlay/skills/') and n.endswith('/SKILL.md')])==50,'skill count mismatch')
        for n,b in files.items():
            if n.startswith('skills-overlay/skills/'):
                require((root/n.removeprefix('skills-overlay/')).read_bytes()==b,'cloud/public source skill drift: '+n)
    report={'schema':'plotpickle.owner-preview-gate.v1','scope':'developer-preview','productVersion':VERSION,'releaseTag':TAG,'ownerObserved':e['ownerObserved'],'assets':e['assets'],'independentAccountVerified':False,'stableRelease':'blocked','strictSource':draft['strictSource'],'strictCoordination':draft['strictCoordination']}
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--artifacts',type=Path,default=ROOT/'dist');p.add_argument('--cloud-artifacts',type=Path,required=True);p.add_argument('--report',type=Path);a=p.parse_args()
    try:r=inspect_preview(ROOT,a.artifacts,a.cloud_artifacts)
    except (ValueError,KeyError,OSError,TypeError) as ex: print('Preview validation FAILED: '+str(ex),file=sys.stderr);sys.exit(1)
    s=json.dumps(r,indent=2)+'\n';print(s,end='')
    if a.report:a.report.write_text(s)
