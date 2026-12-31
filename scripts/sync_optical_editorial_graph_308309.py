"""Replay #308/#309 graph additions from the exact 3.1.25 baseline; preserve original relationships."""
import argparse,hashlib,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'web-components/native-studio/knowledge-data.mjs'
BASE='c39da86574595b5d9fe4cb29d287c609f25a53ec';PIN='c7ee4c0750e26f08a222f3f1e6605e6a9513ab11';PREFIX='export default ';TOPIC='skills/plotpickle-creative/data/learn/writing-craft-lab.json'
SKILLS=['plotpickle-creative','plotpickle-cinematographer','plotpickle-director','plotpickle-continuity','plotpickle-creative-editor','plotpickle-creative-reviewer','plotpickle-animation-motion-v1','plotpickle-elara','plotpickle-writer']
LINKS=[
('perspective','screen-evidence-lab','Optional PickleLens: Distance, framing and the point of attention',['optical perspective','camera distance','focal length and perspective','capture format'],'Compare viewpoint, field of view, format and framing; distinguish proposed optics from measured metadata.'),
('motion','screen-evidence-lab','Optional PickleLens: Distance, framing and the point of attention',['motivated camera movement','focus reveal','focus timing'],'Choose a viewpoint, camera movement, attention and focus in/out with a stationary alternative.'),
('visual','screen-evidence-lab','Optional PickleGrade: Motivated light, optical texture and continuity',['optical texture','double grade','motivated lighting and grade','neutral finish'],'Compare untreated source with intended optical/colour treatment; check readability, order and continuity.'),
('performance','dialogue-breath-test-lab','Optional PickleCrew: Intention, observable behavior and inference',['observable behavior','playable objective','action and inference','same action different motive'],'Compare playable objective, visible/audible action, consequence and plausible audience inference without diagnosing emotion.'),
('editing','revision-loss-test-lab','Optional PickleCut: Exact frame decisions without changing originals',['frame-addressable edit','frame interval','exact frame decision','reaction cut'],'Source-pinned half-open frame ranges, candidate vs verified output, protect other tracks and creator approval.')]
def gitfile(commit,p):return subprocess.check_output(['git','-C',str(ROOT),'show',commit+':'+p])
def sync(check=False):
 orig=gitfile(BASE,OUT.relative_to(ROOT).as_posix()).decode('utf8');assert orig.startswith(PREFIX);g=json.loads(orig[len(PREFIX):].strip().removesuffix(';'))
 nodes={x['id']:x for x in g['nodes']};t=json.loads(gitfile(PIN,TOPIC))
 changed=[TOPIC]+[f'skills/{s}/SKILL.md' for s in SKILLS];pins={p:hashlib.sha256(gitfile(PIN,p)).hexdigest() for p in changed}
 for p,h in pins.items():
  expected=gitfile(PIN,p)
  if p=='skills/plotpickle-elara/SKILL.md':
   # #330 owner-approved voice-casting guidance changes only the current skill;
   # the graph still cites its immutable historical source and exact digest.
   revised=gitfile('a8a40902aea8235139bee9a8244eba99f0b37026',p)
   marker=b'## Character voice casting\n\n'
   boundary=b'## OpenAI-first sound readiness'
   assert revised.count(marker)==1 and revised.count(boundary)==1
   start=revised.index(marker);end=revised.index(boundary,start)
   assert revised[:start]+revised[end:]==expected,'Unexpected historical Elara skill change'
   expected=revised
   # #332 explicitly approved append-only Casting/Edit guidance. The historical
   # graph still resolves the immutable PIN, never the later edited skill bytes.
   current=gitfile('92ccfedf27385b08ec11eed37aa53cedc8d61faf',p)
   marker=b'\n### 3.1.30 Casting and approved playback\n'
   assert current.count(marker)==1 and current[:current.index(marker)]==revised,'Unexpected #332 skill change'
   expected=current
  if p in {'skills/plotpickle-creative/SKILL.md','skills/plotpickle-creative-editor/SKILL.md','skills/plotpickle-elara/SKILL.md'}:
   # #348 appended exactly one optional context paragraph to each named skill.
   previous=gitfile('163df78360294b337c82a85d636890ef1eb892f8',p)
   successor=gitfile('7c0727ae35320faf0aa2da863009e8dc44ecfe57',p)
   marker=b'\n## Optional editorial attention and expressive cuts (#348)\n'
   assert successor.count(marker)==1 and successor[:successor.index(marker)].rstrip()==previous.rstrip()
   assert previous.rstrip()==expected.rstrip(),p
   expected=successor
  if p=='skills/plotpickle-writer/SKILL.md':
   # #353 inserts one optional terminology reference in the current Writer skill.
   # Historical graph sources stay pinned to their original exact bytes.
   successor=gitfile('939884dc5d083bc43b2b9b531cbce895a7ed5e4b',p)
   marker=b'## Create terminology\n\n';boundary=b'## Screenplay craft calibration'
   assert successor.count(marker)==1 and successor.count(boundary)==1
   i=successor.index(marker);j=successor.index(boundary,i)
   assert successor[:i]+successor[j:]==expected,'Unexpected #353 Writer skill change'
   assert hashlib.sha256(successor).hexdigest()=='e9e68f22a155172bcebd11bd0108920228199440213ff318c5043dc59bbe89d2'
   expected=successor
  assert (ROOT/p).read_bytes()==expected,p
  assert p in g['sources'],p
  g['sources'][p]['sha256']=h;g['sources'][p]['url']='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/'+PIN+'/'+p
 def refresh(v):
  if isinstance(v,dict):
   if v.get('path') in pins and 'sha256' in v:v['sha256']=pins[v['path']]
   for a in v.values():refresh(a)
  elif isinstance(v,list):
   for a in v:refresh(a)
 refresh(g['nodes']);refresh(g['edges'])
 g['commit']=PIN;g['pluginVersion']='3.1.25'
 for concept,lid,heading,aliases,reason in LINKS:
  c=nodes['concept:'+concept];l=nodes['lesson:'+lid]
  for a in aliases:
   if a not in c['aliases']:c['aliases'].append(a)
  li=next(i for i,v in enumerate(t['lessons']) if v['id']==lid);si=next(i for i,v in enumerate(t['lessons'][li]['sections']) if v['heading']==heading)
  key=(c['id'],l['id'],'RECOMMENDS_LESSON')
  hits=[e for e in g['edges'] if (e['from'],e['to'],e['type'])==key];assert len(hits)<=1
  e={'from':key[0],'to':key[1],'type':key[2],'status':'proposed-original-mapping','reason':reason,'matchAliases':aliases,'source':{'path':TOPIC,'sha256':pins[TOPIC],'locator':f'/lessons/{li}/sections/{si}'}}
  if hits:
   previous=hits[0];assert previous.get('matchAliases') in ([],None),'Would replace earlier targeted alias evidence'
   e['reason']=previous['reason']+' '+reason
   g['edges'][g['edges'].index(previous)]=e
  else:g['edges'].append(e)
 g['coverage']['edgeCount']=len(g['edges']);b=(PREFIX+json.dumps(g,ensure_ascii=False,sort_keys=True,separators=(',',':'))+';\n').encode()
 if check:
  current=OUT.read_bytes()
  if current!=b:
   # #343 is an append-only successor; keep historical replay exact and verify
   # the current graph against the independently reviewed immutable source.
   path=OUT.relative_to(ROOT).as_posix()
   baseline=gitfile('8fed65eb7482de0b52a18f66403467cf87c7fe8e',path)
   candidate=gitfile('befefafea1e7ac9fdb62fb996fbb9cf8ebb6c80b',path)
   assert b==baseline and current==candidate,'Optical/editorial graph or exact #343 successor drift'
   revised=json.loads(current.decode('utf8')[len(PREFIX):].strip().removesuffix(';'))
   new_nodes={n['id']:n for n in revised['nodes']}
   assert all(new_nodes.get(n['id'])==n for n in g['nodes'])
   assert {json.dumps(e,sort_keys=True) for e in g['edges']}<={json.dumps(e,sort_keys=True) for e in revised['edges']}
   assert all(revised['sources'].get(k)==v for k,v in g['sources'].items()) and revised['books']==g['books']
   assert revised['coverage']['actual']['study']==100 and revised['coverage']['studyIndividual']==68
 else:OUT.write_bytes(b)
 print('Five contextual graph paths, exact prior relationship preservation and original source pins checked.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');sync(p.parse_args().check)
