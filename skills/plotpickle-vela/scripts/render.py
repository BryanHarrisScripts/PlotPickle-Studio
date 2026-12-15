"""Render one source-pinned still as a private silent Vela preview."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from bootstrap import DEPS, engine, matches, sha

def run(*args, **kw):
    return subprocess.run([str(x) for x in args], check=True, timeout=150, **kw)

def load_job(path):
    if path.stat().st_size > 32768:
        raise ValueError("Job is too large.")
    job = json.loads(path.read_text())
    root = path.parent.resolve()
    if job["schema"] != "plotpickle.vela-job.v1":
        raise ValueError("Unsupported job schema.")
    ad = job["address"]
    for key, max_n in (("block",24),("miniBlock",4),("shot",25)):
        if type(ad[key]) is not int or not 1 <= ad[key] <= max_n:
            raise ValueError("Invalid shot address.")
    if not re.fullmatch(r"[A-Z0-9_]{1,32}", job["project"]):
        raise ValueError("Invalid project slug.")
    if not job["revision"] or not job["scene"] or not job["mustShow"] or not job["mustNotShow"]:
        raise ValueError("Missing screenplay or continuity context.")
    if not 1 <= len(job["prompt"]) <= 1600 or not job["beat"].strip():
        raise ValueError("Missing or oversized single-shot prompt.")
    if type(job["page"]) is not int or not 1 <= job["page"] <= 2000:
        raise ValueError("Invalid PDF page index.")
    if type(job["seed"]) is not int or not 0 <= job["seed"] <= 2**31-1:
        raise ValueError("Invalid seed.")
    if not 1 <= len(job["neighbors"]) <= 2 or not 1 <= len(job["references"]) <= 6:
        raise ValueError("Missing adjacent or approved reference images.")
    def file(spec, extensions, limit):
        name = spec["file"]
        if Path(name).name != name or chr(92) in name:
            raise ValueError("Use a filename directly in the private job directory.")
        p = root / name
        if p.is_symlink() or not p.is_file() or p.suffix.lower() not in extensions or p.stat().st_size > limit:
            raise ValueError(f"Missing or invalid job asset: {name}")
        if not re.fullmatch(r"[0-9a-f]{64}",spec["sha256"]) or sha(p) != spec["sha256"]:
            raise ValueError(f"Source digest mismatch: {name}")
        return p
    pdf=file(job["screenplay"], {".pdf"},100*1024**2)
    actual=run("pdftotext","-f",job["page"],"-l",job["page"],"-layout",pdf,"-",capture_output=True,text=True).stdout
    page=" ".join(actual.split())
    if any(" ".join(q.split()) not in page for q in (job["scene"],job["beat"])):
        raise ValueError("Pinned scene or passage absent from PDF page.")
    image=None
    for i,src in enumerate([job["still"], *job["neighbors"], *job["references"]]):
        p=file(src,{".png",".webp",".jpeg",".jpg"},20*1024**2)
        run("ffmpeg","-v","error","-xerror","-i",p,"-frames:v",1,"-f","null","-")
        if i==0: image=p
    return job,image

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("job",type=Path)
    parser.add_argument("--cache",type=Path)
    parser.add_argument("--out-dir",type=Path)
    parser.add_argument("--version",type=int,default=1)
    parser.add_argument("--verify-only",action="store_true")
    a=parser.parse_args()
    job,image=load_job(a.job)
    print("Verified screenplay, first frame and review references.",flush=True)
    if a.verify_only:
        return
    if not a.cache or not a.out_dir or not 1 <= a.version <= 999:
        parser.error("Render requires a cache, output directory and fresh take number.")
    cache=a.cache.resolve()
    for n,v in DEPS.items():
        if not matches(cache/n,v):
            raise ValueError(f"Missing or unverified engine component: {n}. Run bootstrap first.")
    binary=engine(cache)
    dest=a.out_dir.resolve()
    dest.mkdir(parents=True,exist_ok=True)
    ad=job["address"]
    out=dest/f"{job['project']}_B{ad['block']:02}_MB{ad['miniBlock']:02}_S{ad['shot']:02}_V{a.version:03}.mp4"
    if out.exists():
        raise ValueError("This take already exists. No overwrite.")
    with tempfile.TemporaryDirectory(prefix="vela-") as temp:
        root=Path(temp); frame=root/"first.png"; raw=root/"raw.avi"; mp4=root/"preview.mp4"
        run("ffmpeg","-v","error","-i",image,"-frames:v",1,"-vf","scale=384:224:force_original_aspect_ratio=decrease,pad=384:224:(ow-iw)/2:(oh-ih)/2",frame)
        run(binary, "-M","vid_gen","--diffusion-model",cache/"fastwan.gguf","--t5xxl",cache/"text.gguf",
            "--vae",cache/"vae.safetensors","--tae",cache/"taew2_2.safetensors","-i",frame,"-p",job["prompt"],
            "--sampling-method","lcm","--steps",3,"--cfg-scale",1,"--sigmas","1,0.757,0.522,0",
            "-W",384,"-H",224,"--video-frames",49,"--fps",16,"--mmap","--flash-attn","off,diffusion=on",
            "-t",min(8,os.cpu_count() or 1),"-s",job["seed"],"-o",raw)
        run("ffmpeg","-v","error","-i",raw,"-an","-vf","fps=24","-c:v","libx264","-crf",18,"-pix_fmt","yuv420p","-movflags","+faststart",mp4)
        run("ffmpeg","-v","error","-xerror","-i",mp4,"-f","null","-")
        probe=json.loads(run("ffprobe","-v","error","-show_streams","-of","json",mp4,capture_output=True,text=True).stdout)
        v=probe["streams"]
        if len(v)!=1 or (v[0]["width"],v[0]["height"],v[0]["avg_frame_rate"],int(v[0]["nb_frames"]))!=(384,224,"24/1",74):
            raise ValueError("Unexpected Vela preview media shape.")
        with mp4.open("rb") as src,out.open("xb") as dst:
            shutil.copyfileobj(src,dst)
    print(json.dumps({"state":"candidate_needs_visual_review","file":out.name,"sha256":sha(out),
                     "conditionedImage":job["still"]["sha256"],"audio":False}))
if __name__=="__main__":
    main()
