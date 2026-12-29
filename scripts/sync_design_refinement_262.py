"""Synchronize five original optional #262 labs; no protected surface or project changes."""
import argparse, hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'skills/plotpickle-creative/data'; NATIVE=ROOT/'web-components/native-studio'
START='// SYNCED DESIGN REFINEMENT LABS START\n'; END='// SYNCED DESIGN REFINEMENT LABS END\n'; ANCHOR='export const OVERNIGHT_BENCHMARK_REPORTS'
READ=lambda p:json.loads(p.read_bytes())
DUMP=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
OLD_IMPORT=b"import { INTEGRATED_LEARN_TOPICS, PRODUCTION_CRAFT_LABS, CINEMATIC_LOOK_LABS } from './integrated-learn-lessons.mjs';"
NEW_IMPORT=b"import { INTEGRATED_LEARN_TOPICS, PRODUCTION_CRAFT_LABS, CINEMATIC_LOOK_LABS, DESIGN_REFINEMENT_LABS } from './integrated-learn-lessons.mjs';"
OLD_LOOK=b"const section = PRODUCTION_CRAFT_LABS[topic.topic.id + '/' + lesson.id] ?? CINEMATIC_LOOK_LABS[topic.topic.id + '/' + lesson.id];"
NEW_LOOK=b"const section = PRODUCTION_CRAFT_LABS[topic.topic.id + '/' + lesson.id] ?? CINEMATIC_LOOK_LABS[topic.topic.id + '/' + lesson.id] ?? DESIGN_REFINEMENT_LABS[topic.topic.id + '/' + lesson.id];"
def patch_host(raw):
    if raw.count(NEW_IMPORT)==raw.count(NEW_LOOK)==1 and not raw.count(OLD_IMPORT) and not raw.count(OLD_LOOK):return raw
    if raw.count(OLD_IMPORT)!=1 or raw.count(OLD_LOOK)!=1 or NEW_IMPORT in raw or NEW_LOOK in raw:raise ValueError('Unexpected hosted Learn boundary')
    return raw.replace(OLD_IMPORT,NEW_IMPORT,1).replace(OLD_LOOK,NEW_LOOK,1)
def sync(check):
    source=READ(DATA/'design-refinement-labs.v1.json'); rows=source['labs']
    if source['schema']!='plotpickle.design-refinement-labs.v1' or len(rows)!=5 or len({r['id'] for r in rows})!=5:raise ValueError('Expected five unique labs')
    index=READ(DATA/'curriculum-index.json');manifest=READ(DATA/'curriculum-package-manifest.json'); topics={}; projection={}
    for row in rows:
        topic=row['topic'];key=topic+'/'+row['lessonId'];s=row['section']
        if key in projection or not s['heading'].startswith('Optional Design Refinement Lab:') or len(s['paragraphs'])!=2 or len(s['points'])!=2:raise ValueError('Invalid lab')
        projection[key]=s;t=topics.setdefault(topic,READ(DATA/'learn'/f'{topic}.json'));l=next(l for l in t['lessons'] if l['number']==row['number'] and l['id']==row['lessonId'])
        positions=[i for i,x in enumerate(l['sections']) if x['heading']==s['heading']]
        if len(positions)>1:raise ValueError('Duplicate design-refinement section')
        if positions:l['sections'][positions[0]]=s
        else:l['sections'].append(s)
    files={}
    for t,x in topics.items():
        b=DUMP(x);blob=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();files[DATA/'learn'/f'{t}.json']=b
        next(r for r in index['topics'] if r['id']==t)['gitBlobSha1']=blob
        manifest['sourceFiles'][t].update(gitBlobSha1=blob,sha256=hashlib.sha256(b).hexdigest(),sizeBytes=len(b))
    files[DATA/'curriculum-index.json']=DUMP(index);files[DATA/'curriculum-package-manifest.json']=DUMP(manifest)
    target=NATIVE/'integrated-learn-lessons.mjs';p=target.read_text(encoding='utf8')
    prefix='export const INTEGRATED_LEARN_TOPICS = '
    if not p.startswith(prefix):raise ValueError('Unexpected embedded curriculum boundary')
    embedded,end=json.JSONDecoder().raw_decode(p[len(prefix):])
    embedded=[topics.get(t['topic']['id'],t) for t in embedded]
    p=prefix+json.dumps(embedded,ensure_ascii=False,indent=2)+p[len(prefix)+end:]
    new=START+'export const DESIGN_REFINEMENT_LABS = '+json.dumps(projection,ensure_ascii=False,separators=(',',':'))+';\n'+END
    if START in p or END in p:
        if p.count(START)!=1 or p.count(END)!=1 or p.index(START)>=p.index(END):raise ValueError('Partial projection')
        p=p[:p.index(START)]+new+p[p.index(END)+len(END):]
    else:
        if p.count(ANCHOR)!=1:raise ValueError('Unexpected anchor')
        p=p.replace(ANCHOR,new+ANCHOR,1)
    files[target]=p.encode()
    for path,b in files.items():
        if check:
            if path.read_bytes()!=b:raise ValueError('Lab projection drift: '+str(path))
        else:path.write_bytes(b)
    return projection
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');p.add_argument('--worker',type=Path);a=p.parse_args();sync(a.check or bool(a.worker))
    if a.worker:
        raw=a.worker.read_bytes();a.worker.write_bytes(patch_host(raw))
    print('Five original #262 optional labs synchronized; no project changes.')