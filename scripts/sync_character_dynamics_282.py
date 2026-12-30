"""Sync #282 optional original Character Dynamics to one existing integrated Learn lesson and skill routes."""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; DATA=ROOT/'skills/plotpickle-creative/data'; NATIVE=ROOT/'web-components/native-studio'
PREFIX='export const INTEGRATED_LEARN_TOPICS = '
HEADING='Optional PicklePsyche: Character Dynamics'
def read(p):return json.loads(p.read_bytes())
def dump(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def sync(check=False):
    source=read(DATA/'character-dynamics-282.v1.json')
    assert source['schema']=='plotpickle.character-dynamics.v1' and source['number']==106 and source['lessonId']=='scene-hinge-lab' and source['topic']=='writing-craft-lab'
    section=source['section'];assert section['heading']==HEADING and len(section['paragraphs'])==2 and len(section['points'])==10
    path=DATA/'learn/writing-craft-lab.json'; topic=read(path)
    assert topic['lessonCount']==8
    lesson=next(x for x in topic['lessons'] if x['number']==106 and x['id']=='scene-hinge-lab')
    existing=[x for x in lesson['sections'] if x['heading']==HEADING]; assert len(existing)<=1
    if existing:assert existing==[section], 'Character Dynamics section drift'
    else:lesson['sections'].append(section)
    raw=dump(topic);sha1=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    index=read(DATA/'curriculum-index.json');manifest=read(DATA/'curriculum-package-manifest.json')
    assert index['lessonCount']==116 and manifest['lessonCount']==116 and manifest['topicCount']==17
    next(x for x in index['topics'] if x['id']=='writing-craft-lab')['gitBlobSha1']=sha1
    manifest['sourceFiles']['writing-craft-lab'].update(gitBlobSha1=sha1,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
    files={path:raw,DATA/'curriculum-index.json':dump(index),DATA/'curriculum-package-manifest.json':dump(manifest)}
    projection=NATIVE/'integrated-learn-lessons.mjs';text=projection.read_text()
    assert text.startswith(PREFIX)
    embedded,offset=json.JSONDecoder().raw_decode(text[len(PREFIX):])
    assert sum(x['topic']['id']=='writing-craft-lab' for x in embedded)==1
    embedded=[topic if x['topic']['id']=='writing-craft-lab' else x for x in embedded]
    files[projection]=(PREFIX+json.dumps(embedded,ensure_ascii=False,indent=2)+text[len(PREFIX)+offset:]).encode()
    overlay=NATIVE/'integrated-learn-overlay.mjs';text=overlay.read_text()
    old='const boundary=audienceDiscovery+refinement+evening+overnight68+'
    new='const boundary=audienceDiscovery+refinement+evening+overnight68+characterDynamics+'
    prompt="const characterDynamics=(!revision&&(lesson.number===106||(saved?.view==='Characters'&&lesson.number===105)||saved?.view==='Bible'))?' If the writer chooses optional PicklePsyche Character Dynamics, consult character-dynamics.md and Learn #106/#62. Compare context, want, inferred need, protective belief, pressure, visible choice and relational impact; distinguish observed, creator-confirmed, possible interpretation and unknown. Use one or two relevant dimensions, a playable alternative and one focused question; never assign a type or alter pages/assets.':'';\n "
    if new not in text:
        assert text.count(old)==1;text=text.replace(old,prompt+new,1)
    elif text.count(prompt)!=1:raise ValueError('Unexpected Character Dynamics prompt')
    files[overlay]=text.encode()
    routes=read(DATA/'character-dynamics-282-routes.v1.json')
    assert len(routes)==8 and all(k.startswith('plotpickle-') for k in routes)
    for skill,block in routes.items():
        p=ROOT/'skills'/skill/'SKILL.md';content=p.read_text()
        assert block.startswith('\n\n## Optional PicklePsyche Character Dynamics\n\n')
        if '## Optional PicklePsyche Character Dynamics' in content:
            assert content.count(block)==1
        else:content=content.rstrip()+block
        files[p]=content.encode()
    for p,data in files.items():
        if check:
            if p.read_bytes()!=data:raise ValueError('Character Dynamics projection drift: '+str(p))
        else:p.write_bytes(data)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');args=parser.parse_args();sync(args.check)
    print('Character Dynamics exact optional #106 supplement, existing skill routes and native prompt synchronized.')
