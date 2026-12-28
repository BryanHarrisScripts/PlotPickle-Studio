"""Apply original production-craft projection to an existing private worker copy only.

Requires the existing pinned Studio 3.1.6 worker; no publication or provider calls.
The three canonical sections are generated from Learn JSON and must appear exactly once.
"""
from pathlib import Path
import argparse,json

ROOT=Path(__file__).resolve().parents[1]
PROJECTION=ROOT/'web-components/native-studio/integrated-learn-lessons.mjs'
START=b'// SYNCED PRODUCTION CRAFT LABS START\n'
END=b'// SYNCED PRODUCTION CRAFT LABS END\n'
OLD_IMPORT=b"import { INTEGRATED_LEARN_TOPICS } from './integrated-learn-lessons.mjs';"
NEW_IMPORT=b"import { INTEGRATED_LEARN_TOPICS, PRODUCTION_CRAFT_LABS } from './integrated-learn-lessons.mjs';"
OLD_END=b"\n});\nexport const curriculumLessonCount = PUBLISHED_CURRICULUM_TOPICS.reduce"
NEW_END=b"""\n}).map(topic => ({...topic, lessons: topic.lessons.map(lesson => {
  const section = PRODUCTION_CRAFT_LABS[topic.topic.id + '/' + lesson.id];
  if (!section) return lesson;
  const sections = lesson.sections.some(row => row.heading === section.heading)
    ? lesson.sections.map(row => row.heading === section.heading ? section : row) : [...lesson.sections, section];
  return {...lesson, sections};
})}));
export const curriculumLessonCount = PUBLISHED_CURRICULUM_TOPICS.reduce"""

def verify_projection():
    p=PROJECTION.read_text(encoding='utf-8')
    marker='export const PRODUCTION_CRAFT_LABS = '
    if p.count(marker)!=1:
        raise ValueError('Production lab projection missing or repeated')
    rows,_=json.JSONDecoder().raw_decode(p.split(marker,1)[1])
    canonical=json.loads((ROOT/'skills/plotpickle-creative/data/learn/visual-storytelling.json').read_bytes())
    want={f"{item['topic']}/{item['id']}":next(s for s in item['sections'] if s['heading'].startswith('Optional '+kind+' Lab:')) for item in canonical['lessons'] for n,kind in [(97,'Editing'),(100,'Motion')] if item['number']==n}
    camera = next(item for item in canonical['lessons'] if item['number']==95)
    want['visual-storytelling/plan-the-move'] = camera['sections'][-1]
    if rows != want or len(rows)!=3:
        raise ValueError('Canonical craft sections drifted')
    return rows

def sync(worker):
    verify_projection()
    raw=worker.read_bytes()
    candidates=[(OLD_END,NEW_END),(OLD_END.replace(b'\n', b'\r\n'),NEW_END.replace(b'\n',b'\r\n')),
        (OLD_END.replace(b'\nexport const',b'\r\nexport const'),NEW_END.replace(b'\nexport const',b'\r\nexport const'))]
    if raw.count(NEW_IMPORT)==1 and sum(raw.count(n) for _,n in candidates)==1:
        return
    matches=[(o,n) for o,n in candidates if raw.count(o)==1]
    if len(matches)!=1:
        raise ValueError('Hosted curriculum boundary changed')
    old_end,new_end=matches[0]
    if raw.count(OLD_IMPORT)!=1 or raw.count(old_end)!=1 or NEW_IMPORT in raw or new_end in raw:
        raise ValueError('Hosted publication map changed: review exact source')
    worker.write_bytes(raw.replace(OLD_IMPORT,NEW_IMPORT,1).replace(old_end,new_end,1))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('worker',type=Path);a=p.parse_args()
    sync(a.worker)
    print('Verified original canonical Motion and Editing projection into private worker; no deploy.')
