"""Project original optional #276/#279 guidance into existing Learn and native display.
No version, provider, storage, deploy or project changes. Safe to rerun after related merges.
"""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'skills/plotpickle-creative/data'
NATIVE=ROOT/'web-components/native-studio'
SOURCE=DATA/'editorial-illustration-labs.v1.json'
EDITOR='Optional Editing Lab: Cut for a change in meaning'
LOOK='Optional Cinematic Look Lab: Select, adapt and preserve'
EP='PickleCut decision practice — '
LP='PicklePalette illustration family — '
EINTRO='Optional PickleCut twenty editorial decisions: choose the dramatic purpose, compare two paper edits, identify exact source and handles at 24 fps, and maintain six-track continuity and approved duration. For music use authorized/original material or silent generic beat markers only. No actual editing, rendering, music reconstruction, generation or Save is implied.'
LINTRO='Optional PicklePalette ten illustration families: compare three consecutive original fictional shots for identity, wardrobe, props, geography, scale, motivated light and layered framing. Read-only design lenses supplement the cinematic looks and film responses; no source imagery, imported prompts, provider or actual 3D/animation/generation. Existing approved references remain authoritative.'
DUMP=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
READ=lambda p:json.loads(p.read_bytes())
compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
def rows():
    doc=READ(SOURCE)
    if doc['schema']!='plotpickle.editorial-illustration-labs.v1':raise ValueError('Invalid original schema')
    ids=set()
    for name,length,keys in [('editing',20,'id title intent avoid exercise evidence'),('illustration',10,'id title intent light palette texture depth exercise avoid')]:
        a=doc[name]
        if len(a)!=length:raise ValueError('Incorrect family count: '+name)
        for x in a:
            if set(x)!=set(keys.split()) or any(not isinstance(v,str) or not v.strip() for v in x.values()) or x['id'] in ids:raise ValueError('Invalid row')
            ids.add(x['id'])
    return doc['editing'],doc['illustration']
def enrich(section,kind):
    editing,illustration=rows()
    if kind=='editing':
        prefix=EP;intro=EINTRO
        points=[f"{prefix}{i:02d}. {r['title']} [{r['id']}]. Purpose: {r['intent']} Avoid: {r['avoid']} A/B: {r['exercise']} Prerequisites: {r['evidence']}" for i,r in enumerate(editing,1)]
    elif kind=='illustration':
        prefix=LP;intro=LINTRO
        points=[f"{prefix}{i:02d}. {r['title']} [{r['id']}]. Purpose: {r['intent']} Light: {r['light']} Palette: {r['palette']} Texture: {r['texture']} Depth/framing: {r['depth']} Three-shot practice: {r['exercise']} Avoid: {r['avoid']}" for i,r in enumerate(illustration,1)]
    else:raise ValueError('Invalid lab')
    return {**section,'paragraphs':[p for p in section['paragraphs'] if p!=intro]+[intro],'points':[p for p in section['points'] if not p.startswith(prefix)]+points}
def projection_json(p,name,data):
    start='export const '+name+' = '
    if p.count(start)!=1:raise ValueError('Unexpected projection '+name)
    a=p.index(start)+len(start);_,end=json.JSONDecoder().raw_decode(p[a:])
    return p[:a]+compact(data)+p[a+end:]
def process(check=False):
    editing,illustration=rows();path=DATA/'learn/visual-storytelling.json';v=READ(path)
    topics={}
    for n,heading,kind in [(97,EDITOR,'editing'),(17,LOOK,'illustration')]:
        l=next(l for l in v['lessons'] if l['number']==n)
        old=next(s for s in l['sections'] if s['heading']==heading)
        s=enrich(old,kind);l['sections']=[s if t['heading']==heading else t for t in l['sections']]
        topics[kind]=('visual-storytelling/'+l['id'],s)
    index=READ(DATA/'curriculum-index.json');manifest=READ(DATA/'curriculum-package-manifest.json');raw=DUMP(v)
    blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    next(t for t in index['topics'] if t['id']=='visual-storytelling')['gitBlobSha1']=blob
    manifest['sourceFiles']['visual-storytelling'].update(gitBlobSha1=blob,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
    target=NATIVE/'integrated-learn-lessons.mjs';p=target.read_text(encoding='utf8')
    for name,kind in [('PRODUCTION_CRAFT_LABS','editing'),('CINEMATIC_LOOK_LABS','illustration')]:
        a=p.index('export const '+name+' = ')+len('export const '+name+' = ')
        old,_=json.JSONDecoder().raw_decode(p[a:]);k,s=topics[kind];assert k in old;old[k]=s
        # Preserve existing production lab formatting so prior sync scripts can check.
        if kind=='editing':
            _,end=json.JSONDecoder().raw_decode(p[a:]);p=p[:a]+json.dumps(old,ensure_ascii=False,indent=2)+p[a+end:]
        else:p=projection_json(p,name,old)
    start='// SYNCED EDITORIAL ILLUSTRATION DATA START\n';end='// SYNCED EDITORIAL ILLUSTRATION DATA END\n'
    new=start+'export const EDITORIAL_DECISIONS = '+compact(editing)+';\nexport const ILLUSTRATION_FAMILIES = '+compact(illustration)+';\n'+end
    if start in p or end in p:
        if p.count(start)!=1 or p.count(end)!=1 or p.index(start)>=p.index(end):raise ValueError('Malformed data boundary')
        p=p[:p.index(start)]+new+p[p.index(end)+len(end):]
    else:
        anchor='export const OVERNIGHT_BENCHMARK_REPORTS'
        if p.count(anchor)!=1:raise ValueError('Unexpected anchor')
        p=p.replace(anchor,new+anchor,1)
    files={path:raw,DATA/'curriculum-index.json':DUMP(index),DATA/'curriculum-package-manifest.json':DUMP(manifest),target:p.encode()}
    for f,b in files.items():
        if check:
            if f.read_bytes()!=b:raise ValueError('Projection drift: '+str(f))
        else:f.write_bytes(b)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');a=p.parse_args();process(a.check)
    print('20 original editorial decisions and 10 illustration families projected; existing lesson counts unchanged.')
