"""Render actual two 15s segments around one source-pinned motion/audio boundary."""
import json,os,subprocess,hashlib,sys
from pathlib import Path
root=Path(os.environ['PP351_MOTION_RUNTIME']);repo=Path(os.environ['PP351_MOTION_REPO']);originals=Path(os.environ['PP351_FICTIONAL_ORIGINALS']);plan=json.loads((root/'fictional-short-straddle-plan.json').read_text())['plan'];movie=root/'fictional-motion-straddle.mp4';out=root/'rendered-straddle';out.mkdir(exist_ok=False)
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
motion=h(movie)
assert plan['totalFrames']==43200 and len(plan['segments'])==120
for seg in plan['segments'][4:6]:
 inputs=[]
 for c in seg['plan']['tracks']['video']:
  path=movie if c['sha256']==motion else originals/(c['sha256']+'.png')
  assert h(path)==c['sha256'];inputs.append({'clipId':c['id'],'path':str(path)})
 audio=[]
 for a in seg['plan'].get('audioAssets',[]):
  path=originals/(a['sha256']+'.wav');assert h(path)==a['sha256'];audio.append({'audioAssetId':a['id'],'path':str(path)})
 dest=out/('segment-%03d.mp4'%seg['index'])
 req={'segment':seg,'parentFingerprint':plan['source']['fingerprint'],'inputs':inputs,'audioInputs':audio,'output':str(dest)}
 r=json.loads(subprocess.check_output(['node',str(repo/'skills/plotpickle-editor/scripts/render-segment-317.mjs')],input=json.dumps(req).encode()))
 assert r['decodeEvidence']['fullDecode'] and r['frames']==360 and r['decodeEvidence']['mixedAudio'] and h(dest)==r['sha256']
 print('PASS actual motion/audio segment',seg['index'],r['frames'],r['sha256'],flush=True)
def frame(p,index):
 return subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(p),'-vf','select=eq(n\\,%d),scale=64:36,format=gray'%index,'-frames:v','1','-f','rawvideo','-'])
def mse(a,b):return sum((x-y)**2 for x,y in zip(a,b))/len(a)
for path,index,expected in [(out/'segment-005.mp4',359,143),(out/'segment-006.mp4',0,144)]:
 a=frame(path,index);source=frame(movie,expected);assert len(a)==len(source)==64*36
 match=mse(a,source);adj=[mse(a,frame(movie,i)) for i in [expected-1,expected+1,0,383]]
 assert match<min(adj), (expected,match,adj)
 print('PASS actual rendered decoded boundary frame',expected,'matched expected motion original rather than adjacent frames',match,adj,flush=True)