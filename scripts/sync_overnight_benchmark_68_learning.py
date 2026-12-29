"""Sync seven original optional overnight practices into existing lessons and native exact projections."""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'skills/plotpickle-creative/data'
NATIVE=ROOT/'web-components/native-studio'
START='// SYNCED OVERNIGHT BENCHMARK 68 LABS START\n'
END='// SYNCED OVERNIGHT BENCHMARK 68 LABS END\n'
NAME='OVERNIGHT_BENCHMARK_68_LABS'
ANCHOR='export const OVERNIGHT_BENCHMARK_REPORTS'
PREFIX='export const INTEGRATED_LEARN_TOPICS = '
EXPECTED={58,62,74,79,83,107,110}
def read(p):return json.loads(p.read_bytes())
def dump(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def sync(check=False):
    source=read(DATA/'overnight-benchmark-68-learning.v1.json')
    rows=source['labs']
    if source['schema']!='plotpickle.overnight-benchmark-68-learning.v1' or len(rows)!=7 or {r['number'] for r in rows}!=EXPECTED:
        raise ValueError('Expected seven original labs on existing lessons')
    index,manifest=read(DATA/'curriculum-index.json'),read(DATA/'curriculum-package-manifest.json')
    if index['lessonCount']!=116 or manifest['topicCount']!=17 or manifest['lessonCount']!=116:
        raise ValueError('Curriculum contract changed')
    files,topics,projection={}, {},{}
    path=NATIVE/'integrated-learn-lessons.mjs'
    text=path.read_text(encoding='utf8')
    if not text.startswith(PREFIX):raise ValueError('Unexpected native curriculum boundary')
    embedded,offset=json.JSONDecoder().raw_decode(text[len(PREFIX):])
    embedded_ids={t['topic']['id'] for t in embedded}
    for r in rows:
        topic=r['topic']; key=topic+'/'+r['lessonId']; section=r['section']
        assert section['heading'].startswith('Optional overnight practice:') and len(section['paragraphs'])==2 and len(section['points'])==2
        p=DATA/'learn'/f'{topic}.json'
        current=topics.setdefault(topic,read(p))
        lesson=next(x for x in current['lessons'] if x['number']==r['number'] and x['id']==r['lessonId'])
        prev=[s for s in lesson['sections'] if s['heading']==section['heading']]
        if len(prev)>1:raise ValueError('Duplicate lab section')
        if prev:
            # Update the existing section in place: later optional labs must not
            # be displaced by a rerun of this earlier benchmark projection.
            lesson['sections']=[section if s['heading']==section['heading'] else s for s in lesson['sections']]
        else:lesson['sections'].append(section)
        if topic not in embedded_ids:projection[key]=section
    if len(projection)!=5:raise ValueError('Expected five non-embedded labs')
    for export in ('PRODUCTION_CRAFT_LABS','CINEMATIC_LOOK_LABS','DESIGN_REFINEMENT_LABS','INDUSTRY_LABS'):
        prefix=f'export const {export} = '
        assert text.count(prefix)==1
        existing,_=json.JSONDecoder().raw_decode(text[text.index(prefix)+len(prefix):])
        if set(existing)&set(projection):raise ValueError('Native supplemental collision: '+export)
    for topic,obj in topics.items():
        data=dump(obj);files[DATA/'learn'/f'{topic}.json']=data
        blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
        next(x for x in index['topics'] if x['id']==topic)['gitBlobSha1']=blob
        manifest['sourceFiles'][topic].update(gitBlobSha1=blob,sha256=hashlib.sha256(data).hexdigest(),sizeBytes=len(data))
    files[DATA/'curriculum-index.json']=dump(index);files[DATA/'curriculum-package-manifest.json']=dump(manifest)
    embedded=[topics.get(obj['topic']['id'],obj) for obj in embedded]
    text=PREFIX+json.dumps(embedded,ensure_ascii=False,indent=2)+text[len(PREFIX)+offset:]
    block=START+'export const '+NAME+' = '+json.dumps(projection,ensure_ascii=False,separators=(',',':'))+';\n'+END
    if START in text or END in text:
        assert text.count(START)==text.count(END)==1
        text=text[:text.index(START)]+block+text[text.index(END)+len(END):]
    else:
        assert text.count(ANCHOR)==1
        text=text.replace(ANCHOR,block+ANCHOR,1)
    files[path]=text.encode()
    overlay=NATIVE/'integrated-learn-overlay.mjs';text=overlay.read_text(encoding='utf8')
    if ','+NAME+'} from' not in text and ','+NAME+',LONG_MONOLOGUE_LABS,LONG_MONOLOGUE_CASES} from' not in text:
        before='INDUSTRY_LABS} from'
        assert text.count(before)==1
        text=text.replace(before,'INDUSTRY_LABS,'+NAME+'} from',1)
    if '...'+NAME+'}' not in text and '...'+NAME+',...LONG_MONOLOGUE_LABS}' not in text:
        before='...INDUSTRY_LABS}'
        assert text.count(before)==2
        text=text.replace(before,'...INDUSTRY_LABS,...'+NAME+'}')
    prompt_old="const boundary=audienceDiscovery+refinement+evening+"
    prompt_new="const boundary=audienceDiscovery+refinement+evening+overnight68+"
    if prompt_new not in text:
        assert text.count(prompt_old)==1
        text=text.replace(prompt_old,"const overnight68=lesson.number===107?' If the learner chooses optional overnight viewing and listening states, use overnight-benchmark-68-practice.md; compare one source-pinned hold/cut or sound-access change and retain the effective original.':lesson.number===110?' If the learner chooses optional overnight creative and production gates, use overnight-benchmark-68-practice.md; separate creative accomplishment, audience hypothesis, verified attachment/funding, approval and actual release. No market-derived score.':'';\n "+prompt_new,1)
    files[overlay]=text.encode()
    for p,data in files.items():
        if check:
            if p.read_bytes()!=data:raise ValueError('Projection drift: '+str(p))
        else:p.write_bytes(data)
def patch_host(raw):
    old_import=b'INDUSTRY_LABS } from'
    new_import=b'INDUSTRY_LABS, OVERNIGHT_BENCHMARK_68_LABS } from'
    old_clause=b"?? INDUSTRY_LABS[topic.topic.id + '/' + lesson.id];"
    new_clause=b"?? INDUSTRY_LABS[topic.topic.id + '/' + lesson.id] ?? OVERNIGHT_BENCHMARK_68_LABS[topic.topic.id + '/' + lesson.id];"
    continuation_import=b'INDUSTRY_LABS, OVERNIGHT_BENCHMARK_68_LABS, LONG_MONOLOGUE_LABS } from'
    continuation_clause=b"?? INDUSTRY_LABS[topic.topic.id + '/' + lesson.id] ?? OVERNIGHT_BENCHMARK_68_LABS[topic.topic.id + '/' + lesson.id] ?? LONG_MONOLOGUE_LABS[topic.topic.id + '/' + lesson.id];"
    if raw.count(new_import)==raw.count(new_clause)==1 or raw.count(continuation_import)==raw.count(continuation_clause)==1:return raw
    if raw.count(old_import)!=1 or raw.count(old_clause)!=1:raise ValueError('Unexpected hosted Learn boundary')
    return raw.replace(old_import,new_import,1).replace(old_clause,new_clause,1)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');parser.add_argument('--worker',type=Path);args=parser.parse_args()
    sync(args.check or bool(args.worker))
    if args.worker:
        raw=args.worker.read_bytes();args.worker.write_bytes(patch_host(raw))
    print('Seven original overnight practice sections, five supplementary native keys and existing curriculum synchronized.')
