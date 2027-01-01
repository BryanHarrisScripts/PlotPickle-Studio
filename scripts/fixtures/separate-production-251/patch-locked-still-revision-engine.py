"""Patch only exact released 3.1.55 Site or locked cloud-kit engine. Fail closed on other versions."""
import hashlib,sys
from pathlib import Path
BASES={'7a271e735a96add277fe501aa4eaed46468ed361adad0dcd36c5c843130b35ef','9c7e8ce1246ab7a2f2cc441a0023e13c8301b9a35c8f2f48e8d41a7f2f12da81'}
def patch(raw):
    assert hashlib.sha256(raw).hexdigest() in BASES,'Exact released 3.1.55 engine required'
    s=raw.decode()
    def one(old,new):
        nonlocal s
        assert s.count(old)==1,old
        s=s.replace(old,new)
    one("import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';","import {FIRST_IMAGES_TOOLS,firstImageDraftCall,verifyWorkingCopyRecord} from './native/first-image-draft.mjs';\nimport {LOCKED_STILL_REVISION_INTERNAL_TOOLS,lockedStillRevisionInternal} from './native/locked-still-revision-engine.mjs';")
    one("env.PLOTPICKLE_SEPARATE_CAPACITY===true?[LOCAL_MOTION_TOOL]:[]","env.PLOTPICKLE_SEPARATE_CAPACITY===true?[LOCAL_MOTION_TOOL,...LOCKED_STILL_REVISION_INTERNAL_TOOLS]:[]")
    one(" if(name===LOCAL_MOTION_TOOL.name&&env.PLOTPICKLE_SEPARATE_CAPACITY===true)return placeLocalMotion(request,env,args);"," if(name===LOCAL_MOTION_TOOL.name&&env.PLOTPICKLE_SEPARATE_CAPACITY===true)return placeLocalMotion(request,env,args);\n if(env.PLOTPICKLE_SEPARATE_CAPACITY===true&&LOCKED_STILL_REVISION_INTERNAL_TOOLS.some(t=>t.name===name))return lockedStillRevisionInternal(name,request,env,args,{readState,hashBytes,mediaKey,keyFor});")
    one(" if(action.operation==='undo'&&String(current.history.at(-1)?.operation).startsWith('source-motion-'))throw Error('Use explicit same-frame motion restore; picture inventory preserved');"," if(action.operation==='undo'&&String(current.history.at(-1)?.operation).startsWith('source-motion-'))throw Error('Use explicit same-frame motion restore; picture inventory preserved');\n if(action.operation==='undo'&&String(current.history.at(-1)?.operation).startsWith('source-still-revision-'))throw Error('Use explicit exact historical still restore; picture inventory preserved');")
    return s.encode()
if __name__=='__main__':
    src=Path(sys.argv[1]);dst=Path(sys.argv[2]);assert src.resolve()!=dst.resolve()
    value=patch(src.read_bytes());dst.write_bytes(value);print(hashlib.sha256(value).hexdigest())