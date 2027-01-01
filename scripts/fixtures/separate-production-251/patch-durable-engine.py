from pathlib import Path
from hashlib import sha256
import sys
p=Path(sys.argv[1]);data=p.read_bytes()
if sha256(data).hexdigest()!='cf47c8c5fc22b45fd1c5aa86036e5efe36fc55cd7cabb5b7f06b17602649a0e3':raise ValueError('Requires exact rebased 3.1.55 batch engine')
def replace(a,b):
 global data
 if data.count(a.encode())!=1:raise ValueError('Exact engine anchor differs: '+a[:75])
 data=data.replace(a.encode(),b.encode(),1)
replace("import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';","import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';\nimport {createDurableEngineAdapter} from './native/durable-engine-adapter.mjs';")
replace("export default {prepareSeparateStructuralRender:prepareRender,","export default {separateDurableBatch:createDurableEngineAdapter({readState,hashBytes,inspectCandidate,mediaKey,keyFor,catalogSnapshot,cloudScenePass,approvalStateView,exactWorkingCopyApproval,localPictureKind,localMotionKey,audioKey,audioLocked,inspectOriginalMp4,inspectAudio,withStudioWrite,catalogSaved,catalogId}),prepareSeparateStructuralRender:prepareRender,")
p.write_bytes(data)
print(sha256(data).hexdigest())
