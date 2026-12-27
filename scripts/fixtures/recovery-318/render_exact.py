"""Offline QA only. Verify the worker cut, render exact intervals, probe & fully decode.
Only accepts the pinned generated fixture. No real clips, external services, or user data.
"""
import argparse
import array
import hashlib
import json
from pathlib import Path
import re
import subprocess
import time
import wave

PLAN = "bda44af8e00f5eca21b04d4e1ad3636cb937744c672d6bb4e4ce4f2c399d8f10"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate(root, capture):
    assert sha(root / "plan.json") == PLAN
    f = json.loads((root / "plan.json").read_bytes())
    r = json.loads(capture.read_bytes())
    plan = r["plan"]
    assert all(plan[k] == v for k, v in f["pin"].items())
    assert plan["totalFrames"] == 12600 and plan["fps"] == 24 and len(plan["tracks"]) == 6
    pic = plan["tracks"]["video"]
    sound = sorted([(name, x) for name, track in plan["tracks"].items() if name != "video" for x in track],
                   key=lambda x: x[1]["startFrame"])
    assert len(pic) == 113 and len(sound) == 38
    for clip, original in zip(pic, f["images"]):
        x = original["row"]
        assert sha(root / original["file"]) == x["sha256"] == clip["sha256"]
        assert clip["sourceShot"] == dict(block=x["block"], miniBlock=x["miniBlock"], shot=original["engineShot"], localShot=x["shot"])
        assert clip["enabled"] and clip["sourceInFrame"] == 0
        assert all(clip[k] == original[k] for k in ["startFrame", "durationFrames"])
    for (name, clip), original in zip(sound, f["audio"]):
        assert name == original["lane"] and clip["sourceShot"]["shot"] == original["engineShot"]
        assert sha(root / original["file"]) == original["sha256"] == clip["sha256"]
        assert not clip["muted"] and clip["gainDb"] == 0 and clip["sourceInFrame"] == 0
        assert all(clip[k] == original[k] for k in ["startFrame", "durationFrames"])
    return f


def render(f, root, out, index):
    t = time.perf_counter()
    base = out / f"segment-{index:03d}"
    begin = (index - 1) * 1800
    end = begin + 1800
    cuts = []
    text = ["ffconcat version 1.0"]
    for p in f["images"]:
        a, b = max(begin, p["startFrame"]), min(end, p["startFrame"] + p["durationFrames"])
        if b <= a:
            continue
        path = (root / p["file"]).resolve().as_posix().replace("'", "'\\''")
        text.extend([f"file '{path}'", "option framerate 24", f"duration {(b - a)/24:.9f}"])
        cuts.append(a-begin)
    text.extend([f"file '{path}'", "option framerate 24"])
    listing = base.with_suffix(".ffconcat")
    listing.write_text("\n".join(text)+"\n", encoding="utf-8", newline="\n")
    pcm = array.array("h", [0]) * (1800 * 2000)
    cues = []
    for i, a in enumerate(f["audio"]):
        start, stop = max(begin, a["startFrame"]), min(end, a["startFrame"]+a["durationFrames"])
        if start >= stop:
            continue
        with wave.open(str(root / a["file"]), "rb") as w:
            assert (w.getframerate(), w.getsampwidth(), w.getnchannels()) == (48000, 2, 1)
            assert w.getnframes() == a["durationFrames"] * 2000
            w.setpos((start-a["startFrame"]) * 2000)
            samples = array.array("h", w.readframes((stop-start) * 2000))
        u, v = (start-begin)*2000, (stop-begin)*2000
        assert len(samples) == v-u and not any(pcm[u:v])
        pcm[u:v] = samples
        cues.append(i+1)
    wav = base.with_suffix(".wav")
    with wave.open(str(wav), "wb") as w:
        w.setparams((2, 2, 48000, 0, "NONE", ""))
        raw = array.array("h", [0]) * (len(pcm)*2)
        raw[::2] = pcm
        raw[1::2] = pcm
        w.writeframes(raw)
    mp4 = base.with_suffix(".mp4")
    # The intentionally random imagery is a load fixture, never a visual quality target.
    cmd = ["ffmpeg", "-nostdin", "-n", "-hide_banner", "-nostats", "-f", "concat", "-safe", "0",
           "-i", str(listing), "-i", str(wav), "-vf",
           "showinfo,scale=1920:1080:flags=bicubic,format=yuv420p,setsar=1,fps=24",
           "-t", "75", "-c:v", "libx264", "-threads", "4", "-preset", "veryfast", "-bf", "0",
           "-g", "240", "-sc_threshold", "0", "-b:v", "65k", "-maxrate", "120k", "-bufsize", "140k",
           "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "128k", "-movflags", "+faststart", str(mp4)]
    if not mp4.exists():
        log = subprocess.run(cmd, capture_output=True)
        base.with_suffix(".txt").write_bytes(log.stderr)
        log.check_returncode()
    report = base.with_suffix(".txt").read_text(encoding="utf-8", errors="replace")
    pts = [int(s) for s in re.findall(r"\bpts:\s*(\d+)\s+pts_time:", report)]
    assert pts == cuts+[1800], (pts, cuts)
    video, audio = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(mp4)]))["streams"]
    assert (video["codec_name"], video["width"], video["height"], video["r_frame_rate"], int(video["nb_frames"])) == ("h264", 1920, 1080, "24/1", 1800)
    assert (audio["codec_name"], audio["channels"], int(audio["sample_rate"]), float(audio["duration"])) == ("aac", 2, 48000, 75)
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-threads", "4", "-i", str(mp4),
                    "-map", "0:v", "-map", "0:a", "-f", "null", "-"], check=True)
    assert mp4.stat().st_size <= 12*1024**2
    item = dict(index=index, name=mp4.name, sha256=sha(mp4), bytes=mp4.stat().st_size,
                frames=1800, pictureStarts=cuts, cueNumbers=cues, pcm=sha(wav),
                nonzeroMonoSamples=sum(x != 0 for x in pcm), decoder="ffmpeg")
    print(index, item["bytes"], "bytes", round(time.perf_counter()-t, 2), "seconds", flush=True)
    return item


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("root", type=Path)
    p.add_argument("capture", type=Path)
    p.add_argument("dest", type=Path)
    args = p.parse_args()
    fixture = validate(args.root, args.capture)
    args.dest.mkdir(exist_ok=True, parents=True)
    rows = [render(fixture, args.root, args.dest, i) for i in range(1, 8)]
    assert sum(x["nonzeroMonoSamples"] for x in rows) == 38
    (args.dest / "segments.json").write_text(json.dumps(rows, indent=2)+"\n", encoding="utf-8")
