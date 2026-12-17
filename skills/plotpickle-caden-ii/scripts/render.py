#!/usr/bin/env python3
"""Render one private Caden II table read; never mutate the source."""
import argparse, json, os, tempfile, wave
from pathlib import Path

VOICES = ("Eleanor", "Martha", "Serena", "Iris", "Grace", "Edith", "Diana", "Otis", "Vincent", "Max", "Danny")
RATE = 24000
SCHEMA = "plotpickle.caden-ii.v1"

def load_job(path):
    if path.stat().st_size > 65536:
        raise ValueError("Job exceeds 64 KiB")
    job = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(job, dict) or set(job) != {"schema", "cast", "cues"} or job["schema"] != SCHEMA:
        raise ValueError("Invalid Caden II job")
    cast, cues = job["cast"], job["cues"]
    if (not isinstance(cast, dict) or not 2 <= len(cast) <= len(VOICES)
        or any(not s or s != s.strip() or len(s) > 80 for s in cast)
        or any(not isinstance(v, str) or v not in VOICES for v in cast.values())
        or len(set(cast.values())) != len(cast)):
        raise ValueError("Use distinct supported English voices for each cast member")
    if not isinstance(cues, list) or not 2 <= len(cues) <= 60:
        raise ValueError("Supply 2–60 cues for one selected scene")
    speakers = set()
    for c in cues:
        if (not isinstance(c, dict) or set(c) != {"speaker", "text"}
            or not isinstance(c["speaker"], str) or c["speaker"] not in cast
            or not isinstance(c["text"], str) or not 1 <= len(c["text"].strip()) <= 320):
            raise ValueError("Every cue needs a cast speaker and up to 320 characters")
        speakers.add(c["speaker"])
    if len(speakers) < 2 or sum(len(c["text"]) for c in cues) > 6800:
        raise ValueError("Supply at least two speaking roles and at most 6,800 characters")
    return cast, cues

def assemble(cast, cues, synth, target):
    import numpy as np
    target = Path(target)
    if target.suffix.lower() != ".wav" or target.exists() or target.is_symlink():
        raise ValueError("Choose a new .wav file")
    tmp = tempfile.NamedTemporaryFile(dir=target.parent, delete=False)
    tmp.close()
    try:
        frames, receipts = 0, []
        with wave.open(tmp.name, "wb") as w:
            w.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            for index, c in enumerate(cues):
                name = c["speaker"]
                voice = cast[name]
                samples = np.asarray(synth(c["text"], voice), dtype=np.float32).reshape(-1)
                if (not RATE//10 <= samples.size <= 45*RATE
                    or not np.isfinite(samples).all()
                    or float(np.max(np.abs(samples))) < 0.005):
                    raise RuntimeError(f"Line {index + 1} returned invalid audio")
                pcm = (np.clip(samples, -.98, .98) * 32767).astype("<i2")
                start = frames
                frames += samples.size
                receipts.append({"cue":index+1,"voice":voice,"startFrame":start,"endFrame":frames})
                w.writeframesraw(pcm.tobytes())
                if index+1 != len(cues):
                    w.writeframesraw(bytes(2*(RATE//3)))
                    frames += RATE//3
        with wave.open(tmp.name, "rb") as w:
            if w.getparams()[:4] != (1, 2, RATE, frames) or len(w.readframes(frames)) != 2*frames:
                raise RuntimeError("WAV readback failed")
        os.link(tmp.name, target)
        return {"cues":receipts,"sampleRate":RATE,"frames":frames}
    finally:
        os.unlink(tmp.name)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("job", type=Path)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--model", type=Path, required=True)
    args = ap.parse_args()
    if args.job.resolve() == args.out.resolve():
        raise ValueError("Output cannot be the job")
    cast, cues = load_job(args.job)
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    from kittenml import KittenTTS2Tiny
    if not args.model.is_dir():
        raise ValueError("Select the verified local model snapshot")
    kit = KittenTTS2Tiny(str(args.model), device="cpu", threads=2, weights="int8")
    result = assemble(cast, cues, lambda t,v:kit.generate(t,voice=v,language="en"), args.out)
    print(json.dumps(result))

if __name__ == "__main__":
    main()
