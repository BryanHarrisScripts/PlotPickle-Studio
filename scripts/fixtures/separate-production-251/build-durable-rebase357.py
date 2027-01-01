from pathlib import Path
from hashlib import sha256
import shutil,subprocess,sys
# Exact locked 3.1.57 Site runtime to new isolated candidate. Never modify input.
base,out=map(Path,sys.argv[1:3]);assert not out.exists()
src=Path(__file__).resolve().parents[3]/'web-components/native-studio'
assert sha256((base/'studio.mjs').read_bytes()).hexdigest()=='d19bdf35b377c6310e272f84dda9451c87ed258c574307019c5b56958779a93b'
assert sha256((base/'native/production-native-worker.mjs').read_bytes()).hexdigest()=='3a78032086609c265642b5b2b5f68015e7c4fac0f03b13ba10e0f231e1717cc5'
assert sha256((base/'native/native-panel-preassembled.mjs').read_bytes()).hexdigest()=='73f23cb4b3da98ecf52ac2cd97117d242fd428741fb05c3cab3d82a09b21424f'
runtime=out/'runtime';shutil.copytree(base,runtime);native=runtime/'native'
for f in ['first-image-draft.mjs','batch-proof-job.mjs','durable-engine-adapter.mjs','durable-opening-step.mjs','editor-timeline.mjs','isolated-workspace-panel.mjs','separate-opening-batch.mjs','separate-opening-surface.mjs','separate-production-capacity.mjs','separate-production-opening.mjs','separate-production-source.mjs']:
 (native/f).write_bytes((src/f).read_bytes())
p=runtime/'studio.mjs';data=p.read_bytes()
def replace(a,b):
 global data
 a,b=a.encode(),b.encode()
 if data.count(a)!=1:raise ValueError('Exact anchor mismatch '+str(a[:90]))
 data=data.replace(a,b,1)
# Extract only the audited prior exact transfer capabilities, preserve new engine.
transfer=Path(__file__).with_name('patch-transfer-perf-engine.py').read_text(encoding='utf-8')
d={}
# execute exact prior patch function against same verified new bytes after allowing only the new hash
exec(transfer.replace("if sha256(data).hexdigest() not in {","if sha256(data).hexdigest() not in {'d19bdf35b377c6310e272f84dda9451c87ed258c574307019c5b56958779a93b',"),d)
data=d['patch'](data)
replace("import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';","import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';\nimport {createDurableEngineAdapter} from './native/durable-engine-adapter.mjs';")
replace("export default {prepareSeparateStructuralRender:prepareRender,","export default {separateDurableBatch:createDurableEngineAdapter({readState,hashBytes,inspectCandidate,mediaKey,keyFor,catalogSnapshot,cloudScenePass,approvalStateView,exactWorkingCopyApproval,localPictureKind,localMotionKey,audioKey,audioLocked,inspectOriginalMp4,inspectAudio,withStudioWrite,catalogSaved,catalogId}),prepareSeparateStructuralRender:prepareRender,")
p.write_bytes(data);print('engine',sha256(data).hexdigest())
p=native/'production-native-worker.mjs';data=p.read_bytes()
# only add scoped capabilities to actual released worker, no obsolete route restoration
source=(src/'production-native-worker.mjs').read_text(encoding='utf-8')
a=source.index('      prepareStructural:state=>');b=source.index('      readOriginal:originalPin',a)
replace('      readOriginal:originalPin',source[a:b]+'      readOriginal:originalPin')
replace('PLOTPICKLE_SEPARATE_CAPACITY:true}),j=await r.json();','PLOTPICKLE_SEPARATE_CAPACITY:true,PLOTPICKLE_SEPARATE_BATCH:/^studio_(?:preview|begin|stage|commit)_image_batch$|^studio_image_batch_status$/.test(name)}),j=await r.json();')
p.write_bytes(data);print('worker',sha256(data).hexdigest())
p=native/'native-panel-preassembled.mjs';shutil.move(p,out/'locked-panel-original.mjs')
subprocess.run(['node',str(Path(__file__).with_name('precompose-native-panel.mjs')),str(runtime),str(p)],check=True)
print('Exact production entry candidate from locked 3.1.57',out)
