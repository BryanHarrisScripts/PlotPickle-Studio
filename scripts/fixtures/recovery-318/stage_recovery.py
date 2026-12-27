"""Build the private recovery candidate in an empty directory from the pinned, unmodified clean kit."""
import argparse
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
UI = HERE.parents[2] / "web-components/native-studio"
sys.path.insert(0, str(HERE.parent / "storage-317"))
from optimize_batch_stage import apply as optimize_batch, exact

QA_INDEX = "4028cf137fc5082e850d7bd190e9f7a2453d98bbb950794b5598da6eea3b070d"
# The final 3.0.17 public kit differs from the pinned QA base only by its
# append-only release ledger. Require the exact final manifest for release staging.
PUBLISHED_INDEX = "cad98570e9a37f982dc00782975880c88c3d7cd70eca310564191b5a401da8fc"


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def host(s):
    s = exact(s, "function applyAudioAction(next,current,action,now){",
              "function applyAudioAction(next,current,action,now,sceneClipId){")
    s = exact(s, "const c={id:crypto.randomUUID(),label:String(action.label||a.label)",
              "const c={id:sceneClipId??crypto.randomUUID(),label:String(action.label||a.label)")
    s = exact(s, " await readStoredImage(request,env,shot);\n return {projectId:state.project.id",
              " if(!env[STRUCTURAL])await readStoredImage(request,env,shot);\n return {projectId:state.project.id")
    s = exact(s, "async function verifyFilmPicture(request,env,state){",
              """async function verifyFilmPicture(request,env,state){
 const trusted=env[STRUCTURAL]?null:await recovery.trusted(request,env,state);""")
    s = exact(s, "if(await verifiedBlockCandidate(request,env,state,s[0])!=='verified-working-copy')",
              """if(env[STRUCTURAL]?!exactWorkingCopyApproval(state,s[0]):
     trusted?!trusted.verifiedWorkingCopies.includes(s[0].workingCopyId):
     await verifiedBlockCandidate(request,env,state,s[0])!=='verified-working-copy')""")
    # The picker is a structural review. The authorized journal proves actual originals
    # in bounded calls. A legacy direct append still performs the original byte checks.
    start, end = s.index("async function continueFilm("), s.index("async function cloudScenePass(")
    a = s[start:end]
    a = exact(a, " const prior=await verifyFilmPicture(request,env,state);",
              """ if(!write){await hashSceneSource(state,args);env={...env,[STRUCTURAL]:true};}
 const prior=await verifyFilmPicture(request,env,state);""")
    a = exact(a, "if(!write)return {source,candidates,", "if(!write)return {source,candidates,originalsVerificationPending:true,")
    s = s[:start] + """async function hashSceneSource(s,a){
 if(typeof s.sourceDocument!=='string'||await hashBytes(new TextEncoder().encode(s.sourceDocument))!==a.ppfSha256)throw Error('Original PPF differs');
}
""" + a + s[end:]
    start = s.index("async function cloudScenePass(")
    end = s.index("\n}", start) + 2
    a = s[start:end]
    expr = re.search(r" const plan=(\{projectId:args\.projectId,.*\});", a).group(1)
    a = exact(a, " const plan=" + expr + ";", " const plan=normalizeScene(args);")
    a = "const normalizeScene=args=>(" + expr + ");\n" + exact(
        a, "async function cloudScenePass(request,env,args,write=false){",
        """async function cloudScenePass(request,env,args,write=false,draft=null){
 // Internal structural preview only. No client argument can request this mode.
 if(draft)env={...env,[STRUCTURAL]:true};""")
    a = exact(a, "const {state,etag}=await readState(request,env);",
              "const {state,etag}=draft?.base??await readState(request,env);")
    a = exact(a, "now=new Date().toISOString()", "now=draft?.at??new Date().toISOString()")
    a = exact(a, "const read=await readAudio(request,env,{audioAssetId:a.id});if(!read.readbackVerified)",
              "const read=draft?{locked:audioLocked(state,a)}:await readAudio(request,env,{audioAssetId:a.id});if(!draft&&!read.readbackVerified)")
    a = exact(a, "gainDb:x.gainDb},now);", "gainDb:x.gainDb},now,draft?.ids[audioRows.length]);")
    a = exact(a, "if(!write)return {source,fingerprint,pictures:selected,", "const preview={source,fingerprint,pictures:selected,")
    a = exact(a, " next.revision++;next.updatedAt=now;",
              " if(!draft&&!write)return preview;\n next.revision++;next.updatedAt=now;")
    a = exact(a, " const saved=await env.BUCKET.put(keyFor(request),JSON.stringify(next),",
              " if(draft)return {preview,next:approvalStateView(next),plan};\n const saved=await env.BUCKET.put(keyFor(request),JSON.stringify(next),")
    s = s[:start] + a + s[end:]
    s = exact(s, """ if(shot.origin==='studio-working-copy')await verifyStudioShotLock(request,env,state,{shot:shot.shot,ppfSha256:state.project.ppfSha256,mediaSha256:shot.sha256});
 const label=String(args.label""",
              """ if(shot.origin==='studio-working-copy'){
  // Preparation creates an unapproved candidate. Lock/attach still require exact creator-locked media.
  const r=state.reviews['image:'+shot.shot];
  if(r?.flag||['Flagged','Revision requested','Needs review'].includes(r?.status)||
     (r?.locked&&!exactWorkingCopyApproval(state,shot)))throw Error('Review this image before preparing sound');
  await verifyStudioShotBytes(request,env,state,shot.shot,args.ppfSha256,shot.sha256);
 }
 const label=String(args.label""")
    s = exact(s, "if(verifyOriginals)await verifyBlockPictureLocks(request,env,state);",
              "if(verifyOriginals||state.lastCloudScenePass?.resume)await verifyBlockPictureLocks(request,env,state);")
    s = exact(s, "old.operation!=='studio_delete_system_records'&&state.systemRecords",
              """STUDIO_TOOLS.some(t=>t.name===old.operation&&t.annotations?.readOnlyHint===false)&&
     !recovery.has(old.operation)&&!['studio_commit_cloud_scene_pass','studio_delete_system_records'].includes(old.operation)&&state.systemRecords""")
    s = exact(s, "const activeStudioTools=env=>", """import {createSceneSave} from './native/scene-save.mjs';
import {decodeBase64} from './native/scene-media.mjs';
const STRUCTURAL=Symbol('internal-preview-only');
const recovery=createSceneSave({properties:STUDIO_TOOLS.find(t=>t.name==='studio_preview_cloud_scene_pass').inputSchema.properties,
 readState,keyFor,lockKey,threshold:STUDIO_WRITE_RECOVERY_AGE_MS,hashBytes,mediaKey,audioKey,exactWorkingCopyApproval,
 audioAsset,audioLocked,inspectAudio,normalize:normalizeScene,compose:(request,env,args,draft)=>cloudScenePass(request,env,args,false,draft)});
STUDIO_TOOLS.push(...recovery.tools);
const activeStudioTools=env=>""")
    s = exact(s, " if(definition.annotations.readOnlyHint===false)return withStudioWrite(",
              " if(recovery.has(name))return recovery.call(name,args,request,env);\n if(definition.annotations.readOnlyHint===false)return withStudioWrite(")
    # Avoid turning decoded base64 into an array of millions of temporary strings.
    first, last = s.index("async function readStoredImage"), s.index("const STUDIO_WRITE_RECOVERY_AGE_MS")
    region = s[first:last]
    for value in ["base64", "media.dataUrl.split(',')[1]", "args.base64", "saved.base64", "stored.base64", "read.base64", "check.base64"]:
        region = region.replace("Uint8Array.from(atob("+value+"),c=>c.charCodeAt(0))", "decodeBase64("+value+")")
    return s[:first] + region + s[last:]


def stage(base, dest, *, published=False):
    index = base / "FILE-SHA256.json"
    if sha(index) != (PUBLISHED_INDEX if published else QA_INDEX):
        raise ValueError("Wrong clean base")
    files = json.loads(index.read_bytes())
    if len(files) != 480 or any(sha(base / k) != v for k, v in files.items()):
        raise ValueError("Clean kit differs")
    if dest.exists() and any(dest.iterdir()):
        raise ValueError("Use an empty private scratch folder")
    for k in files:
        (dest / k).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(base / k, dest / k)
    shutil.copyfile(index, dest / "BASE-317-FILE-SHA256.json")
    runtime = dest / "runtime"
    for script in ["join_film_segments.py", "test_join_film_segments.py"]:
        shutil.copyfile(UI.parents[1] / "skills/plotpickle-editor/scripts" / script, dest / script)
    optimize_batch(runtime)
    first = runtime / "native/first-image-draft.mjs"
    a = first.read_text(encoding="utf8")
    a = exact(a, "const outcomes=await Promise.allSettled([...groups.values()].map(async group=>{",
              """const maxBytes=args.items.reduce((n,i)=>n+i.base64.length,0);
  const work=maxBytes>6*1024*1024?[args.items]:[...groups.values()];
  const outcomes=await Promise.allSettled(work.map(async group=>{""")
    a = exact(a, 'readbackVerified:true,etag:saved.obj.etag};', 'readbackVerified:true,etag:saved.obj.etag,version:saved.obj.version??null};')
    a = exact(a, 'return o?.etag??null', 'return o?{etag:o.etag,version:o.version??null}:null')
    a = exact(a, 'if(await proof!==rec.etag)', 'const current=await proof;if(!current||current.etag!==rec.etag||(rec.version&&rec.version!==current.version))')
    first.write_bytes(a.encode())
    core = runtime / "studio.mjs"
    core.write_bytes(host(core.read_text(encoding="utf8")).encode())
    for module in ["scene-media.mjs", "scene-save.mjs", "continue-film-overlay.mjs", "studio-design-overlay.mjs"]:
        (runtime / "native" / module).write_bytes((UI / module).read_bytes().replace(b"\r\n", b"\n"))
    native = runtime / "native/production-native-worker.mjs"
    target = native.read_text(encoding="utf8")
    template = (UI / native.name).read_text(encoding="utf8")
    # Keep the clean kit's read-only Library bindings and retired routes intact.
    x, y = "    const verifiedWorkingCopies=new Set();", "     const image=await callOriginal('studio_get_image'"
    native.write_bytes((target[:target.index(x)] + template[template.index(x):template.index(y, template.index(x))] +
                        target[target.index(y, target.index(x)):]).encode())
    print("Verified all 480 files. Private recovery host", sha(core))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("kit", type=Path)
    p.add_argument("dest", type=Path)
    p.add_argument("--published-base", action="store_true", help="Require exact final public 3.0.17 manifest; no publication")
    a = p.parse_args()
    stage(a.kit, a.dest, published=a.published_base)
