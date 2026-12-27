import hashlib,json,tempfile,subprocess,pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from join_film_segments import join
with tempfile.TemporaryDirectory() as t:
 p=pathlib.Path(t);rows=[];start=0
 for i,n in enumerate([1800]*7,1):
  f=p/f'segment-{i:03d}.mp4'
  subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','color=c='+('red' if i==1 else 'blue')+':size=320x180:rate=24','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t',str(n/24),'-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-movflags','+faststart',str(f)],check=True)
  rows.append({'index':i,'startFrame':start,'endFrameExclusive':start+n,'frames':n,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()});start+=n
 plan={'schema':'plotpickle.film-join-plan.v1','fps':24,'totalFrames':12600,'width':320,'height':180,'audio':'verified-audio-mix-48k','source':{'projectId':'synthetic-test'},'segments':rows}
 r=join(plan,p,p/'full.mp4');assert r['presentationTimestampsVerified'] is True;assert r['frames']==12600 and r['pictureFramesIdentical'] is True and r['audioSampleCountPerChannel']==25200000
 print(json.dumps(r,indent=2))
 original=rows[0]['sha256'];rows[0]['sha256']='0'*64
 try:join(plan,p,p/'bad.mp4');raise AssertionError('wrong hash permitted')
 except ValueError:pass
 rows[0]['sha256']=original
 try:join(plan,p,p/'full.mp4');raise AssertionError('overwrite permitted')
 except ValueError:pass
