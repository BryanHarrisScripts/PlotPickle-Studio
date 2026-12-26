"""Build the 3.0.10 preview from a digest-pinned public, clean-start runtime.
No Site account, secret, personal plugin archive or live project is used.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from verify_release_sync import ROOT, require, strictly_json, verify_zip
VERSION = '3.0.10'
TAG = 'v3.0.10-preview.1'
BASE_DIGEST = 'd4521cf4e499b5d971e8e47e83fde72f6efef79e484e70d19a180f8df95331a9'
PORTABLE = 'PlotPickle-Studio-3.0.10.zip'
CLOUD = 'PlotPickle-Studio-3.0.10-cloud-install-kit-preview.zip'
SUM = 'SHA256SUMS-cloud-install-kit-preview.txt'
COMPONENTS = ROOT / 'web-components' / 'native-studio'
PREVIEW = ROOT / 'releases' / '3.0.10-preview'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def build(base, artifacts):
    require(sha(base.read_bytes()) == BASE_DIGEST, 'clean-start base drift')
    with ZipFile(base) as source:
        files = {n: source.read(n) for n in source.namelist() if n != 'FILE-SHA256.json'}
        require(strictly_json(source.read('FILE-SHA256.json')) == {n: sha(v) for n, v in files.items()},
                'base member mismatch')
    files = {n: v for n, v in files.items() if not n.startswith('skills-overlay/skills/')}
    verify_zip((artifacts/PORTABLE).read_bytes(), (artifacts/'SHA256SUMS.txt').read_bytes(), PORTABLE, VERSION)
    with ZipFile(artifacts/PORTABLE) as z:
        for name in z.namelist():
            if name.startswith('skills/'):
                require(z.read(name) == (ROOT/name).read_bytes(), 'portable skill mismatch: ' + name)
                files['skills-overlay/'+name] = z.read(name)
    files['README.md'] = (PREVIEW/'cloud-setup.md').read_bytes()
    for test in ('learn.test.mjs', 'intake.test.mjs','library-catalog.test.mjs'):
        files[test] = (PREVIEW/test).read_bytes()
    for n in ['native-registration.mjs','native-launch.mjs','native-panel.mjs','integrated-learn-overlay.mjs',
              'screenplay-source.mjs','story-intake.mjs','story-catalog.mjs','wardrobe-native-overlay.mjs','wardrobe-reference-tools.mjs']:
        data = (COMPONENTS/n).read_text(encoding='utf8')
        for module in ['integrated-learn-lessons','wardrobe-lessons']:
            data = data.replace("from './"+module+".mjs'", "from '../"+module+".mjs'")
        files['runtime/native/'+n] = data.encode()
    for n in ['integrated-learn-lessons.mjs','wardrobe-lessons.mjs','shared-footer.mjs','release.mjs']:
        files['runtime/'+n] = (COMPONENTS/n).read_bytes()
    engine = files['runtime/studio.mjs'].decode()
    begin = engine.index('function mergeKnownStories(projects,registry){')
    end = engine.index('\n}\n',begin)+3
    require('!entry.source.sha256||entry.source.sha256===p.ppfSha256' in engine[begin:end], 'base catalogue anchor changed')
    files['runtime/studio.mjs'] = (engine[:begin]+"import {mergeKnownStories} from './native/story-catalog.mjs';\n"+engine[end:]).encode()
    for n in ['runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs']:
        require(b'3.0.9' in files[n], 'base version missing: '+n)
        files[n] = files[n].replace(b'3.0.9', VERSION.encode())
    for name, data in files.items():
        require(not re.search(rb'(?:appgprj_[a-f0-9]{32}|asdk_app_sites_[a-f0-9]{32}|libfile_[a-f0-9]{32}|oaiapp_[a-f0-9]{32,}|plotpickle-studio-300\.avairis)', data),
                'bound identity in '+name)
    files['FILE-SHA256.json'] = (json.dumps({n:sha(v) for n,v in files.items()},indent=2,sort_keys=True)+'\n').encode()
    output = artifacts/CLOUD
    with ZipFile(output,'w') as z:
        for n in sorted(files):
            entry=ZipInfo(n)
            entry.create_system=3
            z.writestr(entry,files[n],compress_type=ZIP_DEFLATED)
    (artifacts/SUM).write_bytes((sha(output.read_bytes())+'  '+CLOUD+'\n').encode())
    return output


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',type=Path,required=True)
    p.add_argument('--artifacts',type=Path,default=ROOT/'dist')
    a=p.parse_args()
    print(build(a.base,a.artifacts))
