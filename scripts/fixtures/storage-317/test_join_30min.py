import hashlib,json,pathlib,subprocess,sys,tempfile,os,time
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[3]/"skills"/"plotpickle-editor"/"scripts"))
from join_film_segments_317 import join,validate_plan
with tempfile.TemporaryDirectory(prefix="plotpickle-317-30min-fixture-") as t:
    p=pathlib.Path(t);rows=[];start=0
    # Three different exact synthetic H.264 originals repeated by hash; silence only.
    for j,c in enumerate(["red","blue","green"],1):
        f=p/f"fixture-{j}.mp4"
        subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i",f"color=c={c}:size=160x90:rate=24","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t","75","-c:v","libx264","-pix_fmt","yuv420p","-threads","2","-c:a","aac","-movflags","+faststart",str(f)],check=True)
    for i in range(1,25):
        f=p/f"segment-{i:03d}.mp4";os.link(p/f"fixture-{(i-1)%3+1}.mp4",f)
        rows.append({"index":i,"startFrame":start,"endFrameExclusive":start+1800,"frames":1800,"bytes":f.stat().st_size,"sha256":hashlib.sha256(f.read_bytes()).hexdigest()});start+=1800
    plan={"schema":"plotpickle.film-join-plan.v1","fps":24,"totalFrames":43200,"width":160,"height":90,"audio":"verified-audio-mix-48k","source":{"projectId":"synthetic-30min-only"},"segments":rows}
    began=time.monotonic();receipt=join(plan,p,p/"30min.mp4")
    assert receipt["frames"]==43200 and receipt["pictureFramesIdentical"] and receipt["audioSampleCountPerChannel"]==86400000 and receipt["fullDecode"]
    receipt["elapsedSeconds"]=round(time.monotonic()-began,2);receipt["uniqueSegmentOriginals"]=len({r["sha256"] for r in rows})
    print(json.dumps({k:v for k,v in receipt.items() if k!="segments"},indent=2))
    try:join(plan,p,p/"30min.mp4");raise AssertionError("overwrote prior output")
    except ValueError:pass
    try:validate_plan({**plan,"totalFrames":43201});raise AssertionError("unapproved bound")
    except ValueError:pass
    old=rows[0]["sha256"];rows[0]["sha256"]="0"*64
    try:join(plan,p,p/"wrong.mp4");raise AssertionError("accepted bad source")
    except ValueError:assert not (p/"wrong.mp4").exists()
