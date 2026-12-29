"""Project original evening-study additions into exact existing sections and native exports."""
import argparse,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];DATA=ROOT/'skills/plotpickle-creative/data';TARGET=ROOT/'web-components/native-studio/integrated-learn-lessons.mjs';MARKER='export const PRODUCTION_CRAFT_LABS = '
read=lambda p:json.loads(p.read_bytes());dump=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def process(check=False):
    source=read(DATA/'evening-benchmark-learning.v1.json');rows=source['augmentations']
    if source['schema']!='plotpickle.evening-benchmark-learning.v1' or len(rows)!=6 or len({r['number'] for r in rows})!=6:raise ValueError('Expected six exact existing sections')
    index=read(DATA/'curriculum-index.json');manifest=read(DATA/'curriculum-package-manifest.json');topics={}
    for row in rows:
        topic=row['topic'];x=topics.setdefault(topic,read(DATA/'learn'/f'{topic}.json'));l=next(l for l in x['lessons'] if l['number']==row['number'] and l['id']==row['lessonId']);s=next(s for s in l['sections'] if s['heading']==row['heading']);f=row['field'];a=row['addition'];old=s[f];previous=[t for t in old if t.startswith('Evening study practice —')]
        if len(previous)>1 or previous and previous[0]!=a:raise ValueError('Unreviewed teaching delta')
        if not previous:s[f]=[*old,a]
    files={}
    for t,x in topics.items():
        raw=dump(x);blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();files[DATA/'learn'/f'{t}.json']=raw
        next(r for r in index['topics'] if r['id']==t)['gitBlobSha1']=blob;manifest['sourceFiles'][t].update(gitBlobSha1=blob,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
    files[DATA/'curriculum-index.json']=dump(index);files[DATA/'curriculum-package-manifest.json']=dump(manifest)
    p=TARGET.read_text(encoding='utf8');prefix='export const INTEGRATED_LEARN_TOPICS = ';assert p.startswith(prefix)
    embedded,end=json.JSONDecoder().raw_decode(p[len(prefix):]);embedded=[topics.get(t['topic']['id'],t) for t in embedded];p=prefix+json.dumps(embedded,ensure_ascii=False,indent=2)+p[len(prefix)+end:]
    a=p.index(MARKER)+len(MARKER);labs,end=json.JSONDecoder().raw_decode(p[a:]);visual=topics['visual-storytelling'];
    for row in rows:
        if row['topic']=='visual-storytelling':
            key=row['topic']+'/'+row['lessonId'];assert key in labs;l=next(l for l in visual['lessons'] if l['id']==row['lessonId']);labs[key]=next(s for s in l['sections'] if s['heading']==row['heading'])
    p=p[:a]+json.dumps(labs,ensure_ascii=False,indent=2)+p[a+end:];files[TARGET]=p.encode()
    for path,b in files.items():
        if check:
            if path.read_bytes()!=b:raise ValueError('Evening teaching projection drift '+str(path))
        else:path.write_bytes(b)
    print('Six existing craft sections updated and projected; counts unchanged')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');a=p.parse_args();process(a.check)