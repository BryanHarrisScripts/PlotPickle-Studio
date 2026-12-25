"""Original fictional fixtures only; no native project or provider access."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import importlib.util
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('test_integrity_model', HERE / 'project-model.py')
pm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pm)


class CheckpointTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        fdx = self.root / 'fixture.fdx'
        fdx.write_text('<FinalDraft><Content>'
            '<Paragraph Type="Scene Heading"><Text>INT. HALL - NIGHT</Text></Paragraph>'
            '<Paragraph Type="Action"><Text>A caretaker puts a key on the table.</Text></Paragraph>'
            '<Paragraph Type="Dialogue"><Text>I know who left it.</Text></Paragraph>'
            '<Paragraph Type="Scene Heading"><Text>INT. HALL - LATER</Text></Paragraph>'
            '<Paragraph Type="Action"><Text>The caretaker looks at the locked door.</Text></Paragraph>'
            '<Paragraph Type="Scene Heading"><Text>EXT. HALL - DAWN</Text></Paragraph>'
            '<Paragraph Type="Action"><Text>A letter reveals who left the key.</Text></Paragraph>'
            '</Content></FinalDraft>')
        result=subprocess.run([sys.executable,str(HERE/'story-workflow.py'),'import-fdx','--file',str(fdx),'--title','Fictional keys','--out',str(self.root/'imported')],capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stderr)
        p=json.loads((self.root/'imported/project.ppf.json').read_text())
        # The fixture explicitly maps each scene to a distinct planning Block.
        for row in p['sourceEvidence']['screenplay']['passages']:
            row['blockNumber']=row['sceneNumber'];row['miniBlockNumber']=1
        self.project=self.root/'fixture.ppf.json';self.project.write_text(json.dumps(p))
        self.original_bytes=self.project.read_bytes()
        self.original=p
        self.actions={row['blockNumber']:row['id'] for row in p['sourceEvidence']['screenplay']['passages'] if row['type']=='action'}
        self.dialogue=next(row['id'] for row in p['sourceEvidence']['screenplay']['passages'] if row['type']=='dialogue')

    def tearDown(self): self.tmp.cleanup()

    def args(self,path,payload,out=None):
        identity=pm.wf.identity(path)
        f=self.root/'request.json';f.write_text(json.dumps({'project':identity,**payload}))
        return SimpleNamespace(project=str(path),project_id=identity['id'],revision=identity['revision'],sha256=identity['sha256'],file=str(f),out=str(out) if out else None)

    def row(self,block,lane,subject,basis='observed',**extra):
        return {'id':lane+'-'+subject,'lane':lane,'subject':subject,'statement':'Synthetic '+lane+' '+subject,'basis':basis,'passageIds':[self.actions[block]],**extra}

    def record(self,path,block,cid,rows):
        out=self.root/cid
        payload={'blockNumber':block,'checkpointId':cid,'authority':'Fictional explicit approval of exact notes','reason':'Test checkpoint persistence','rows':rows}
        result=pm.record_integrity(self.args(path,payload,out))
        self.assertFalse(result['liveApplicationUpdated']);self.assertFalse(result['persistenceConfirmed'])
        return out/'project.ppf.json'

    def read(self,path,block,ids=(),subjects=()):
        return pm.integrity_context(self.args(path,{'blockNumber':block,'checkpointIds':list(ids),'subjects':list(subjects)}))

    def test_persistence_and_source_unchanged(self):
        after=self.record(self.project,1,'first',[self.row(1,'event','key',storyTime='Earlier night'),self.row(1,'audience','key','interpretation')])
        self.assertEqual(self.project.read_bytes(),self.original_bytes)
        saved=json.loads(after.read_text())
        self.assertEqual(saved['sourceEvidence'],self.original['sourceEvidence'])
        self.assertEqual(saved['build'],self.original['build'])
        self.assertEqual(saved['production'],self.original['production'])
        self.assertEqual(saved['revision'],self.original['revision']+1)
        # Independent reopen of the new file; no dependence on prior call memory.
        focused=self.read(after,2,['first'],['key'])
        self.assertEqual(focused['storyTimeline'][0]['storyTime'],'Earlier night')
        self.assertEqual(focused['audienceTimeline'][0]['basis'],'interpretation')
        self.assertFalse(focused['worldTruthDerivedAutomatically'])
        self.assertFalse(focused['projectMutated'])

    def test_focused_resume_filters_future_other_subjects_and_current_scope(self):
        first=self.record(self.project,1,'first',[self.row(1,'character','keeper'),self.row(1,'thread','key','unknown',threadState='open'),self.row(1,'event','unrelated')])
        second=self.record(first,2,'second',[self.row(2,'character','keeper','interpretation')])
        third=self.record(second,3,'third',[self.row(3,'audience','key','interpretation')])
        r=self.read(third,2,['first','second','third'],['keeper','key'])
        self.assertEqual(len(r['characterStates']),1)
        self.assertEqual(len(r['openThreads']),1)
        self.assertEqual(len(r['selectedScopeNotes']['characterStates']),1)
        self.assertEqual(r['audienceTimeline'],[])
        self.assertEqual(r['storyTimeline'],[])
        self.assertEqual(r['futureRowsWithheld'],1)
        self.assertNotIn('unrelated',json.dumps(r))
        self.assertNotIn('letter reveals',json.dumps(r))
        self.assertEqual({p['id'] for p in r['selectedPassages']},{p['id'] for p in self.original['sourceEvidence']['screenplay']['passages'] if p['blockNumber']==2})

    def test_no_automatic_history_and_explicit_subject_required(self):
        first=self.record(self.project,1,'first',[self.row(1,'event','key')])
        r=self.read(first,2);self.assertEqual(r['storyTimeline'],[])
        with self.assertRaisesRegex(ValueError,'FOCUSED_SUBJECTS_REQUIRED'): self.read(first,2,['first'],[])
        with self.assertRaisesRegex(ValueError,'SOURCE_REFERENCE_UNRESOLVED'): self.read(first,2,['unbound'],['key'])

    def test_scope_and_claim_guards(self):
        with self.assertRaisesRegex(ValueError,'SOURCE_REFERENCE_UNRESOLVED'):
            self.record(self.project,1,'bad',[self.row(2,'event','key')])
        with self.assertRaisesRegex(ValueError,'OBSERVED_EVENT_REQUIRES_ACTION'):
            self.record(self.project,1,'bad',[{**self.row(1,'event','key'),'passageIds':[self.dialogue]}])
        with self.assertRaisesRegex(ValueError,'PAYOFF_REQUIRES'):
            self.record(self.project,1,'bad',[self.row(1,'thread','key','planned',threadState='paid-off')])
        self.assertFalse((self.root/'bad').exists())

    def test_unknown_chronology_and_claim_are_not_promoted(self):
        first=self.record(self.project,1,'first',[self.row(1,'event','key','claim'),self.row(1,'audience','key','unknown')])
        r=self.read(first,2,['first'],['key'])
        self.assertIsNone(r['storyTimeline'][0]['storyTime'])
        self.assertEqual(r['storyTimeline'][0]['basis'],'claim')
        self.assertFalse(r['storyTimeline'][0]['semanticTruthIndependentlyVerified'])
        self.assertEqual(r['audienceTimeline'][0]['basis'],'unknown')

    def test_source_change_withholds_stale_notes(self):
        first=self.record(self.project,1,'first',[self.row(1,'event','key')])
        p=json.loads(first.read_text());p['sourceEvidence']['screenplay']['passages'][1]['text']='The caretaker sets down an envelope.'
        p['revision']+=1;edited=self.root/'edited.ppf.json';edited.write_text(json.dumps(p))
        r=self.read(edited,2,['first'],['key'])
        self.assertEqual(r['staleCheckpointIds'],['first'])
        self.assertEqual(r['storyTimeline'],[])

    def test_snapshot_mismatch_and_stored_scope_tamper_fail(self):
        first=self.record(self.project,1,'first',[self.row(1,'event','key')])
        args=self.args(first,{'blockNumber':2,'checkpointIds':['first'],'subjects':['key']})
        args.sha256='a'*64
        with self.assertRaisesRegex(ValueError,'STALE_PROJECT_SNAPSHOT'): pm.integrity_context(args)
        p=json.loads(first.read_text())
        p['assetRegistry']['extensions']['projectModel']['integrityCheckpoints'][0]['rows'][0]['presentationPositions']=[999]
        altered=self.root/'altered.ppf.json';altered.write_text(json.dumps(p))
        with self.assertRaisesRegex(ValueError,'INTEGRITY_STORED_EVIDENCE_MISMATCH'): self.read(altered,2,['first'],['key'])


if __name__=='__main__': unittest.main(verbosity=2)
