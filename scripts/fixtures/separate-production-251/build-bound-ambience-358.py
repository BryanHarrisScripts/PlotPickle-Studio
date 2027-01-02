"""Copy exact locked 3.1.58 runtime into isolated directory; never mutate release inputs."""
from pathlib import Path
from hashlib import sha256
import sys,shutil
src=Path(__file__).resolve().parents[3]/'web-components/native-studio'
base,out=map(Path,sys.argv[1:]);assert not out.exists()
engine=base/'studio.mjs'
assert sha256(engine.read_bytes()).hexdigest() in {'9df03d0f15160062292f2b98a8e1d9e4f8d7d13ee982d7111440fec85bff3a5e','4a27f3f14e4a705c3fff7ad5bfc8f490e2708b8eddd977b5da595b93fe393267'}
shutil.copytree(base,out/'runtime'); r=out/'runtime';p=r/'studio.mjs'
b=p.read_bytes();a=b'lockedStillRevisionInternal(name,request,env,args,{readState,hashBytes,mediaKey,keyFor})';assert b.count(a)==1
p.write_bytes(b.replace(a,b'lockedStillRevisionInternal(name,request,env,args,{readState,hashBytes,mediaKey,keyFor,audioKey,inspectAudio,approvalStateView})'))
for f in ['bound-ambience-revision.mjs','locked-still-revision-engine.mjs','separate-still-revision.mjs','separate-production-opening.mjs']:
 (r/'native'/f).write_bytes((src/f).read_bytes())
for f in [p,*[r/'native'/n for n in ['bound-ambience-revision.mjs','locked-still-revision-engine.mjs','separate-still-revision.mjs','separate-production-opening.mjs']]]:
 print(f.name,sha256(f.read_bytes()).hexdigest())
