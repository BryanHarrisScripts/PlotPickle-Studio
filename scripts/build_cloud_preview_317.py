"""Build 3.0.17 developer preview from the immutable published 3.0.16 kit."""
import argparse, hashlib,json,re
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from verify_release_sync import ROOT,require,strictly_json,verify_zip
VERSION="3.0.17";TAG="v3.0.17-preview.1"
BASE_DIGEST="07cc887d9810250444089bc7ebf336a211b043dba1a4d3ac1bf7ba91f537d049"
PORTABLE="PlotPickle-Studio-3.0.17.zip";CLOUD="PlotPickle-Studio-3.0.17-cloud-install-kit-preview.zip";SUM="SHA256SUMS-cloud-install-kit-preview.txt"
PREVIEW=ROOT/"releases/3.0.17-preview";COMPONENTS=ROOT/"web-components/native-studio"
def sha(data):return hashlib.sha256(data).hexdigest()
def one(s,a,b):
    require(s.count(a)==1,"Unexpected base anchor: "+a);return s.replace(a,b)
def build(base,artifacts):
    require(sha(base.read_bytes())==BASE_DIGEST,"immutable 3.0.16 base changed")
    with ZipFile(base) as z:
        require(strictly_json(z.read("FILE-SHA256.json"))=={n:sha(z.read(n)) for n in z.namelist() if n!="FILE-SHA256.json"},"base manifest changed")
        files={n:z.read(n) for n in z.namelist() if n!="FILE-SHA256.json" and not n.startswith("skills-overlay/skills/")}
    verify_zip((artifacts/PORTABLE).read_bytes(),(artifacts/"SHA256SUMS.txt").read_bytes(),PORTABLE,VERSION)
    with ZipFile(artifacts/PORTABLE) as z:
        for n in z.namelist():
            if n.startswith("skills/"):
                require(z.read(n)==(ROOT/n).read_bytes(),"portable skill changed "+n);files["skills-overlay/"+n]=z.read(n)
    for n in ("native-registration.mjs","native-launch.mjs","native-panel.mjs","studio-design-overlay.mjs","storage-lifecycle.mjs","storage-checkpoint.mjs"):
        files["runtime/native/"+n]=(COMPONENTS/n).read_bytes()
    files["runtime/release.mjs"]=(COMPONENTS/"release.mjs").read_bytes()
    n="runtime/native/production-native-worker.mjs";s=files[n].decode()
    s=one(s,"import {projectNativeWorkspace} from './native-engine-projection.mjs';","import {projectNativeWorkspace} from './native-engine-projection.mjs';\nimport {summarizeNativeWorkspace} from './storage-lifecycle.mjs';\nimport {storageCheckpointTools,handleStorageCheckpoint} from './storage-checkpoint.mjs';")
    s=one(s,"const toolNames=new Set([exportTool.name,","const toolNames=new Set([...storageCheckpointTools.map(t=>t.name),exportTool.name,")
    s=one(s,"const args=p.arguments??{};","const args=p.arguments??{};\n    if(storageCheckpointTools.some(t=>t.name===p.name))return rpc(id,{content:[{type:'text',text:'Private source-pinned storage operation. No external archive receipt inferred.'}],structuredContent:await handleStorageCheckpoint({name:p.name,args,uid,bucket:env?.BUCKET,callOriginal})});")
    s=one(s,"j.result.tools.push(exportTool,","j.result.tools.push(...storageCheckpointTools,exportTool,")
    a="workspace.media=await playbackInventory(env?.BUCKET,uid,args,await readLibraryReferences(env?.BUCKET,uid,args));"
    s=one(s,a,a+"\n    try{workspace.storageSummary=summarizeNativeWorkspace(workspace)}catch{workspace.storageSummary=null}")
    files[n]=s.encode()
    for n in ("runtime/clean-worker.mjs","runtime/native/production-native-worker.mjs","intake.test.mjs","learn.test.mjs","private-export-host.test.mjs"):
        files[n]=files[n].replace(b"3.0.16",b"3.0.17")
    files["learn.test.mjs"]=files["learn.test.mjs"].replace(b"uri.replace('3.0.17','3.0.15')",b"uri.replace('3.0.17','3.0.15'),uri.replace('3.0.17','3.0.16')")
    files["README.md"]=(PREVIEW/"cloud-setup.md").read_bytes()
    for n,data in files.items():
        require(not re.search(rb"(?:appgprj_[a-f0-9]{32}|asdk_app_sites_[a-f0-9]{32}|libfile_[a-f0-9]{32}|oaiapp_[a-f0-9]{32,}|plotpickle-studio-300\.avairis)",data),"bound identity in "+n)
    files["FILE-SHA256.json"]=(json.dumps({n:sha(v) for n,v in files.items()},indent=2,sort_keys=True)+"\n").encode()
    output=artifacts/CLOUD
    with ZipFile(output,"w") as z:
        for n in sorted(files):
            entry=ZipInfo(n);entry.create_system=3;z.writestr(entry,files[n],compress_type=ZIP_DEFLATED)
    (artifacts/SUM).write_bytes((sha(output.read_bytes())+"  "+CLOUD+"\n").encode())
    return output
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--base",type=Path,required=True);p.add_argument("--artifacts",type=Path,default=ROOT/"dist");a=p.parse_args();print(build(a.base,a.artifacts))
