"""Patch only the verified Studio engine capacity path for authenticated separate source.
Legacy frame limit is unchanged. Static still segment trim is zero; audio/video offsets remain exact.
"""
import hashlib
from pathlib import Path
BASE_SHA="f7dc2ace7b80bbe9bd89f568352c3af3aea4e96067e74b64a9930019836f9a7b"
def patch(raw):
    assert hashlib.sha256(raw).hexdigest()==BASE_SHA, "Unexpected immutable base engine"
    s=raw.decode('utf-8')
    def one(old,new,count=1):
        nonlocal s
        assert s.count(old)==count, old
        s=s.replace(old,new)
    one("const FILM_MAX_FRAMES=14400,FILM_MAX_CLIPS=240;","const FILM_MAX_FRAMES=14400,FILM_MAX_CLIPS=240;\nconst filmMaxFrames=env=>env.PLOTPICKLE_SEPARATE_CAPACITY===true?43200:FILM_MAX_FRAMES;")
    one("end>FILM_MAX_FRAMES","end>filmMaxFrames(env)",2)
    one("maxFrames:FILM_MAX_FRAMES","maxFrames:filmMaxFrames(env)")
    one("remainingFrames:FILM_MAX_FRAMES-prior.end","remainingFrames:filmMaxFrames(env)-prior.end")
    one("frame>FILM_MAX_FRAMES","frame>filmMaxFrames(env)")
    one("'Film exceeds bounded 14400-frame editorial draft limit'","'Film exceeds bounded '+filmMaxFrames(env)+'-frame editorial draft limit'",2)
    one("sourceInFrame:(c.sourceInFrame??0)+a-c.startFrame","sourceInFrame:c.kind==='image'?0:(c.sourceInFrame??0)+a-c.startFrame")
    return s.encode('utf-8')
if __name__=='__main__':
    import sys
    f=Path(sys.argv[1]);f.write_bytes(patch(f.read_bytes()))
