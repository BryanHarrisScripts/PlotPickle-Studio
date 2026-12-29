"""Idempotently project one optional Reader Lab section; never deploy."""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'skills/plotpickle-creative/data'
NATIVE=ROOT/'web-components/native-studio/integrated-learn-lessons.mjs'
TOPIC='writing-craft-lab'
KEY='reader-expectation-lab'
HEADING='Optional Reader Lab: The Art of the Second Viewing'
PREFIX='export const INTEGRATED_LEARN_TOPICS = '
def dump(obj):return (json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode()
def read(path):return json.loads(path.read_bytes())
def sync(check=False):
    src=read(DATA/'second-viewing-practice.v1.json')
    assert src['schema']=='plotpickle.second-viewing-practice.v1' and src['issue']==286
    assert (src['topic'],src['lessonId'],src['number'])==(TOPIC,KEY,104)
    section=src['section'];assert section['heading']==HEADING
    canonical=DATA/'learn'/f'{TOPIC}.json';topic=read(canonical)
    old_counts=(topic['lessonCount'],topic['sourceCount'])
    lesson=next(x for x in topic['lessons'] if x['number']==104 and x['id']==KEY)
    hits=[s for s in lesson['sections'] if s['heading']==HEADING]
    if hits:assert hits==[section],'Duplicate or unreviewed second-viewing section'
    else:lesson['sections'].append(section)
    assert old_counts==(topic['lessonCount'],topic['sourceCount'])
    raw=dump(topic);blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    ip=DATA/'curriculum-index.json';mp=DATA/'curriculum-package-manifest.json'
    index=read(ip);manifest=read(mp)
    assert (index['lessonCount'],index['topicCount'],index['sourceCount'])==(116,17,162)
    next(x for x in index['topics'] if x['id']==TOPIC)['gitBlobSha1']=blob
    manifest['sourceFiles'][TOPIC].update(gitBlobSha1=blob,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
    original=NATIVE.read_text(encoding='utf8');assert original.startswith(PREFIX)
    existing,end=json.JSONDecoder().raw_decode(original[len(PREFIX):])
    assert sum(x['topic']['id']==TOPIC for x in existing)==1
    # Preserve every unrelated topic and supplemental projection, including all 68 reports.
    rebuilt=[topic if x['topic']['id']==TOPIC else x for x in existing]
    js=PREFIX+json.dumps(rebuilt,ensure_ascii=False,indent=2)+original[len(PREFIX)+end:]
    outputs={canonical:raw,ip:dump(index),mp:dump(manifest),NATIVE:js.encode()}
    # Only the existing opt-in Coach button's #104 prompt gains an optional
    # reference. Match the final common boundary, retaining preceding optional
    # context additions from other integrated labs.
    overlay=NATIVE.with_name('integrated-learn-overlay.mjs')
    text=overlay.read_text(encoding='utf8')
    declaration=" const secondViewing=lesson.number===104?' If the learner chooses optional Second Viewing practice, use second-viewing.md: compare exact earlier and authorized later evidence, keep first-pass knowledge distinct, label ambiguity or unwritten alternatives, and retain the effective original. Do not invent audience reception or change scores.':'';\n"
    boundary=" const boundary="
    tail="+' Ask one question at a time. Critique or coach read-only."
    if declaration not in text:
        assert text.count(boundary)==1 and text.count(tail)==1,'Unexpected Coach prompt boundary'
        text=text.replace(boundary,declaration+boundary,1).replace(tail,'+secondViewing'+tail,1)
    assert text.count(declaration)==1 and text.count('+secondViewing+')==1,'Second Viewing opt-in route drift'
    outputs[overlay]=text.encode()
    for path,contents in outputs.items():
        if check:assert path.read_bytes()==contents,'Second Viewing projection drift: '+str(path.relative_to(ROOT))
        else:path.write_bytes(contents)
    print('Second Viewing #104 section and embedded lesson synchronized; counts unchanged.')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');a=p.parse_args();sync(a.check)
