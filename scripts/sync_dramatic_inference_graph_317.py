"""Pin changed canonical sources and connect issue #317 to existing graph concepts."""
import argparse,hashlib,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'web-components/native-studio/knowledge-data.mjs';PREFIX='export default ';PIN='68b1e8a13eba0819f6d980d54ad22e292a8ad0cf';TOPIC='skills/plotpickle-creative/data/learn/writing-craft-lab.json'
CHANGED=[TOPIC,'skills/plotpickle-creative/SKILL.md','skills/plotpickle-writer/SKILL.md','skills/plotpickle-creative-reviewer/SKILL.md']
LINKS=[('perspective','reader-expectation-lab','Optional Reader Lab: Fair revelation and limited accounts',['fair misdirection','false lead','unreliable narrator','unreliable viewpoint','fair revelation'],'Fair misdirection, false lead, unreliable narrator, unreliable viewpoint and fair revelation: compare source evidence, account, first reading and later evidence.'),('scene','reader-expectation-lab','Optional Reader Lab: Enter when a choice matters',['late scene entry','scene exit','enter late','in medias res'],'Late scene entry, scene exit, enter late and in medias res: compare alternative entrances, changed conditions and a deliberate hold.'),('performance','screen-evidence-lab','Optional Visual Lab: Emotion as a playable decision',['playable emotion','emotion as action','emotional behavior'],'Playable emotion, emotion as action and emotional behavior: choose a context-specific visible or audible action instead of reading gestures as diagnoses.'),('causality','scene-hinge-lab','Optional Scene Lab: Test the causal hinge and alternate shapes',['causal hinge','causal chain','alternate story shape'],'Causal hinge, causal chain and alternate story shape: test a meaningful contribution or cause and changed options rather than impose a formula.'),('pacing','revision-loss-test-lab','Optional Revision Lab: Recognizable rhythm, meaningful breaks',['pattern break','pattern breaking','rule of three'],'Pattern break, pattern breaking and rule of three: compare recognizable rhythm and a meaningful changed outcome without requiring a fixed count.'),('audience','revision-loss-test-lab','Optional Revision Lab: Recognizable rhythm, meaningful breaks',['emotional turning point','ending resonance','peak and ending'],'Emotional turning point, ending resonance and peak and ending: compare whole trajectory, strongest intended turn and ending, no measured audience claim.'),('revision','revision-loss-test-lab','Optional Revision Lab: Originality and creative risk',['creative risk','originality','generic writing','distinctive voice'],'Originality, creative risk, generic writing and distinctive voice: identify the conventional choice, compare creator-authorized alternatives and preserve meaningful specificity.')]
def gitfile(p):return subprocess.check_output(['git','-C',str(ROOT),'show',PIN+':'+p])
def sync(check=False):
 old=OUT.read_text(encoding='utf8');assert old.startswith(PREFIX);g=json.loads(old[len(PREFIX):].strip().removesuffix(';'))
 if check and g['commit']=='c7ee4c0750e26f08a222f3f1e6605e6a9513ab11':
  # Successor graph is an exact projection from the released #317 baseline.
  # Verify prior sections and alias edges remain present, then check the full successor.
  current=json.loads((ROOT/TOPIC).read_bytes());original=json.loads(gitfile(TOPIC))
  for prior in original['lessons']:
   actual=next(x for x in current['lessons'] if x['id']==prior['id'])
   assert all(x in actual['sections'] for x in prior['sections'])
  for concept,lid,heading,aliases,reason in LINKS:
   matches=[e for e in g['edges'] if e['from']=='concept:'+concept and e['to']=='lesson:'+lid and e['type']=='RECOMMENDS_LESSON']
   assert len(matches)==1 and matches[0]['matchAliases']==aliases and matches[0]['reason']==reason
  from sync_optical_editorial_graph_308309 import sync as successor
  successor(True);return
 nodes={x['id']:x for x in g['nodes']};topic=json.loads(gitfile(TOPIC));pins={p:hashlib.sha256(gitfile(p)).hexdigest() for p in CHANGED}
 for p,h in pins.items():
  assert (ROOT/p).read_bytes()==gitfile(p),'Source differs from exact committed revision';g['sources'][p]['sha256']=h;g['sources'][p]['url']='https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/'+PIN+'/'+p
 def refresh(v):
  if isinstance(v,dict):
   if v.get('path') in pins and 'sha256'in v:v['sha256']=pins[v['path']]
   for x in v.values():refresh(x)
  elif isinstance(v,list):
   for x in v:refresh(x)
 refresh(g['nodes']);refresh(g['edges']);g['commit']=PIN;g['pluginVersion']='3.1.23'
 for concept,lid,heading,aliases,reason in LINKS:
  c=nodes['concept:'+concept];l=nodes['lesson:'+lid]
  for a in aliases:
   if a not in c['aliases']:c['aliases'].append(a)
  li=next(i for i,v in enumerate(topic['lessons']) if v['id']==lid);si=next(i for i,v in enumerate(topic['lessons'][li]['sections']) if v['heading']==heading)
  edge={'from':c['id'],'to':l['id'],'type':'RECOMMENDS_LESSON','status':'proposed-original-mapping','reason':reason,'matchAliases':aliases,'source':{'path':TOPIC,'sha256':pins[TOPIC],'locator':f'/lessons/{li}/sections/{si}'}}
  hits=[i for i,e in enumerate(g['edges']) if e['from']==c['id'] and e['to']==l['id'] and e['type']=='RECOMMENDS_LESSON']
  if hits:assert len(hits)==1;g['edges'][hits[0]]=edge
  else:g['edges'].append(edge)
 g['coverage']['edgeCount']=len(g['edges']);s=PREFIX+json.dumps(g,ensure_ascii=False,sort_keys=True,separators=(',',':'))+';\n'
 if check:assert OUT.read_bytes()==s.encode(),'Graph drift'
 else:OUT.write_bytes(s.encode())
 print('Graph sources pin exact canonical commit; seven contextual paths, lesson and skill inventory unchanged.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');sync(p.parse_args().check)
