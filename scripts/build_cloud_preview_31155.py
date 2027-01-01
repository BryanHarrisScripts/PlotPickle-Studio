#!/usr/bin/env python3
"""Private staged or release-locked 3.1.55 construction from immutable public 3.1.54.
No deploy, publish, network, provider, project mutation or release-lock write.
Pass a human-reviewed exact path list to snapshot; thereafter stage/build replay
the resulting digest allowlist instead of trusting the current worktree diff.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

BASE, VERSION = "3.1.54", "3.1.55"
BASE_COMMIT = "4e55cf76761b2ccab4a8728697a27634b22d8abe"
OLD_PORT = "PlotPickle-Studio-3.1.54.zip"
OLD_KIT = "PlotPickle-Studio-3.1.54-cloud-install-kit-preview.zip"
PORT = "PlotPickle-Studio-3.1.55.zip"
KIT = "PlotPickle-Studio-3.1.55-cloud-install-kit-preview.zip"
SUM_PORT = "SHA256SUMS.txt"
SUM_KIT = "SHA256SUMS-cloud-install-kit-preview.txt"
# Deliberately explicit immutable prior public release hashes.
PINNED = {'PlotPickle-Studio-3.1.54-cloud-install-kit-preview.zip': '6c32c18469d837c00faa4296bab6ddfb79093da3ab7a9262e4767beb77b13aee', 'PlotPickle-Studio-3.1.54.zip': 'a43a3b75d63cf918054a5fd17a1e70c7218245e64c3f03061265fb5ab2251580', 'SHA256SUMS-cloud-install-kit-preview.txt': 'daf9fb28dcc2aa051978175fc05d85e7005549b13a3d998987dcd93e5a1f1967', 'SHA256SUMS.txt': 'df73f383509d2d5fa6aa3781308a0440b2152ba6f046b7b017898d3e53942347'}
PATCHED_ENGINE='9c7e8ce1246ab7a2f2cc441a0023e13c8301b9a35c8f2f48e8d41a7f2f12da81'
JOIN_SCRIPT='skills/plotpickle-editor/scripts/join_film_segments_317.py'
JOIN_SHA='9588ba6ea924a9c4942fae38ca93791b1912bf119a04a7f43f78f31df4cdc52c'
LEDGER = "skills/plotpickle-release-lock/references/release-index.v1.json"
NATIVE = "web-components/native-studio/"
PANEL_MODULE='runtime/native/native-panel-preassembled.mjs'
STARTUP_HELPER='scripts/fixtures/separate-production-251/precompose-native-panel.mjs'
NEW_RUNTIME=set()
MANIFESTS = {"plugin.json", ".codex-plugin/plugin.json"}
CLOUD_SETUP = "releases/3.1.55-preview/cloud-setup.md"
SOURCE_ONLY = {"skills/plotpickle-editor/windows/fixtures/editor-seed.synthetic.json",
               "skills/plotpickle-editor/windows/test_seed_fixture.py",
               "skills/plotpickle-story-flow/scripts/test-verify-portable-package.py"}
VERSION_TARGETS = ("intake.test.mjs","learn.test.mjs","private-export-host.test.mjs","runtime/clean-worker.mjs")
REQUIRED_NATIVE = ['native-launch.mjs','native-panel.mjs','native-registration.mjs','release.mjs']
def need(ok, msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def jsondoc(b):
    def unique(pairs):
        out={}
        for k,v in pairs:
            need(k not in out,"Duplicate JSON key "+k); out[k]=v
        return out
    return json.loads(b,object_pairs_hook=unique)
def dump(doc): return (json.dumps(doc,sort_keys=True,indent=2)+"\n").encode()
def safe(n):
    return isinstance(n,str) and n and not re.search(r'[\\:\x00-\x1f]',n) and all(x not in ('','.','..') and not x.endswith((' ','.')) for x in n.split('/'))
def git(root,*args):
    return subprocess.check_output(["git","-C",str(root),*args])
def read(root,n):
    need(safe(n),"Unsafe source path "+str(n)); p=root/n
    need(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(root.resolve()),"Missing or invalid source "+n)
    return p.read_bytes()
def unzip(path):
    out={}
    with ZipFile(path) as z:
        need(z.testzip() is None,"Corrupt ZIP "+str(path))
        seen=set()
        for i in z.infolist():
            n=i.filename
            need(safe(n) and n==i.orig_filename and n.casefold() not in seen and not i.flag_bits&1 and (i.external_attr>>16)&0o170000 in (0,0o100000),"Unsafe member "+n)
            need(i.file_size<=32*1024*1024,"Unexpected member size "+n)
            seen.add(n.casefold());out[n]=z.read(i)
    need(sum(map(len,out.values()))<=150*1024*1024,"Unexpected archive size")
    return out
def base(root,published):
    prior=jsondoc(read(root,"releases/3.1.54-preview/preview-evidence.json"))
    need(prior["assets"]==PINNED and prior["version"]==BASE,"Prior release evidence drift")
    for n,h in PINNED.items():need(sha((published/n).read_bytes())==h,"Prior public bytes changed "+n)
    for n,s in ((OLD_PORT,SUM_PORT),(OLD_KIT,SUM_KIT)):
        need((published/s).read_bytes()==f"{PINNED[n]}  {n}\n".encode(),"Prior checksum mismatch "+s)
    port,kit=unzip(published/OLD_PORT),unzip(published/OLD_KIT)
    hashes=jsondoc(kit.pop("FILE-SHA256.json"))
    need(hashes=={n:sha(b) for n,b in kit.items()},"Prior cloud inventory mismatch")
    need(all(kit["skills-overlay/"+n]==b for n,b in port.items() if n.startswith("skills/")),"Prior portable/cloud skill drift")
    return port,kit
def exact_replace(data,old,new,label):
    need(data.count(old)==1,"Expected one exact source anchor: "+label)
    return data.replace(old,new,1)
def projected_native(name,b):
    if name=="native-panel.mjs":
        b=exact_replace(b,b"'../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'}",b"'../educational-screenplay-inventory.mjs'","native catalogue import")
    if name=="wardrobe-native-overlay.mjs":
        b=exact_replace(b,b"from './wardrobe-lessons.mjs'",b"from '../wardrobe-lessons.mjs'","native wardrobe import")
    if name in ("integrated-learn-overlay.mjs","studio-design-overlay.mjs"):
        b=exact_replace(b,b"from './integrated-learn-lessons.mjs'",b"from '../integrated-learn-lessons.mjs'","native Learn import "+name)
    if name=="production-native-worker.mjs":
        b=exact_replace(b,b"from './library-playback.mjs'",b"from '../library-playback.mjs'","native playback import")
        b=exact_replace(b,b"from './library-references.mjs'",b"from '../library-references.mjs'","native references import")
    return b
def projection_export(data,name):
    token=("export const "+name+" = ").encode()
    need(data.count(token)==1,"Expected one exact export "+name)
    doc,end=json.JSONDecoder().raw_decode(data.split(token,1)[1].decode())
    return doc
def worker_patch(data):
    return exact_replace(data,BASE.encode(),VERSION.encode(),"native worker version")
def classify(root,paths):
    """Reviewed list covers changed public manifest/skills/native/setup only.
    No wildcard, deletion, arbitrary overlay mapping or private input allowed."""
    result={}
    for n in paths:
        need(n!=LEDGER and n not in SOURCE_ONLY and safe(n),"Invalid allowlist item "+n)
        allowed=(n.startswith("skills/") or n in MANIFESTS or n in (CLOUD_SETUP,STARTUP_HELPER) or
                 n.startswith(NATIVE) and n.endswith(".mjs") and not n.endswith(".test.mjs"))
        need(allowed,"Unsupported package source "+n)
        need(n not in result,"Duplicate approved path "+n)
        result[n]=sha(read(root,n))
    need(MANIFESTS<=set(result) and CLOUD_SETUP in result and STARTUP_HELPER in result and {NATIVE+n for n in REQUIRED_NATIVE}<=set(result),"Missing version/native/setup requirements")
    need(sha(read(root,JOIN_SCRIPT))==JOIN_SHA,"Prior exact joiner differs")
    return {"schema":"plotpickle.preview-31155-approved-inputs.v1","baseCommit":BASE_COMMIT,"baseAssets":PINNED,"preservedEngineSha256":PATCHED_ENGINE,"sourceSha256":result}
def verify_approved(root,approved):
    need(approved["schema"]=="plotpickle.preview-31155-approved-inputs.v1" and approved["baseCommit"]==BASE_COMMIT and approved["baseAssets"]==PINNED,"Incorrect approved manifest base")
    need(approved==classify(root,approved["sourceSha256"]),"Approved source digest mismatch")
    need(git(root,"merge-base","--is-ancestor",BASE_COMMIT,"HEAD")==b"","Candidate not descended from pinned base")
def security(port,kit):
    for package,files in (("portable",port),("cloud",kit)):
        for n,b in files.items():
            need(safe(n) and not n.lower().endswith((".pdf",".ppf",".ppf.json",".fdx",".env",".mp4",".app.json","site-config.json")),"Private or unsupported member: "+n)
            if package=="cloud":
                need(not n.lower().endswith(("mcp.json",".openai/hosting.json")),"Hosted binding in public kit: "+n)
                need(not re.search(rb'(?:appgprj_|asdk_app_sites_|libfile_|oaiapp_)[a-f0-9]{32}',b),"Account binding in kit: "+n)
            need("the-third-bell-seed.json" not in n.lower(),"Private creator seed in preview")
def counts(port,kit,root):
    need(sum(n.endswith("/SKILL.md") for n in port if n.startswith("skills/"))==51,"Skill inventory drift")
    pre="skills/plotpickle-creative/data/"
    idx=jsondoc(port[pre+"curriculum-index.json"])
    need((idx["lessonCount"],idx["topicCount"],idx["sourceCount"])==(116,17,162),"Curriculum count drift")
    cat=jsondoc(port[pre+"educational-screenplay-inventory.v1.json"])
    need(cat["count"]==len(cat["files"])==340 and len({x["blob"] for x in cat["files"]})==339 and cat["revision"]=="1a21a338a9dd1c63c613cedc371da614a2ae8ecd","Catalogue drift")
    need(cat==jsondoc(read(root,"education/screenplay-inventory.v1.json")),"Catalogue source mismatch")
    actual=jsondoc(kit["runtime/educational-screenplay-inventory.mjs"].split(b"export default ",1)[1].rstrip().rstrip(b";"))
    need(actual==cat,"Catalogue host projection drift")
    p=kit["runtime/integrated-learn-lessons.mjs"]
    reports=projection_export(p,"OVERNIGHT_BENCHMARK_REPORTS")
    need(len(reports)==7 and sum(x["scoredDrafts"] for x in reports)==100,"Study benchmark drift")
    for report in reports:
        path="skills/plotpickle-creative/references/"+report["id"]+".md"
        need(report["markdown"]==port[path].decode(),"Study report projection mismatch")
    need(len(reports[-1]["studies"])==16,"Individual study inventory drift")
    for report in reports:
        for r in report.get("studies",[]):
            n="skills/plotpickle-creative/references/"+report["id"]+"-studies/"+r["id"]+".md"
            need(r["markdown"]==port[n].decode(),"Individual study projection mismatch")
    looks=jsondoc(port[pre+"cinematic-look-recipes.v1.json"])
    need(len(looks["recipes"])==13 and len(looks["filmResponses"])==10,"Look inventory drift")
def reconstruct(root,published,approved,locked=False,tested_source=None):
    verify_approved(root,approved)
    before_port,before_kit=base(root,published);port=dict(before_port);kit=dict(before_kit)
    portrait_path=NATIVE+"native-panel.mjs"
    old_panel=git(root,"show",BASE_COMMIT+":"+portrait_path)
    new_panel=read(root,portrait_path)
    imgs=lambda data:list(re.finditer(rb"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)",data))
    old_matches=[m for m in imgs(old_panel) if sha(base64.b64decode(m.group(2),validate=True))=="5dc3a884ad2f0db671b5bcfa94a0a307f60ab2ab2ec682d24e345fb6f92beee0"]
    new_matches=[m for m in imgs(new_panel) if sha(base64.b64decode(m.group(2),validate=True))=="5dc3a884ad2f0db671b5bcfa94a0a307f60ab2ab2ec682d24e345fb6f92beee0"]
    need(len(old_matches)==len(new_matches)==1 and old_matches[0].group(0)==new_matches[0].group(0),"Approved Elara portrait bytes changed")
    need([m.group(0) for m in imgs(old_panel)]==[m.group(0) for m in imgs(new_panel)],"Unexpected embedded image changes")

    prior_skills={n for n in port if n.startswith("skills/")}
    source_paths=set(approved["sourceSha256"]);new_skills={n for n in source_paths if n.startswith("skills/")}-prior_skills
    changed_native={n.decode() for n in git(root,"diff","--name-only","-z",BASE_COMMIT,"--",NATIVE).split(b"\0") if n}
    if not locked:
        changed_native|={n.decode() for n in git(root,"ls-files","--others","--exclude-standard","-z","--",NATIVE).split(b"\0") if n}
    changed_native={n for n in changed_native if n.endswith(".mjs") and not n.endswith(".test.mjs")}
    need(changed_native<={n for n in source_paths if n.startswith(NATIVE)},"Unapproved native runtime addition/change/removal")
    tracked={n.decode() for n in git(root,"ls-files","-z","--","skills").split(b"\0") if n}-SOURCE_ONLY
    if not locked:
        # Private stage accepts explicitly reviewed, not-yet-tracked additions.
        # A locked build demands the same set be committed and clean.
        untracked={n.decode() for n in git(root,"ls-files","--others","--exclude-standard","-z","--","skills").split(b"\0") if n}
        need(untracked<=new_skills,"Unreviewed untracked candidate skill")
        tracked |= untracked
    need(tracked==prior_skills|new_skills,"Unexpected, untracked or missing skill files")
    for n in tracked:
        raw=read(root,n)
        if n==LEDGER:continue
        need(n in source_paths or raw.replace(b"\r\n",b"\n")==before_port[n].replace(b"\r\n",b"\n"),"Unapproved skill delta "+n)
        port[n]=kit["skills-overlay/"+n]=raw if n in source_paths else before_port[n]
    prior=jsondoc(before_port[LEDGER])["releases"];ledger=jsondoc(read(root,LEDGER))
    need(len(prior)==143 and prior[-1]['recordDigest']=='2b302e8c726793dd4555d1f4ece242985775ec19b624dad0b9fe0ae83ee00ac6','Exact prior 143-record ledger differs')
    if locked:
        gate=runpy.run_path(str(root/"skills/plotpickle-release-lock/scripts/release_lock.py"));gate["validate"](ledger)
        need(ledger["releases"][:-1]==prior and len(ledger["releases"])==len(prior)+1,"Original ledger history changed")
        row=ledger["releases"][-1]
        need(row["version"]==VERSION and row["state"]=="LOCKED" and row["ownerReleaseApproval"] and row["deploymentVerified"] is False and row["checks"]=={"unit":True,"integration":True,"preservation":True},"Missing exact approved release lock")
        need(tested_source and re.fullmatch(r"[0-9a-f]{40}",tested_source) and tested_source in row["evidence"],"Exact tested commit not in lock")
        need(git(root,"merge-base","--is-ancestor",tested_source,"HEAD")==b"","Tested commit not ancestral")
        need(not git(root,"diff","--name-only","HEAD","--","skills","web-components/native-studio",*MANIFESTS,CLOUD_SETUP).strip() and not git(root,"ls-files","--others","--exclude-standard","--","skills","web-components/native-studio",*MANIFESTS,CLOUD_SETUP).strip(),"Build requires clean packaged source")
        need(all((root/n).is_file() for n in row["patternRefs"]),"Missing release pattern references")
    else:
        need(ledger["releases"]==prior,"Stage before adding release lock")
    port[LEDGER]=kit["skills-overlay/"+LEDGER]=read(root,LEDGER)
    for n in MANIFESTS:
        current=jsondoc(read(root,n));old=jsondoc(before_port[n])
        need(current==dict(old,version=VERSION),"Manifest fields other than version changed "+n)
        port[n]=read(root,n)
    for n,b in before_port.items():
        if n not in source_paths and n!=LEDGER:
            need(port[n]==b,"Unexpected portable member drift "+n)
        if n not in MANIFESTS|{"mcp.json"} and not n.startswith("skills/"):
            need(read(root,n).replace(b"\r\n",b"\n")==b.replace(b"\r\n",b"\n"),"Unapproved portable non-skill source delta "+n)
    for n in VERSION_TARGETS:
        need(BASE.encode() in kit[n],"Version anchor missing "+n)
        kit[n]=kit[n].replace(BASE.encode(),VERSION.encode())
    a=b"uri.replace('3.1.55','3.1.53')"
    kit["learn.test.mjs"]=exact_replace(kit["learn.test.mjs"],a,a+b",uri.replace('3.1.55','3.1.54')","legacy launcher alias test")
    for n in source_paths:
        if n.startswith(NATIVE):
            f=n[len(NATIVE):]
            need("/" not in f,"Unexpected native nested source")
            dest="runtime/"+f if f in ("release.mjs","integrated-learn-lessons.mjs") else "runtime/native/"+f
            need(dest in before_kit or dest in NEW_RUNTIME,"Unreviewed native runtime addition "+dest)
            if f=="production-native-worker.mjs":
                # Preserve exact portable cloud-host adaptations; no direct library import endpoints.
                raw_prior=git(root,"show",BASE_COMMIT+":"+n)
                def cloud_worker(v):
                    v=exact_replace(v,b"import {playbackImportRoute,playbackInventory,readPlaybackChunk} from './library-playback.mjs';",b"import {playbackInventory,readPlaybackChunk} from '../library-playback.mjs';","cloud playback adapter")
                    v=exact_replace(v,b"import {readLibraryReferences,libraryReferenceImport} from './library-references.mjs';",b"import {readLibraryReferences} from '../library-references.mjs';","cloud reference adapter")
                    return exact_replace(v,b"  if(url.pathname==='/studio/library-playback-import')return playbackImportRoute(request,env);if(url.pathname==='/studio/library-reference-import')return libraryReferenceImport(request,env);\n",b"","cloud direct imports excluded")
                need(cloud_worker(raw_prior).replace(b"\r\n",b"\n")==before_kit[dest].replace(b"\r\n",b"\n"),"Prior worker adaptation drift")
                kit[dest]=cloud_worker(read(root,n).replace(b"\r\n",b"\n"))
            else:
                kit[dest]=projected_native(f,read(root,n))
    # An unrelated native source drift may not be silently left behind.
    for n,b in before_kit.items():
        if n.startswith("runtime/native/") or n in ("runtime/release.mjs","runtime/integrated-learn-lessons.mjs"):
            src=NATIVE+n.split("/")[-1]
            if (root/src).is_file() and src not in source_paths:
                # Several 3.1.52 clean-host adaptations intentionally differ from
                # repo-native source. Preserve those exact bytes, and verify that
                # the authoritative Git source itself has not changed.
                need(read(root,src).replace(b"\r\n",b"\n")==git(root,"show",BASE_COMMIT+":"+src).replace(b"\r\n",b"\n"),"Unapproved native source delta "+src)
    # Compile the exact existing panel once; no changes to the native UI or source modules.
    with tempfile.TemporaryDirectory(prefix='pp355-panel-') as work:
        tmp=Path(work)
        for n,b in kit.items():
            if n.startswith('runtime/') and n!=PANEL_MODULE:
                f=tmp/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
        result=subprocess.check_output(['node',str(root/STARTUP_HELPER),str(tmp/'runtime'),str(tmp/PANEL_MODULE)])
        proof=jsondoc(result)
        need(proof['exactRoundTrip'] and proof['bytes']<=3400000,'Exact precomposed panel proof fails')
        kit[PANEL_MODULE]=(tmp/PANEL_MODULE).read_bytes()
    entry=kit['runtime/original-index.mjs']
    before=b"import nativePanel from './native/native-panel.mjs';\nimport {augmentNativePanel} from './native/wardrobe-native-overlay.mjs';\nimport {augmentIntegratedLearnPanel} from './native/integrated-learn-overlay.mjs';\nconst studio=createProductionNativeWorker(originalStudio,augmentIntegratedLearnPanel(augmentNativePanel(nativePanel)));"
    after=b"import nativePanel from './native/native-panel-preassembled.mjs';\nconst studio=createProductionNativeWorker(originalStudio,nativePanel);"
    need(after in entry and before not in entry,'Prior exact preassembled original entry differs')
    kit["README.md"]=read(root,CLOUD_SETUP)
    need(b"3.1.55" in kit["README.md"] and b"**Developer preview.**" in kit["README.md"] and
         b"independent account installation and cross-account isolation still need verification" in kit["README.md"] and
         b"Do not upload this ZIP" in kit["README.md"],"Cloud setup warning/version missing")
    previous=projection_export(before_kit["runtime/integrated-learn-lessons.mjs"],"OVERNIGHT_BENCHMARK_REPORTS")
    updated=projection_export(kit["runtime/integrated-learn-lessons.mjs"],"OVERNIGHT_BENCHMARK_REPORTS")
    need(updated==previous and len(updated)==7,"Original 100 individual and synthesis reports changed")
    composition=jsondoc(read(root,"skills/plotpickle-creative/data/composition-practice.v1.json"))
    actual=projection_export(kit["runtime/integrated-learn-lessons.mjs"],"CINEMATIC_LOOK_LABS")
    paragraphs=[v for sec in actual.values() for v in sec["paragraphs"] if v.startswith("PickleLens composition practice — ")]
    need(paragraphs==composition["paragraphs"],"Composition projection differs from canonical practice")
    need(kit['runtime/studio.mjs']==before_kit['runtime/studio.mjs'] and sha(kit['runtime/studio.mjs'])==PATCHED_ENGINE,'Prior exact scoped engine changed')
    need(port[JOIN_SCRIPT]==kit['skills-overlay/'+JOIN_SCRIPT] and sha(port[JOIN_SCRIPT])==JOIN_SHA,'Corrected joiner projection differs')
    for f in ('voice/workspace-voice-http.mjs','storyboard-verticals.mjs','storyboard-review-v7.mjs'):
        need(kit['runtime/'+f]==before_kit['runtime/'+f],"Prior Sound-only host behavior changed")
    need(len(updated[-1]["studies"])==16,"New original study inventory changed")
    need(b"STUDIO_RELEASE = '3.1.55'" in kit["runtime/release.mjs"],"Runtime release version mismatch")
    payload=kit['runtime/native/knowledge-data.mjs']
    need(payload==before_kit["runtime/native/knowledge-data.mjs"],"Base graph bytes changed")
    need(payload.startswith(b'export default ') and sha(payload[15:].rstrip()+b'\r\n')=='193b551ad8dd7d1842d36ca09cdfc32297ba6acb9416c6244fc6cae6dd2a1016','Shared graph provenance differs')
    need(not re.search(rb'libfile_|owner-private|chatgpt.com/library',payload,re.I),'Private evidence in graph')
    oldg=jsondoc(before_kit["runtime/native/knowledge-data.mjs"][15:].strip().rstrip(b";")); newg=jsondoc(payload[15:].strip().rstrip(b";"))
    nodes={n["id"]:n for n in newg["nodes"]}
    need(all(nodes.get(n["id"])==n for n in oldg["nodes"]) and {json.dumps(e,sort_keys=True) for e in oldg["edges"]}<={json.dumps(e,sort_keys=True) for e in newg["edges"]} and all(newg["sources"].get(n)==v for n,v in oldg["sources"].items()) and newg["books"]==oldg["books"],"Historical graph evidence drift")
    c=newg["coverage"];need((c["actual"]["study"],c["studyIndividual"],c["studySynthesisOnly"],c["conceptCoverage"]["study"])==(100,68,32,97),"Graph benchmark coverage drift")
    need((c["actual"]["lesson"],c["actual"]["topic"],c["actual"]["skill"],c["actual"]["concept"],len(newg["books"]))==(116,17,51,35,24),"Graph curriculum drift")
    scoreboard=projection_export(kit["runtime/native/screenplay-scoreboard-data.mjs"],"SCREENPLAY_SCOREBOARD")
    need(len(scoreboard)==100 and len({r["title"] for r in scoreboard})==100,"Scoreboard title count drift")
    need(all(set(r)=={"title","year","craft","craftSource","rtLink","grossLink","streamLink"} and isinstance(r["craft"],(int,float)) for r in scoreboard),"Scoreboard contains unapproved external metric data")
    prior_scores=projection_export(before_kit["runtime/native/screenplay-scoreboard-data.mjs"],"SCREENPLAY_SCOREBOARD")
    need(scoreboard==prior_scores,"Frozen craft or unknown reception drift")
    need(abs(sum(r["craft"] for r in scoreboard)/100-90.7655)<1e-10 and len({r["title"] for r in scoreboard})==100,"New scoreboard arithmetic drift")
    decision="skills/plotpickle-creative/references/behavioral-design-storytelling-reference.md"
    current=port[decision];prior=before_port[decision]
    need(current==prior and current==read(root,"docs/behavioral-design-storytelling-reference.md") and sha(current)=="80274c4492cadab80a1151eeed693214631443bf01da046f40a6ce5fef6ecb77","Exact #350 reference preserved")
    need(sha(current).encode() in kit["runtime/native/knowledge-retrieval.mjs"],"Runtime reference pin absent")
    ref="skills/plotpickle-creative/references/editorial-attention-reference.md"
    need(port[ref]==read(root,"docs/editorial-attention-reference.md") and sha(port[ref])=="c8799a63edc4791433ecb3a81a63705499f84bd9c1fb9d8299caf71ee6171971","Original #348 reference pin differs")
    need(sha(port[ref]).encode() in kit["runtime/native/knowledge-retrieval.mjs"],"Runtime optional reference pin absent")
    need(set(kit)-set(before_kit)==NEW_RUNTIME|{"skills-overlay/"+n for n in new_skills},"Unexpected new runtime or skill members")
    cinematic="skills/plotpickle-creative/references/action-lines-to-cinematic-decisions.md"
    need(new_skills=={cinematic} and port[cinematic]==git(root,"show","b8ba580d8b707bb42e3983871ba8db64ca3cf0ab:"+cinematic),"Exact canonical LF cinematic reference drift")
    need(sha(port[cinematic])=="9de91e5887ae82ed21570b8c1ca15148e10c7b63414c13818557429ea0e141ee" and sha(port[cinematic]).encode() in kit["runtime/native/knowledge-retrieval.mjs"],"Cinematic source proof absent")
    need(all(n.encode() in kit["runtime/native/separate-production-opening.mjs"] for n in ("studio_stage_separate_opening_chunk","studio_register_separate_opening_image","studio_lock_separate_opening_image","studio_plan_separate_opening_still","studio_read_separate_opening_chunk")),"Opening still tools missing")
    need(all(x.encode() in kit["runtime/native/separate-production-capacity.mjs"] for x in ("studio_preview_separate_capacity","studio_plan_separate_film_segments","studio_commit_separate_segment","studio_prepare_separate_film_join","studio_commit_separate_history")),"Separate capacity routes absent")
    need(not any("qa-host" in n or "qa251" in n or "production-source.test" in n for n in kit),"Private fixture exposed in release")
    need(b"studio_preview_separate_production_source" in kit["runtime/native/separate-production-source.mjs"] and b"studio_accept_separate_production_source" in kit["runtime/native/separate-production-source.mjs"],"Exact approved production source routes absent")
    need(b"qa_accept_separate_production" not in kit["runtime/native/production-native-worker.mjs"],"Private QA tools exposed")
    need(b"creative-board" in kit["runtime/native/separate-production-source.mjs"] and b"projectCreativeBoard" in kit["runtime/native/creative-board-325.mjs"],"Source board projection missing")
    need(b"studio_read_separate_audio_scope" in kit["runtime/native/separate-production-source.mjs"] and b"Source sound" in kit["runtime/native/editor-timeline.mjs"] and b"MAX_AUDIO=8*1024*1024" in kit["runtime/native/separate-production-capacity.mjs"],"Exact scoped sound UI missing")
    counts(port,kit,root);security(port,kit)
    runtime=sha("".join(sha(kit[n])+"  "+n[len("runtime/"):]+"\n" for n in sorted(kit) if n.startswith("runtime/")).encode())
    source_fp=sha("".join(sha(port[n])+"  "+n+"\n" for n in sorted(tracked-{LEDGER})).encode())
    panel_src=sha(read(root,NATIVE+"native-panel.mjs"));panel_kit=sha(kit["runtime/native/native-panel.mjs"])
    if locked:
        need(row["sourceFingerprint"]==source_fp and row["testedPanelSha256"]==panel_src,"Release-lock source/panel fingerprint differs")
    need(set(port)==set(before_port)|new_skills and set(kit)==set(before_kit)|{"skills-overlay/"+n for n in new_skills}|NEW_RUNTIME,"Archive membership drift")
    report={"baseAssets":PINNED,"sourceFingerprint":source_fp,"testedPanelSourceSha256":panel_src,"testedPanelSha256":panel_kit,
            "testedRuntimeSha256":runtime,"precomposedPanel":proof,"approvedInputsSha256":sha(dump(approved)),
            "changedPortableMembers":{n:sha(b) for n,b in port.items() if before_port.get(n)!=b},
            "changedCloudMembers":{n:sha(b) for n,b in kit.items() if before_kit.get(n)!=b},
            "counts":{"skills":51,"lessons":116,"topics":17,"sources":162,"records":340,"distinct":339,"studies":100},
            "publicationVerified":False,"deploymentVerified":False,"independentAccountVerified":False}
    if locked:report["lockedRecordDigest"]=row["recordDigest"]
    return port,kit,report
def write_zip(path,files):
    with ZipFile(path,"w") as z:
        for n,b in sorted(files.items()):
            info=ZipInfo(n);info.create_system=3;z.writestr(info,b,compress_type=ZIP_DEFLATED)
    need(unzip(path)==files,"ZIP round-trip failed "+path.name)
def stage(published,root,approved,out):
    port,kit,report=reconstruct(root,published,approved)
    need(not out.exists(),"Stage directory must be new")
    out.mkdir(parents=True)
    for n,b in kit.items():
        path=out/n;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b)
    # Isolated QA only. A public build still requires a separate locked record.
    target=out.parent/(out.name+"-candidate")
    target.mkdir(exist_ok=False)
    cloud=dict(kit)
    cloud["FILE-SHA256.json"]=dump({n:sha(b) for n,b in kit.items()})
    report["candidateOnly"]=True
    report["candidateAssets"]={}
    for n,files in [(PORT,port),(KIT,cloud)]:
        write_zip(target/n,files)
        digest=sha((target/n).read_bytes())
        report["candidateAssets"][n]=digest
        (target/(SUM_PORT if n==PORT else SUM_KIT)).write_bytes(f"{digest}  {n}\n".encode())
    (out/"private-stage-report.json").write_bytes(dump(report))
    print(json.dumps(report,indent=2))
def checked_stage(published,root,approved,tested_source,stage_report):
    port,kit,report=reconstruct(root,published,approved,True,tested_source)
    recorded=jsondoc(stage_report.read_bytes())
    for key in ("sourceFingerprint","testedPanelSourceSha256","testedPanelSha256","testedRuntimeSha256","precomposedPanel","approvedInputsSha256","counts"):
        need(recorded[key]==report[key],"Exact private QA reconstruction drift "+key)
    # Every previously staged changed member (besides the appended lock record) must still be byte-identical.
    for key in ("changedPortableMembers","changedCloudMembers"):
        a,b=recorded[key],report[key]
        exceptions={LEDGER,"skills-overlay/"+LEDGER}
        need({k:v for k,v in a.items() if k not in exceptions}=={k:v for k,v in b.items() if k not in exceptions},"Post-QA member drift "+key)
    kit["FILE-SHA256.json"]=dump({n:sha(b) for n,b in kit.items()})
    return port,kit,report
def build(published,root,approved,out,tested_source,stage_report):
    port,kit,report=checked_stage(published,root,approved,tested_source,stage_report)
    need(not out.exists(),"Build output directory must be new")
    out.mkdir(parents=True)
    write_zip(out/PORT,port);write_zip(out/KIT,kit)
    for n,s in ((PORT,SUM_PORT),(KIT,SUM_KIT)):
        (out/s).write_bytes(f"{sha((out/n).read_bytes())}  {n}\n".encode())
    report["assets"]={n:sha((out/n).read_bytes()) for n in (PORT,KIT,SUM_PORT,SUM_KIT)}
    report["memberFingerprints"]={n:sha("".join(sha(b)+"  "+p+"\n" for p,b in sorted(unzip(out/n).items())).encode()) for n in (PORT,KIT)}
    (out/"private-build-report.json").write_bytes(dump(report))
    print(json.dumps(report,indent=2))
def verify(published,root,approved,artifacts,tested_source,stage_report,preview_record=None,rebuild=False):
    port,kit,report=checked_stage(published,root,approved,tested_source,stage_report)
    need(unzip(artifacts/PORT)==port and unzip(artifacts/KIT)==kit,"Exact reconstructed ZIP members differ")
    assets={n:sha((artifacts/n).read_bytes()) for n in (PORT,KIT,SUM_PORT,SUM_KIT)}
    for n,s in ((PORT,SUM_PORT),(KIT,SUM_KIT)):
        need((artifacts/s).read_bytes()==f"{assets[n]}  {n}\n".encode(),"Checksum mismatch "+n)
    members={n:sha("".join(sha(b)+"  "+p+"\n" for p,b in sorted(unzip(artifacts/n).items())).encode()) for n in (PORT,KIT)}
    if preview_record is not None:
        r=jsondoc(preview_record.read_bytes())
        need(r["version"]==VERSION and r["tag"]=="v3.1.55-preview.1" and r["status"]=="approved"
             and r["ownerReleaseApproval"] is True and r["stable"]=="3.0.0" and r["scope"]=="hosted-studio-and-developer-preview"
             and r["deploymentVerified"] is False and r["independentAccountVerified"] is False and r["stableReleaseVerified"] is False
             and r["baseSha256"]==PINNED[OLD_KIT] and r["approvedRecordDigest"]==report["lockedRecordDigest"]
             and r["testedSource"]==tested_source and r["testedPanelSha256"]==report["testedPanelSha256"]
             and r["testedRuntimeSha256"]==report["testedRuntimeSha256"] and r["memberFingerprints"]==members,
             "Exact publication evidence differs from staged and locked candidate")
        if not rebuild:need(r["assets"]==assets,"Actual intended publication ZIP bytes differ")
    print(json.dumps(dict(report,assets=assets,memberFingerprints=members,packageVerified=True),indent=2))
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",type=Path,required=True);p.add_argument("--published",type=Path,required=True)
    group=p.add_mutually_exclusive_group(required=True)
    group.add_argument("--snapshot",type=Path,help="Explicit reviewed source path list, one path per line; prints digest allowlist")
    group.add_argument("--stage",type=Path);group.add_argument("--build",type=Path);group.add_argument("--verify",type=Path)
    p.add_argument("--approved",type=Path);p.add_argument("--tested-source");p.add_argument("--stage-report",type=Path);p.add_argument("--preview-record",type=Path);p.add_argument("--rebuild",action="store_true")
    a=p.parse_args();a.root=a.root.resolve()
    if a.snapshot:
        base(a.root,a.published)
        print(dump(classify(a.root,[s.strip() for s in a.snapshot.read_text().splitlines() if s.strip() and not s.lstrip().startswith("#")])).decode(),end="")
        return
    need(a.approved,"Require reviewed digest allowlist")
    approved=jsondoc(a.approved.read_bytes())
    if a.stage:stage(a.published,a.root,approved,a.stage)
    else:
        need(a.tested_source and a.stage_report,"Build requires exact tested source and private stage report")
        if a.build:build(a.published,a.root,approved,a.build,a.tested_source,a.stage_report)
        else:verify(a.published,a.root,approved,a.verify,a.tested_source,a.stage_report,a.preview_record,a.rebuild)
if __name__=="__main__":main()
