#!/usr/bin/env python3
"""Build *isolated* private 30-minute QA host from verified 3.0.17 staged fixture.
No production deployment or other story data. Atomic exact anchor changes only.
"""
import argparse
from pathlib import Path
import shutil

def replace(p,old,new,count=1):
    s=p.read_text(encoding="utf-8")
    if s.count(old)!=count:raise ValueError("Unexpected original 3.0.16/17 anchor: "+old)
    p.write_bytes(s.replace(old,new).encode())

def stage(source,target):
    if target.exists():raise ValueError("Choose a fresh isolated 30-minute QA directory")
    if source.resolve()==target.resolve() or source.resolve() in target.resolve().parents:raise ValueError("Separate fixture required")
    shutil.copytree(source,target)
    runtime=target/"runtime"
    engine=runtime/"studio.mjs"
    replace(engine,"const FILM_MAX_FRAMES=14400,FILM_MAX_CLIPS=240;","const FILM_MAX_FRAMES=43200,FILM_MAX_CLIPS=480;")
    replace(engine,"Film exceeds bounded 14400-frame editorial draft limit","Film exceeds bounded 43200-frame private QA editorial draft limit",2)
    replace(engine,"[15,30,45,60,75,90,120]","[5,6,10,15,30,45,60,75,90,120]",3)
    # stills have no time-offset into image bytes when crossing segment boundary
    replace(engine,"sourceInFrame:(c.sourceInFrame??0)+a-c.startFrame","sourceInFrame:c.kind==='image'?0:(c.sourceInFrame??0)+a-c.startFrame")
    original=runtime/"native"/"first-image-draft.mjs"
    replace(original,"Maximum 240 working-copy originals","Maximum 480 working-copy originals")
    replace(original,"records.length>=240","records.length>=480")
    replace(original,"length>240)throw Error('Working-copy original limit reached (240)')","length>480)throw Error('Working-copy original limit reached (480)')")
    replace(original,"Working-copy original limit reached (240); review before expanding","Working-copy original limit reached (480); review before expanding")
    panel=runtime/"native"/"continue-film-overlay.mjs"
    replace(panel,"plan.totalFrames>14400||![30,60,75,90,120]","plan.totalFrames>43200||![15,30,45,60,75,90,120]")
    replace(panel,"[15,30,45,60,75,90,120]","[5,6,10,15,30,45,60,75,90,120]",2)
    return target

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("target",type=Path);a=p.parse_args();print(stage(a.source,a.target))
