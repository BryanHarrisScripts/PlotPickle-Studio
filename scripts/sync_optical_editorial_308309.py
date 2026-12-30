"""Project original issues #308/#309 optional practices into existing Learn lessons. No deploy."""
import argparse, hashlib, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; DATA=ROOT/'skills/plotpickle-creative/data'; NATIVE=ROOT/'web-components/native-studio/integrated-learn-lessons.mjs'; TOPIC='writing-craft-lab'; PREFIX='export const INTEGRATED_LEARN_TOPICS = '
def dump(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def read(p):return json.loads(p.read_bytes())
def sync(check=False):
 src=read(DATA/'optical-editorial-practice.v1.json');assert src['schema']=='plotpickle.optical-editorial-practice.v1' and src['issues']==[308,309] and len(src['sections'])==4
 canonical=DATA/'learn'/f'{TOPIC}.json';topic=read(canonical);counts=(topic['lessonCount'],topic['sourceCount']);assert len({x['section']['heading'] for x in src['sections']})==4
 for item in src['sections']:
  l=next(x for x in topic['lessons'] if (x['id'],x['number'])==(item['lessonId'],item['number']));s=item['section'];hits=[v for v in l['sections'] if v['heading']==s['heading']]
  if hits:assert hits==[s],'Unexpected or duplicate optional section'
  else:l['sections'].append(s)
 assert counts==(topic['lessonCount'],topic['sourceCount']);raw=dump(topic);blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();ip=DATA/'curriculum-index.json';mp=DATA/'curriculum-package-manifest.json';index=read(ip);manifest=read(mp)
 assert (index['lessonCount'],index['topicCount'],index['sourceCount'])==(116,17,162)
 next(x for x in index['topics'] if x['id']==TOPIC)['gitBlobSha1']=blob;manifest['sourceFiles'][TOPIC].update(gitBlobSha1=blob,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
 original=NATIVE.read_text(encoding='utf8');assert original.startswith(PREFIX);old,end=json.JSONDecoder().raw_decode(original[len(PREFIX):]);assert sum(x['topic']['id']==TOPIC for x in old)==1
 new=[topic if x['topic']['id']==TOPIC else x for x in old];js=PREFIX+json.dumps(new,ensure_ascii=False,indent=2)+original[len(PREFIX)+end:]
 outputs={canonical:raw,ip:dump(index),mp:dump(manifest),NATIVE:js.encode()}
 overlay=NATIVE.with_name('integrated-learn-overlay.mjs');text=overlay.read_text(encoding='utf8');declaration=" const opticalEditorial=[105,107,109].includes(lesson.number)?' For optional PickleLens, PickleGrade, observable performance and PickleCut practice, use optical-editorial.md. Separate camera viewpoint from angle of view, actual from proposed optical settings, observed behavior from interpretation, and exact frame plans from verified exports. No automatic edits, saves, provider calls or score changes.':'';\n";boundary=" const boundary=";tail="+' Ask one question at a time. Critique or coach read-only."
 if declaration not in text:
  assert text.count(boundary)==1 and text.count(tail)==1,'Unexpected coaching prompt boundary';text=text.replace(boundary,declaration+boundary,1).replace(tail,'+opticalEditorial'+tail,1)
 assert text.count(declaration)==1 and text.count('+opticalEditorial+')==1;outputs[overlay]=text.encode()
 for p,b in outputs.items():
  if check:assert p.read_bytes()==b,'Projection changed '+str(p)
  else:p.write_bytes(b)
 print('Four original optical/editorial practices synchronized in three existing lessons; counts unchanged.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');sync(p.parse_args().check)
