#!/usr/bin/env python3
"""Private 30-minute QA segmented join, bounded memory and scratch preflight.
No provider, project, approval or native PPF writes. Existing 3.0.16 join unchanged.
"""
import argparse
import hashlib
from fractions import Fraction
import json
import os
import pathlib
import shutil
import subprocess
import tempfile

MAX_FRAMES=43200
MAX_SEGMENT_BYTES=12*1024*1024
MAX_SEGMENT_FRAMES=2880
CHUNK=1024*1024

def require(ok,message):
    if not ok:raise ValueError(message)

def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for data in iter(lambda:f.read(CHUNK),b""):h.update(data)
    return h.hexdigest()

def run(args):
    return subprocess.run(args,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE).stdout

def probe(path):
    return json.loads(run(["ffprobe","-v","error","-show_streams","-of","json",str(path)]))["streams"]

def update_frame_digest(path,h):
    """Hash decoded frame identities in order, streaming stdout to bounded memory."""
    count=0
    with tempfile.TemporaryFile() as err:
        p=subprocess.Popen(["ffmpeg","-v","error","-xerror","-nostdin","-i",str(path),"-map","0:v:0","-f","framemd5","-"],stdout=subprocess.PIPE,stderr=err)
        try:
            for line in p.stdout:
                if line.startswith(b"#") or not line.strip():continue
                digest=line.rsplit(b",",1)[-1].strip()
                require(len(digest)==32,"Unexpected decoded frame hash")
                h.update(bytes.fromhex(digest.decode("ascii")));count+=1
            require(p.wait()==0,"Full picture decode failed")
        finally:
            p.stdout.close()
            if p.poll() is None:p.kill();p.wait()
    return count

def audio_raw(path,frames,write_to=None):
    """Read exact planned PCM extent and reject excess/unexpected sample count."""
    exact=frames*2000*4
    n=0
    with tempfile.TemporaryFile() as err:
        p=subprocess.Popen(["ffmpeg","-v","error","-xerror","-nostdin","-i",str(path),"-map","0:a:0","-ac","2","-ar","48000","-f","s16le","-"],stdout=subprocess.PIPE,stderr=err)
        try:
            for data in iter(lambda:p.stdout.read(CHUNK),b""):
                if write_to is not None and n<exact:write_to.write(data[:min(len(data),exact-n)])
                n+=len(data)
            require(p.wait()==0,"Full audio decode failed")
        finally:
            p.stdout.close()
            if p.poll() is None:p.kill();p.wait()
    require(n%4==0 and exact<=n<=exact+2048*4,"Decoded audio extent differs")
    return {"exactSamples":exact//4,"rawDecodedSamples":n//4,"trimmedPaddingSamples":(n-exact)//4}

def verify_presentation_timestamps(path,frames,audio):
    """Prove zero-origin 24fps presentation and exact audio origin/extent."""
    streams=probe(path);v=[s for s in streams if s["codec_type"]=="video"];a=[s for s in streams if s["codec_type"]=="audio"]
    require(len(v)==1 and v[0]["r_frame_rate"]=="24/1","Joined video stream differs")
    base=Fraction(v[0]["time_base"]);step=Fraction(1,24)/base
    require(step.denominator==1 and int(v[0]["start_pts"])==0 and int(v[0]["duration_ts"])==frames*step,"Joined video timestamp origin or extent differs")
    step=int(step)
    packets=json.loads(run(["ffprobe","-v","error","-select_streams","v:0","-show_packets","-show_entries","packet=pts,duration","-of","json",str(path)]))["packets"]
    require(len(packets)==frames and all(int(x["duration"])==step for x in packets) and sorted(int(x["pts"]) for x in packets)==list(range(0,frames*step,step)),"Joined video presentation timestamps differ")
    if audio:
        require(len(a)==1 and a[0]["time_base"]=="1/48000" and int(a[0]["start_pts"])==0 and int(a[0]["duration_ts"])==frames*2000,"Joined audio timestamp origin or extent differs")
    else:require(not a,"Silent joined output contains audio")
    return {"presentationTimestampsVerified":True,"videoStartPts":0,"videoTimeBase":str(base),"framePtsStep":step,"lastVideoPts":(frames-1)*step,"audioStartPts":0 if audio else None}

def validate_plan(plan):
    require(plan.get("schema")=="plotpickle.film-join-plan.v1" and plan.get("fps")==24 and type(plan.get("totalFrames")) is int and 1<=plan["totalFrames"]<=MAX_FRAMES,"Explicit private 30-minute QA plan required")
    require(plan.get("audio") in ("verified-audio-mix-48k","silent","silent-reference; unbound cues are markers"),"Unsupported audio plan")
    require(type(plan.get("width")) is int and type(plan.get("height")) is int and 0<plan["width"]<=3840 and 0<plan["height"]<=2160,"Bounded video format required")
    rows=plan["segments"];pos=0
    require(isinstance(rows,list) and 1<=len(rows)<=MAX_FRAMES,"Missing segment list")
    for i,r in enumerate(rows,1):
        require(r["index"]==i and r["startFrame"]==pos and type(r["frames"]) is int and 1<=r["frames"]<=MAX_SEGMENT_FRAMES and r["endFrameExclusive"]==pos+r["frames"] and type(r["bytes"]) is int and 0<r["bytes"]<=MAX_SEGMENT_BYTES and len(r["sha256"])==64,"Invalid segment identity or bound")
        pos+=r["frames"]
    require(pos==plan["totalFrames"],"Segment coverage differs")
    return rows

def join(plan,directory,output):
    rows=validate_plan(plan);total=plan["totalFrames"];audio=plan["audio"]=="verified-audio-mix-48k"
    require(output.parent.is_dir() and not output.exists() and not output.is_symlink(),"Choose new output in an existing directory")
    original_bytes=sum(r["bytes"] for r in rows)
    pcm_bytes=total*2000*4 if audio else 0
    audio_output_bytes=total*192000//(24*8) if audio else 0
    estimated_peak=pcm_bytes+original_bytes+audio_output_bytes+16*1024*1024
    free=shutil.disk_usage(output.parent).free
    require(free>=estimated_peak,"Insufficient local scratch for estimated private join; original segments preserved")
    with tempfile.TemporaryDirectory(prefix=".plotpickle-join-317-",dir=output.parent) as temp:
        work=pathlib.Path(temp);pcm=work/"audio.pcm";files=[];expected=hashlib.sha256();pos=0
        with pcm.open("wb") as raw:
            for i,r in enumerate(rows,1):
                f=directory/f"segment-{i:03d}.mp4"
                require(f.is_file() and not f.is_symlink() and f.stat().st_size==r["bytes"] and sha(f)==r["sha256"],f"Segment {i} original SHA/size changed")
                streams=probe(f);v=[s for s in streams if s["codec_type"]=="video"];a=[s for s in streams if s["codec_type"]=="audio"]
                require(len(v)==1 and v[0]["codec_name"]=="h264" and v[0]["width"]==plan["width"] and v[0]["height"]==plan["height"] and v[0]["r_frame_rate"]=="24/1","Segment format differs")
                require(update_frame_digest(f,expected)==r["frames"],"Segment decoded frame count differs")
                if audio:
                    require(len(a)==1 and a[0]["sample_rate"]=="48000" and a[0]["channels"]==2,"Expected exact stereo segment audio")
                    audio_raw(f,r["frames"],raw)
                else:require(not a,"Silent plan contains audio")
                pos+=r["frames"];files.append(f.resolve())
        require(pcm.stat().st_size==pcm_bytes and pos==total,"Exact PCM and picture extent differ")
        require(shutil.disk_usage(output.parent).free>=estimated_peak-pcm_bytes,"Insufficient remaining scratch before final join")
        listing=work/"concat.txt"
        listing.write_text("".join("file '"+str(f).replace("'","'\\''")+"'\n" for f in files),encoding="utf-8")
        draft=work/"joined.mp4"
        cmd=["ffmpeg","-v","error","-xerror","-nostdin","-y","-copyts","-f","concat","-safe","0","-i",str(listing)]
        if audio:cmd+=["-f","s16le","-ar","48000","-ac","2","-i",str(pcm),"-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","192k"]
        else:cmd+=["-map","0:v:0","-c:v","copy","-an"]
        run(cmd+["-movflags","+faststart",str(draft)])
        got=hashlib.sha256();require(update_frame_digest(draft,got)==total and got.digest()==expected.digest(),"Joined decoded frame order or count differs")
        evidence=audio_raw(draft,total) if audio else None
        timestamps=verify_presentation_timestamps(draft,total,audio)
        actual_peak=sum(x.stat().st_size for x in [pcm,listing,draft])
        with draft.open("rb+") as f:os.fsync(f.fileno())
        # Atomic no-clobber link in the selected output filesystem. No final file on failure.
        os.link(draft,output)
        require(sha(output)==sha(draft),"Final output readback differs")
        return {"schema":"plotpickle.film-join-receipt.v1","source":plan["source"],"segments":[{"index":r["index"],"sha256":r["sha256"],"frames":r["frames"]} for r in rows],"frames":total,"fps":24,"pictureFramesIdentical":True,**timestamps,"orderedDecodedFrameSha256":got.hexdigest(),"fullDecode":True,"decoder":"ffmpeg","audioSampleCountPerChannel":evidence["exactSamples"] if audio else 0,"audioDecodeEvidence":evidence,"width":plan["width"],"height":plan["height"],"sha256":sha(output),"bytes":output.stat().st_size,"editorialDraftOnly":True,"nativePpfModified":False,"measuredScratchFilesBytes":actual_peak,"estimatedScratchPeakBytes":estimated_peak,"availableBeforeBytes":free,"boundedFrameDigest":True,"qaMaxFrames":MAX_FRAMES}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("plan",type=pathlib.Path);p.add_argument("segments",type=pathlib.Path);p.add_argument("output",type=pathlib.Path);a=p.parse_args()
    print(json.dumps(join(json.loads(a.plan.read_text(encoding="utf-8-sig")),a.segments,a.output),indent=2))
