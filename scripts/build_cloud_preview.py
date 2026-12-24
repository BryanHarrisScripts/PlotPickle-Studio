"""Build the 3.0.5 preview from a digest-pinned public, clean-start runtime.
No Site account, secret, personal plugin archive or live project is used.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from verify_release_sync import ROOT, require, strictly_json, verify_zip
VERSION = '3.0.5'
TAG = 'v3.0.5-preview.1'
BASE_DIGEST = '5dcf47a3e31aac889c2230a7e86385dfb4ef4768cd2ba1c77a4d29c9be60821a'
PORTABLE = 'PlotPickle-Studio-3.0.5.zip'
CLOUD = 'PlotPickle-Studio-3.0.5-cloud-install-kit-preview.zip'
SUM = 'SHA256SUMS-cloud-install-kit-preview.txt'
COMPONENTS = ROOT / 'web-components' / 'native-studio'
PREVIEW = ROOT / 'releases' / '3.0.5-preview'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def replace_once(source, before, after):
    require(source.count(before) == 1, 'unexpected template: ' + repr(before[:60]))
    return source.replace(before, after)


def template_replace(s,a,b,n=1):
    require(s.count(a)==n,'unexpected browser template: '+a[:60])
    return s.replace(a,b)


def browser_headers(s):
    s=template_replace(s,r'<title>PlotPickle Studio ',r'<title>PlotPickle Studio __STUDIO_RELEASE__ ',4)
    s=template_replace(s,r'<span id=\"surfaceLabel\">',r'<span id=\"studioRelease\">PlotPickle Studio __STUDIO_RELEASE__</span><span id=\"surfaceLabel\">',2)
    s=template_replace(s,r'#appVersion{font-size:11px',r'#studioRelease{color:#dfcff7;font-size:13px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}#appVersion{font-size:11px',2)
    s=template_replace(s,r'<h1>Your storytelling engine</h1>',r'<p>PlotPickle Studio __STUDIO_RELEASE__</p><h1>Your storytelling engine</h1>')
    s=template_replace(s,'<small>PLOTPICKLE STUDIO · v2.0.39</small>','<small>PlotPickle Studio __STUDIO_RELEASE__</small>')
    line=next(l for l in s.splitlines() if l.startswith('const PAGE='))
    require(line.endswith(';'), 'unexpected landing page template')
    s=template_replace(s,line,line[:-1]+".replaceAll('__STUDIO_RELEASE__',STUDIO_RELEASE);")
    s=s.replace('Studio.PlotPickle.com/home','Studio Home').replace('Studio.PlotPickle.com/Studio','Browser workspace').replace('Studio.PlotPickle.com/MCP','Studio connection').replace('Studio.PlotPickle.com','Studio')
    return s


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
    files['learn.test.mjs'] = (PREVIEW/'learn.test.mjs').read_bytes()
    for n in ['native-registration.mjs','native-launch.mjs','native-panel.mjs','integrated-learn-overlay.mjs',
              'wardrobe-native-overlay.mjs','wardrobe-reference-tools.mjs']:
        data = (COMPONENTS/n).read_text(encoding='utf8')
        for module in ['integrated-learn-lessons','wardrobe-lessons']:
            data = data.replace("from './"+module+".mjs'", "from '../"+module+".mjs'")
        files['runtime/native/'+n] = data.encode()
    for n in ['integrated-learn-lessons.mjs','wardrobe-lessons.mjs','shared-footer.mjs','release.mjs']:
        files['runtime/'+n] = (COMPONENTS/n).read_bytes()
    for n in ['runtime/studio.mjs','runtime/clean-worker.mjs','runtime/native/production-native-worker.mjs']:
        files[n] = files[n].replace(b'3.0.1', b'3.0.5')
    studio = replace_once(files['runtime/studio.mjs'], b'});\nexport const curriculumLessonCount',
                          b'}).concat(INTEGRATED_LEARN_TOPICS);\nexport const curriculumLessonCount')
    studio = browser_headers(studio.decode('utf8')).encode('utf8')
    files['runtime/studio.mjs'] = b"import { INTEGRATED_LEARN_TOPICS } from './integrated-learn-lessons.mjs';\n"+studio
    files['runtime/original-index.mjs'] = replace_once(files['runtime/original-index.mjs'],
        b'const studio=createProductionNativeWorker(originalStudio,augmentNativePanel(nativePanel));',
        b"import {augmentIntegratedLearnPanel} from './native/integrated-learn-overlay.mjs';\n"
        b"const studio=createProductionNativeWorker(originalStudio,augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)));")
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
