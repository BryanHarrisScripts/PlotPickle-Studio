"""Technical draft acceptance for synthetic colors and silence only."""
import copy,importlib.util,json,subprocess,tempfile,unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('editor',Path(__file__).with_name('produce_editor.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class RenderAuditTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.tmp=tempfile.TemporaryDirectory();cls.root=Path(cls.tmp.name)
  cls.ppf=cls.root/'synthetic.ppf.json';cls.ppf.write_text('{"title":"Fictional technical fixture"}')
  cls.media=cls.root/'synthetic.mp4'
  subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=c=red:s=320x180:r=24:d=1','-f','lavfi','-i','color=c=blue:s=320x180:r=24:d=1','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0[v]','-map','[v]','-map','2:a','-t','2','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',str(cls.media)],check=True)
  cls.timeline={'schema':'plotpickle.timeline.v1','projectId':'fictional','ppfSha256':m.sha(cls.ppf),'fps':24,'width':320,'height':180,'totalFrames':48,'revision':2,'tracks':{t:[] for t in m.TRACKS}}
  cls.timeline['tracks']['video']=[{'id':'A','startFrame':0,'durationFrames':24},{'id':'B','startFrame':24,'durationFrames':24}]
  cls.timeline['tracks']['dialogue']=[{'id':'planned-cue','startFrame':24,'durationFrames':24,'path':'fictional-cue.wav'}]
  cls.receipt=cls.root/'receipt.json'
  cls.record={'schema':'plotpickle.editor-render-receipt.v1','sourcePPFSha256':m.sha(cls.ppf),'timelineRevision':2,'projectId':'fictional','timelineSha256':m.timeline_fingerprint(cls.timeline),'frames':48,'mediaSha256':m.sha(cls.media),'mediaBytes':cls.media.stat().st_size}
  cls.receipt.write_text(json.dumps(cls.record))
 @classmethod
 def tearDownClass(cls):cls.tmp.cleanup()
 def test_actual_full_decode_cut_sample_and_unverified_listening(self):
  r=m.audit_render(self.timeline,self.ppf,self.media,self.receipt)
  self.assertTrue(r['pictureAndAudioFullDecode']);self.assertTrue(r['timelineDigestMatchesReceipt']);self.assertEqual(r['measurement']['frames'],48)
  self.assertEqual(r['cutPoints'][0]['cutFrame'],24)
  self.assertNotEqual(r['cutPoints'][0]['beforeDecodedFrameMd5'],r['cutPoints'][0]['afterDecodedFrameMd5'])
  self.assertTrue(r['audio']['measurementAvailable'])
  self.assertEqual(r['plannedAudioCues'][0]['outFrameExclusive'],48)
  self.assertFalse(r['visualPlaybackReviewed']);self.assertFalse(r['audio']['spokenWordSyncVerified'])
 def test_source_and_media_receipt_mismatch_block(self):
  bad=dict(self.record,mediaSha256='a'*64);f=self.root/'mismatch.json';f.write_text(json.dumps(bad))
  with self.assertRaisesRegex(ValueError,'media bytes'):m.audit_render(self.timeline,self.ppf,self.media,f)
  changed=copy.deepcopy(self.timeline);changed['revision']=3
  with self.assertRaisesRegex(ValueError,'receipt'):m.audit_render(changed,self.ppf,self.media,self.receipt)
 def test_cut_gap_and_out_of_range_cue_block(self):
  bad=copy.deepcopy(self.timeline);bad['tracks']['video'][1]['startFrame']=25
  f=self.root/'bad-cut.json';f.write_text(json.dumps({**self.record,'timelineSha256':m.timeline_fingerprint(bad)}))
  with self.assertRaisesRegex(ValueError,'gaps or overlaps'):m.audit_render(bad,self.ppf,self.media,f)
  bad=copy.deepcopy(self.timeline);bad['tracks']['dialogue'][0]['durationFrames']=25
  f.write_text(json.dumps({**self.record,'timelineSha256':m.timeline_fingerprint(bad)}))
  with self.assertRaisesRegex(ValueError,'Audio cue exceeds'):m.audit_render(bad,self.ppf,self.media,f)
 def test_exact_timeline_hash_and_legacy_limitation(self):
  bad=copy.deepcopy(self.timeline);bad['tracks']['dialogue'][0]['startFrame']=23
  with self.assertRaisesRegex(ValueError,'timeline digest'):m.audit_render(bad,self.ppf,self.media,self.receipt)
  f=self.root/'legacy.json';old={k:v for k,v in self.record.items() if k not in ('timelineSha256','projectId')};f.write_text(json.dumps(old))
  r=m.audit_render(self.timeline,self.ppf,self.media,f)
  self.assertFalse(r['timelineDigestMatchesReceipt']);self.assertIn('legacy-revision-only',r['timelinePinStatus'])
 def test_actual_renderer_adds_exact_timeline_receipt(self):
  d=copy.deepcopy(self.timeline);d['tracks']['dialogue']=[]
  for clip in d['tracks']['video']:
   clip.update(path=self.media.name,sha256=m.sha(self.media),kind='video',sourceInFrame=clip['startFrame'])
  d['tracks']['video'].append({'id':'disabled','enabled':False,'startFrame':0,'durationFrames':24})
  out=self.root/'actual-render.mp4'
  receipt=m.render(d,self.root,self.ppf,out)
  self.assertEqual(receipt['timelineSha256'],m.timeline_fingerprint(d))
  report=m.audit_render(d,self.ppf,out,str(out)+'.receipt.json')
  self.assertTrue(report['timelineDigestMatchesReceipt'])
  self.assertTrue(report['pictureAndAudioFullDecode']);self.assertEqual(report['sampledCutPoints'],1)
 def test_previous_draft_comparison_is_readonly(self):
  prev=copy.deepcopy(self.timeline);prev['revision']=1
  f=self.root/'prior.json';f.write_text(json.dumps({**self.record,'timelineRevision':1,'timelineSha256':m.timeline_fingerprint(prev)}))
  before=m.sha(self.media)
  r=m.audit_render(self.timeline,self.ppf,self.media,self.receipt,(prev,self.media,f))
  self.assertEqual(r['previousDraft']['timelineRevision'],1);self.assertTrue(r['previousDraft']['sameBytes'])
  self.assertEqual(before,m.sha(self.media));self.assertFalse(r['approvedMaster'])
  prev['projectId']='other'
  with self.assertRaisesRegex(ValueError,'same source/project'):m.audit_render(self.timeline,self.ppf,self.media,self.receipt,(prev,self.media,f))
if __name__=='__main__':unittest.main(verbosity=2)
