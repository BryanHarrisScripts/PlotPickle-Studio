from pathlib import Path
from hashlib import sha256
import shutil,subprocess,sys
# Build only in a NEW local directory. No source/QA/production mutation.
base,out=map(Path,sys.argv[1:3])
if out.exists():raise SystemExit('Output directory already exists')
src=Path(__file__).resolve().parents[3]/'web-components/native-studio'
r=base/'runtime'
assert sha256((r/'studio.mjs').read_bytes()).hexdigest()=='cf47c8c5fc22b45fd1c5aa86036e5efe36fc55cd7cabb5b7f06b17602649a0e3'
assert sha256((r/'native/production-native-worker.mjs').read_bytes()).hexdigest()=='5b1be1aafd9d695b3d45627f2730d08ed5b701b858afd0364782388c2c10b794'
shutil.copytree(base,out);runtime=out/'runtime';native=runtime/'native'
for f in ['first-image-draft.mjs','batch-proof-job.mjs','durable-engine-adapter.mjs','durable-opening-step.mjs','separate-opening-batch.mjs','separate-opening-surface.mjs','separate-production-source.mjs']:
 data=(src/f).read_bytes().replace(b'\r\n',b'\n')
 if f=='first-image-draft.mjs':data=data.rstrip(b'\n')+b'\n\n'
 # Reproduce exact byte layout tested on the Windows isolated runtime.
 (native/f).write_bytes(data.replace(b'\n',b'\r\n'))
subprocess.run([sys.executable,str(Path(__file__).with_name('patch-durable-engine.py')),str(runtime/'studio.mjs')],check=True)
p=native/'production-native-worker.mjs';data=p.read_bytes()
a=b"verifyCritical:(bucket,state)=>engine.verifySeparateCriticalSources(request,{BUCKET:bucket,PLOTPICKLE_SEPARATE_CAPACITY:true},state),"
b=a+b"\n      durableEngine:engine.separateDurableBatch? (isolated,outer,prefix,source)=>({stamp:()=>engine.separateDurableBatch.stamp(request,isolated),prepare:(...a)=>engine.separateDurableBatch.prepare(request,isolated,...a),versions:items=>engine.separateDurableBatch.versions(request,isolated,items),verify:(item,v)=>engine.separateDurableBatch.verify(request,isolated,item,v,outer,prefix,source),commit:(plan,ticket)=>engine.separateDurableBatch.commit(request,isolated,plan,ticket),registrationCatalogMatches:target=>engine.separateDurableBatch.registrationCatalogMatches(request,isolated,target)}):null,"
assert data.count(a)==1;p.write_bytes(data.replace(a,b))
p=native/'native-panel-preassembled.mjs';shutil.move(p,out/'prior-native-panel-preassembled.mjs')
subprocess.run(['node',str(Path(__file__).with_name('precompose-native-panel.mjs')),str(runtime),str(p)],check=True)
print('Exact production-entry private runtime generated',out)
