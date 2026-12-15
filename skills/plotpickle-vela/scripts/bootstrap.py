"""Provision pinned public dependencies; no project inputs or remote inference."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile
import urllib.request
import zipfile

DEPS = json.loads(Path(__file__).with_name("deps.json").read_text())

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def matches(path, spec):
    return path.is_file() and not path.is_symlink() and path.stat().st_size == spec["size"] and sha(path) == spec["sha"]

def ranges(url, part, total):
    # Parallel bounded range reads avoid a long stalled single transfer.
    step = 128 * 1024**2
    def get(segment):
        a, b = segment
        for attempt in range(3):
            try:
                req = urllib.request.Request(url + "?download=true", headers={"Range": f"bytes={a}-{b}"})
                with urllib.request.urlopen(req, timeout=30) as response:
                    if response.status != 206 or response.headers.get("Content-Range") != f"bytes {a}-{b}/{total}":
                        raise ValueError("Upstream did not return the expected byte range.")
                    i = a
                    while i <= b:
                        data = response.read(min(1024**2, b-i+1))
                        if not data or os.pwrite(fd, data, i) != len(data):
                            raise IOError("Incomplete block transfer.")
                        i += len(data)
                return
            except (OSError, ValueError):
                if attempt == 2:
                    raise
    fd = os.open(part, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o600)
    try:
        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(get, ((a, min(a+step-1, total-1)) for a in range(0, total, step))))
    finally:
        os.close(fd)

def download(cache, name):
    spec = DEPS[name]
    path = cache / name
    if matches(path, spec):
        print(name, "already verified", flush=True)
        return
    temp = path.with_suffix(path.suffix + ".part")
    try:
        if spec["size"] > 1024**3:
            ranges(spec["url"], temp, spec["size"])
        else:
            with urllib.request.urlopen(spec["url"], timeout=40) as r, temp.open("xb") as f:
                shutil.copyfileobj(r, f, 1024**2)
        if not matches(temp, spec):
            raise ValueError(f"Package mismatch: {name}")
        temp.replace(path)
        print(name, "verified", flush=True)
    finally:
        temp.unlink(missing_ok=True)

def engine(cache):
    # Read executables from the verified official archive, not a mutable PATH.
    directory = cache / "engine"
    directory.mkdir(exist_ok=True)
    if directory.is_symlink():
        raise ValueError("Engine path must not be a symlink.")
    with zipfile.ZipFile(cache / "engine.zip") as z:
        for item in z.infolist():
            if not (item.filename == "sd-cli" or item.filename.startswith("lib")):
                continue
            if "/" in item.filename or chr(92) in item.filename or item.is_dir():
                raise ValueError("Unexpected engine archive layout.")
            out = directory / item.filename
            with tempfile.NamedTemporaryFile(dir=directory, delete=False) as f:
                with z.open(item) as data:
                    shutil.copyfileobj(data, f)
                p = Path(f.name)
            p.chmod(0o700)
            p.replace(out)
    binary = directory / "sd-cli"
    result = subprocess.run([str(binary), "--version"], check=True, capture_output=True, text=True, timeout=15)
    if "c48ce01" not in result.stdout + result.stderr:
        raise ValueError("Unexpected Vela CPU engine revision.")
    return binary

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache", type=Path, required=True)
    a = p.parse_args()
    if platform.system() != "Linux" or platform.machine() != "x86_64":
        p.error("Vela requires a private Linux x86_64 cloud executor.")
    if not all(shutil.which(x) for x in ("ffmpeg", "ffprobe", "pdftotext")):
        p.error("Vela requires FFmpeg, FFprobe and Poppler.")
    cache = a.cache.resolve()
    cache.mkdir(parents=True, exist_ok=True)
    if not cache.stat().st_uid == os.getuid():
        p.error("Vela needs a cache owned by this cloud account.")
    # A concurrent installation must not write to this same cache.
    import fcntl
    with (cache / ".install.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        missing = sum(v["size"] for n,v in DEPS.items() if not (cache/n).is_file() or (cache/n).stat().st_size != v["size"])
        if shutil.disk_usage(cache).free < missing + 400*1024**2:
            p.error("Not enough free disk space for the pinned Vela engine.")
        # The larger files subdivide their own requests; keep this queue small.
        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(lambda name: download(cache,name), DEPS))
        print("Ready:", engine(cache).name, flush=True)

if __name__ == "__main__":
    main()
