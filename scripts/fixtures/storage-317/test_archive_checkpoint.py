import base64
import hashlib
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import io
import wave

helper=Path(__file__).resolve().parents[3]/"skills"/"plotpickle-assets"/"scripts"/"archive_checkpoint.py"
spec=importlib.util.spec_from_file_location("archive_checkpoint",helper)
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
def sha(b):return hashlib.sha256(b).hexdigest()

def setup(root):
    source=b'{"id":"fictional-storage","revision":0}'
    buf=io.BytesIO()
    with wave.open(buf,"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000);w.writeframes(b'\0'*700000)
    audio=buf.getvalue()
    files=[{"name":"source.ppf.json","sha256":sha(source),"bytes":len(source),"mime":"application/json"},{"name":sha(audio)+".wav","sha256":sha(audio),"bytes":len(audio),"mime":"audio/wav"}]
    m={"schema":"plotpickle.storage-checkpoint.v1","pin":{"projectId":"fictional-storage","ppfSha256":sha(source),"sourceRevision":0,"expectedRevision":1,"expectedTimelineRevision":1},"destination":"my-computer","title":"Fictional","files":files,"assets":[],"timeline":{"fps":24,"revision":1,"totalFrames":0,"tracks":{k:[] for k in ("video","dialogue","action","foley","ambience","music")}},"missingPlacements":[],"expectedBytes":len(source)+len(audio),"scope":"synthetic source and silent audio","capacity":{"availableBytes":None,"status":"unknown"},"status":"metadata-only-not-archived","externalTransferVerified":False}
    receipt={"checkpointId":sha(mod.canonical(m)),"manifest":m,"checkpointStored":True,"readbackVerified":True,"externalArchiveVerified":False,"noStoryWrites":True}
    a=mod.Archive(root,receipt)
    return receipt,a,{sha(source):source,sha(audio):audio}
def response(r,data,offset):
    chunk=data[offset:offset+mod.MAX_CHUNK]
    f=next(f for f in r["manifest"]["files"] if f["sha256"]==sha(data))
    return {"checkpointId":r["checkpointId"],"fileSha256":sha(data),"offset":offset,"length":len(chunk),"totalBytes":len(data),"mime":f["mime"],"base64":base64.b64encode(chunk).decode(),"chunkSha256":sha(chunk),"sourceBytesVerified":True,"destinationVerified":False}

class ArchiveTests(unittest.TestCase):
    def test_large_canonical_chunks_resume_out_of_order_and_quota_fail_closed(self):
        with tempfile.TemporaryDirectory(prefix="plotpickle-storage-fixture-") as root:
            root=Path(root)
            r,a,contents=setup(root)
            initial=a.status()
            self.assertEqual(len(initial["missing"]),4)
            audio=next(d for d in contents.values() if len(d)>mod.MAX_CHUNK)
            a.ingest(response(r,audio,mod.MAX_CHUNK))
            # Process restart: only independently checked recorded range counts.
            a=mod.Archive(root,r)
            self.assertEqual(a.status()["stagedBytes"],mod.MAX_CHUNK)
            self.assertEqual(len(a.status()["missing"]),3)
            with patch.object(mod.shutil,"disk_usage",return_value=type("Disk",(),{"free":1})()):
                self.assertEqual(a.status()["status"],"paused-insufficient-space")
                with self.assertRaises(ValueError):a.finalize()
            for data in contents.values():
                for offset in range(0,len(data),mod.MAX_CHUNK):
                    a.ingest(response(r,data,offset))
            self.assertEqual(a.status()["missing"],[])
            self.assertEqual(a.status()["assemblyReserveBytes"],sum(map(len,contents.values())))
            receipt=a.finalize()
            self.assertTrue(receipt["allSelectedMediaFullDecodeVerified"])
            self.assertFalse(receipt["nativeRestoreVerified"])
            self.assertTrue(a.restore_preview()["readyToReviewSelectedRestore"])
            self.assertEqual(a.finalize(),receipt)
    def test_conflicting_retry_and_corruption_reject_without_overwriting(self):
        with tempfile.TemporaryDirectory(prefix="plotpickle-storage-fixture-") as root:
            r,a,contents=setup(Path(root));audio=next(d for d in contents.values() if len(d)>mod.MAX_CHUNK)
            rr=response(r,audio,0);a.ingest(rr)
            bad={**rr,"base64":base64.b64encode(b'x'*rr["length"]).decode(),"chunkSha256":sha(b'x'*rr["length"])}
            with self.assertRaises(ValueError):a.ingest(bad)
            path=a.chunks/sha(audio)/"000000000000.chunk"
            self.assertEqual(sha(path.read_bytes()),rr["chunkSha256"])
            path.write_bytes(b'Z'*rr["length"])
            with self.assertRaises(ValueError):a.status()
            with self.assertRaises(ValueError):a.ingest(rr)
            self.assertEqual(path.read_bytes(),b'Z'*rr["length"])
    def test_destination_and_path_traversal_rejected(self):
        with tempfile.TemporaryDirectory(prefix="plotpickle-storage-fixture-") as root:
            r,a,contents=setup(Path(root))
            r["manifest"]["destination"]="chatgpt-space";r["checkpointId"]=sha(mod.canonical(r["manifest"]))
            with self.assertRaises(ValueError):mod.Archive(Path(root),r)
            r["manifest"]["destination"]="my-computer";r["manifest"]["files"][0]["name"]="../private.txt";r["checkpointId"]=sha(mod.canonical(r["manifest"]))
            with self.assertRaises(ValueError):mod.Archive(Path(root),r)

if __name__=="__main__":unittest.main()
