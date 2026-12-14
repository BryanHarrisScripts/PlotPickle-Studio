import sys
from pathlib import Path
sys.path.insert(0,"skills/plotpickle-reports/scripts")
import score
from decimal import Decimal,InvalidOperation
r=Path("skills/plotpickle-reports/references/rubric.md").read_text()
for name,w in score.WEIGHTS.items():assert f'| {name} | {w}% |' in r
for band in score.BANDS:assert '| '+band.title()+' |' in r
assert len([l for l in r.splitlines() if l.startswith('|')])==22
cases={0:[]}
for w in score.WEIGHTS.values():cases={key+w*i:vals+[i/2] for key,vals in cases.items() for i in range(2,21)}
for n,vals in cases.items():
 v=score.score(vals)
 x=Decimal(n)/200
 assert Decimal(v['exact'])==x==sum(Decimal(row[-1]) for row in v['rows'])
 assert v['band']==('STANDOUT' if x>Decimal('8.825') else 'STRONG PICK' if x>Decimal('8.575') else 'SOLID PICK' if x>Decimal('8.300') else 'MIXED READ' if x>Decimal('7.925') else 'DEVELOPING')
assert score.score([8.5,8,8.5,9,9,9.5])['headline']=='86/100 · SOLID PICK'
assert score.score(cases[1720])['headline']=='86/100 · STRONG PICK'
for bad in [[],[1]*7,[0]*6,[11]*6,[7.1]*6,['NaN']*6,['bad']*6]:
 try:score.score(bad)
 except (ValueError,InvalidOperation):continue
 raise AssertionError()
print('passed',len(cases),'totals, 7 invalid inputs, both 86 cases, matrix')
