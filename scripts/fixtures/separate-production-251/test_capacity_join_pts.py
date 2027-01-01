"""Fictional two-segment regression for zero-origin copy-only 317 join."""
import hashlib,json,pathlib,subprocess,sys,tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[3]/"skills"/"plotpickle-editor"/"scripts"))
from join_film_segments_317 import join
for audio in (True,False):
    with tempfile.TemporaryDirectory() as directory:
        p=pathlib.Path(directory);rows=[];start=0
        for i,n in enumerate((48,72),1):
            f=p/f"segment-{i:03d}.mp4"
            cmd=["ffmpeg","-v","error","-y","-f","lavfi","-i",f"color=c={'red' if i==1 else 'blue'}:size=320x180:rate=24"]
            if audio:cmd+=["-f","lavfi","-i","anullsrc=r=48000:cl=stereo"]
            cmd+=["-t",str(n/24),"-c:v","libx264","-pix_fmt","yuv420p","-threads","2"]
            if audio:cmd+=["-c:a","aac"]
            subprocess.run(cmd+[str(f)],check=True)
            rows.append({"index":i,"startFrame":start,"endFrameExclusive":start+n,"frames":n,"bytes":f.stat().st_size,"sha256":hashlib.sha256(f.read_bytes()).hexdigest()});start+=n
        plan={"schema":"plotpickle.film-join-plan.v1","fps":24,"totalFrames":120,"width":320,"height":180,"audio":"verified-audio-mix-48k" if audio else "silent","source":{"projectId":"fictional-timestamp-proof"},"segments":rows}
        r=join(plan,p,p/"exact.mp4")
        assert r["presentationTimestampsVerified"] and r["pictureFramesIdentical"] and r["videoStartPts"]==0 and r["frames"]==120
        assert r["lastVideoPts"]==119*r["framePtsStep"] and r["audioStartPts"]==(0 if audio else None)
        assert r["audioSampleCountPerChannel"]==(240000 if audio else 0)
        assert hashlib.sha256((p/"exact.mp4").read_bytes()).hexdigest()==r["sha256"]
        original=rows[0]["sha256"];rows[0]["sha256"]="0"*64
        try:join(plan,p,p/"bad.mp4");raise AssertionError("Wrong original allowed")
        except ValueError:pass
        assert not (p/"bad.mp4").exists();rows[0]["sha256"]=original
        try:join(plan,p,p/"exact.mp4");raise AssertionError("Overwrite allowed")
        except ValueError:pass
        print("PASS",plan["audio"],"zero PTS, ordered frame identity, exact sample extent, unchanged originals")
