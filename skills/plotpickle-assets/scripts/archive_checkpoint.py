#!/usr/bin/env python3
"""Owner-selected private archive relay. No network, login, external service or story writes.

Feed a Studio checkpoint receipt JSON, then exact range response JSON files obtained
through authenticated Studio. Chunks are independently verified, durably committed
without overwriting, and can be resumed. A final receipt means only the selected
archive is verified, not Studio restore or a complete project export.
"""
import argparse
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

MAX_CHUNK = 262144
SHA = re.compile(r"^[0-9a-f]{64}$")
EXT = {"image/png": "png", "image/webp": "webp", "audio/wav": "wav", "audio/mpeg": "mp3", "application/json": "json"}

def require(condition, message):
    if not condition:
        raise ValueError(message)

def canonical(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode("utf-8")

def digest(data):
    return hashlib.sha256(data).hexdigest()

def hash_file(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(MAX_CHUNK), b""):
            h.update(chunk)
    return h.hexdigest()

def safe(path):
    # Never point a managed file or directory through a symlink.
    require(not path.is_symlink() and not (hasattr(os.path, "isjunction") and os.path.isjunction(path)), "Archive path is a link")
    return path

def make_dir(path):
    safe(path)
    path.mkdir(exist_ok=True)
    require(path.is_dir() and not path.is_symlink(), "Archive path is not a private directory")
    return path

def atomic_publish(path, produce):
    """Atomic same-filesystem no-clobber commit. Hardlink support required;
    fail closed on filesystems without it; do not silently overwrite."""
    safe(path)
    fd, filename = tempfile.mkstemp(prefix=".partial-", dir=path.parent)
    tmp = Path(filename)
    try:
        with os.fdopen(fd, "wb") as out:
            produce(out)
            out.flush()
            os.fsync(out.fileno())
        try:
            os.link(tmp, path)
        except FileExistsError:
            require(safe(path).is_file() and hash_file(path) == hash_file(tmp), "Conflicting existing archive record")
        # fsync directory on systems supporting it.
        if os.name != "nt":
            dfd = os.open(path.parent, os.O_RDONLY)
            try:
                os.fsync(dfd)
            finally:
                os.close(dfd)
    finally:
        # Only the exclusive scratch file created by this function is removed.
        tmp.unlink(missing_ok=True)

def read_json(path):
    return json.loads(safe(path).read_text(encoding="utf-8-sig"))

class Archive:
    def __init__(self, root, checkpoint):
        require(checkpoint.get("checkpointStored") is True and checkpoint.get("readbackVerified") is True, "Saved Studio checkpoint receipt required")
        m = checkpoint["manifest"]
        self.id = checkpoint["checkpointId"]
        require(SHA.fullmatch(self.id) and digest(canonical(m)) == self.id and m["schema"] == "plotpickle.storage-checkpoint.v1", "Checkpoint fingerprint differs")
        require(m.get("destination") == "my-computer" and m.get("status") == "metadata-only-not-archived", "Unsupported checkpoint")
        self.manifest, self.files = m, {}
        for f in m["files"]:
            sha, size, mime, name = (f["sha256"], f["bytes"], f["mime"], f["name"])
            require(SHA.fullmatch(sha) and type(size) is int and size > 0 and mime in EXT, "Unsafe file record")
            require(name == ("source.ppf.json" if mime == "application/json" else sha + "." + EXT[mime]), "Unexpected file name")
            require(sha not in self.files, "Duplicate exact file")
            self.files[sha] = f
        require(sum(f["bytes"] for f in self.files.values()) == m["expectedBytes"] and m["pin"]["ppfSha256"] in self.files and self.files[m["pin"]["ppfSha256"]]["name"] == "source.ppf.json", "Manifest byte totals differ")
        # Explicit root must already exist; never auto-select a desktop or shared folder.
        require(root.is_absolute() and safe(root).is_dir(), "Choose an existing absolute archive directory")
        self.root = make_dir(root / ("PlotPickle-checkpoint-" + self.id))
        self.chunks = make_dir(self.root / ".chunks")
        self.output = make_dir(self.root / "originals")
        manifest_file = self.root / "checkpoint.json"
        serialized = canonical(checkpoint)
        atomic_publish(manifest_file, lambda out: out.write(serialized))
        require(read_json(manifest_file) == checkpoint, "Checkpoint readback differs")

    def ingest(self, range_response):
        r = range_response
        require(r.get("checkpointId") == self.id and r.get("sourceBytesVerified") is True and r.get("destinationVerified") is False, "Range receipt not from exact checkpoint")
        f = self.files.get(r.get("fileSha256"))
        require(f and r.get("totalBytes") == f["bytes"] and r.get("mime") == f["mime"], "Range file identity differs")
        offset, length = r.get("offset"), r.get("length")
        # Fixed canonical 256 KiB ranges make repeats and resume deterministic.
        require(type(offset) is int and 0 <= offset < f["bytes"] and offset % MAX_CHUNK == 0 and type(length) is int and length == min(MAX_CHUNK, f["bytes"] - offset), "Range must use exact canonical chunk boundary")
        require(isinstance(r.get("base64"), str) and len(r["base64"]) <= 4 * ((length + 2) // 3), "Oversized base64")
        content = base64.b64decode(r["base64"], validate=True)
        require(len(content) == length and digest(content) == r.get("chunkSha256"), "Range checksum differs")
        folder = make_dir(self.chunks / f["sha256"])
        path = folder / ("%012d.chunk" % offset)
        if path.exists():
            require(safe(path).is_file() and path.stat().st_size == length and hash_file(path) == r["chunkSha256"], "Existing chunk differs")
        else:
            atomic_publish(path, lambda out: out.write(content))
        require(path.stat().st_size == length and hash_file(path) == r["chunkSha256"], "Destination range readback differs")
        receipt = {"checkpointId": self.id, "fileSha256": f["sha256"], "offset": offset, "length": length, "chunkSha256": r["chunkSha256"], "localChunkVerified": True}
        proof = folder / ("%012d.json" % offset)
        atomic_publish(proof, lambda out: out.write(canonical(receipt)))
        require(read_json(proof) == receipt, "Destination chunk receipt differs")
        return receipt

    def status(self):
        missing, verified_files, staged = [], 0, 0
        for sha, f in self.files.items():
            output = safe(self.output / f["name"])
            if output.exists():
                require(output.is_file() and output.stat().st_size == f["bytes"] and hash_file(output) == sha, "Existing original differs")
                verified_files += 1
                continue
            folder = safe(self.chunks / sha)
            for offset in range(0, f["bytes"], MAX_CHUNK):
                n = min(MAX_CHUNK, f["bytes"] - offset)
                p = safe(folder / ("%012d.chunk" % offset))
                proof_path = safe(folder / ("%012d.json" % offset))
                if p.exists() and proof_path.exists():
                    r = read_json(proof_path)
                    require(p.is_file() and p.stat().st_size == n and r.get("checkpointId") == self.id and r.get("fileSha256") == sha and r.get("offset") == offset and r.get("length") == n and r.get("localChunkVerified") is True and hash_file(p) == r.get("chunkSha256"), "Staged chunk or receipt differs")
                    staged += n
                else:
                    missing.append({"checkpointId": self.id, "fileSha256": sha, "offset": offset, "length": n})
        free = shutil.disk_usage(self.root).free
        # All staged chunks are retained until explicit cleanup; reserve all unfinished final originals.
        assembly_reserve = sum(f["bytes"] for f in self.files.values() if not (self.output / f["name"]).exists())
        remaining = sum(r["length"] for r in missing)
        return {"checkpointId": self.id, "verifiedFiles": verified_files, "expectedFiles": len(self.files), "stagedBytes": staged, "missing": missing, "remainingBytes": remaining, "availableBytesMeasured": free, "assemblyReserveBytes": assembly_reserve, "estimatedPeakAdditionalBytes": remaining + assembly_reserve, "status": "paused-insufficient-space" if free < remaining + assembly_reserve else "ready-for-resume", "externalArchiveVerified": False}

    def finalize(self, ffmpeg=None):
        state = self.status()
        require(not state["missing"], "Archive incomplete; resume missing ranges")
        require(state["status"] != "paused-insufficient-space", "Insufficient local space; leave all staged originals untouched")
        for sha, f in self.files.items():
            output = safe(self.output / f["name"])
            if not output.exists():
                folder = safe(self.chunks / sha)
                def produce(out):
                    h = hashlib.sha256()
                    for offset in range(0, f["bytes"], MAX_CHUNK):
                        data = safe(folder / ("%012d.chunk" % offset)).read_bytes()
                        require(len(data) == min(MAX_CHUNK, f["bytes"] - offset), "Staged chunk length changed")
                        h.update(data)
                        out.write(data)
                    require(h.hexdigest() == sha, "Full original checksum differs; no final file published")
                atomic_publish(output, produce)
            require(output.stat().st_size == f["bytes"] and hash_file(output) == sha, "Final original readback differs")
        source = read_json(self.output / "source.ppf.json")
        p = self.manifest["pin"]
        require(source["id"] == p["projectId"] and source["revision"] == p["sourceRevision"], "Source identity differs")
        decoder = ffmpeg or shutil.which("ffmpeg")
        media = [f for f in self.files.values() if f["mime"] != "application/json"]
        if media:
            require(decoder, "FFmpeg unavailable; selected bytes preserved but full media decode not verified")
            for f in media:
                proc = subprocess.run([decoder, "-v", "error", "-xerror", "-nostdin", "-i", str(self.output / f["name"]), "-f", "null", "-"], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, check=False)
                require(proc.returncode == 0, "Full local media decode failed; selected bytes preserved")
        receipt = {"schema": "plotpickle.selected-archive-receipt.v1", "checkpointId": self.id, "sourcePin": p, "files": list(self.files.values()), "verifiedBytes": self.manifest["expectedBytes"], "allSelectedBytesVerified": True, "allSelectedMediaFullDecodeVerified": True, "timelineMetadataVerified": True, "nativeRestoreVerified": False, "missingPlacements": self.manifest["missingPlacements"], "scope": self.manifest["scope"]}
        output = self.root / "archive-receipt.json"
        atomic_publish(output, lambda out: out.write(canonical(receipt)))
        require(read_json(output) == receipt, "Archive receipt readback differs")
        return receipt


    def restore_preview(self):
        # Read back all approved selected bytes; provide a reviewable plan only.
        receipt = read_json(self.root / "archive-receipt.json")
        require(receipt.get("checkpointId") == self.id and receipt.get("files") == list(self.files.values()) and receipt.get("allSelectedBytesVerified") is True and receipt.get("allSelectedMediaFullDecodeVerified") is True, "Verified archive receipt required")
        for sha, f in self.files.items():
            path = safe(self.output / f["name"])
            require(path.is_file() and path.stat().st_size == f["bytes"] and hash_file(path) == sha, "Archive original missing or changed")
        source = read_json(self.output / "source.ppf.json")
        pin = self.manifest["pin"]
        require(source["id"] == pin["projectId"] and source["revision"] == pin["sourceRevision"] and receipt.get("sourcePin")==pin, "Archive source identity differs")
        return {"schema":"plotpickle.restore-preview.v1","checkpointId":self.id,"sourcePin":pin,"sourceFile":"originals/source.ppf.json","assets":self.manifest["assets"],"timeline":self.manifest["timeline"],"missingPlacements":self.manifest["missingPlacements"],"selectedBytesVerified":True,"readyToReviewSelectedRestore":not self.manifest["missingPlacements"],"nativeRestoreVerified":False,"requiresExplicitRestoreApproval":True,"noWritesToStudio":True}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive-dir", type=Path, required=True)
    p.add_argument("--checkpoint", type=Path, required=True)
    p.add_argument("action", choices=("status", "ingest", "finalize", "restore-preview"))
    p.add_argument("--range-response", type=Path)
    p.add_argument("--ffmpeg", help="Path to already installed FFmpeg, optional")
    a = p.parse_args()
    archive = Archive(a.archive_dir, read_json(a.checkpoint))
    if a.action == "ingest":
        require(a.range_response is not None, "Provide exact range response JSON")
        result = archive.ingest(read_json(a.range_response))
    elif a.action == "finalize":
        result = archive.finalize(a.ffmpeg)
    elif a.action == "restore-preview":
        result = archive.restore_preview()
    else:
        result = archive.status()
    print(json.dumps(result, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    main()
