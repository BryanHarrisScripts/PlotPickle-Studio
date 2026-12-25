"""Exercise technical receipt logic using fictional data and stub measurements.

No media is generated, opened or decoded. These tests cannot certify playback.
"""
import copy
import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    'draft_audit', ROOT/'skills/plotpickle-produce/scripts/produce_editor.py')
editor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(editor)


class AuditFixtures(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.script = self.base/'fictional.txt'
        self.script.write_text('EXT. DRY DOCK - DAWN\nA marker bell rings.')
        self.payload = self.base/'placeholder.bin'
        self.payload.write_bytes(b'This is a simulated technical measurement.')
        self.timeline = dict(projectId='fictional-dock', revision=2, ppfSha256=editor.sha(self.script),
                             totalFrames=48, fps=24, width=320, height=180,
                             tracks={k: [] for k in editor.TRACKS})
        self.timeline['tracks']['video'] = [
            dict(id='pier', startFrame=0, durationFrames=24),
            dict(id='marker', startFrame=24, durationFrames=24)]
        self.timeline['tracks']['dialogue'] = [
            dict(id='one', path='placeholder', startFrame=36, durationFrames=12)]
        self.data = dict(schema='plotpickle.editor-render-receipt.v1', sourcePPFSha256=self.timeline['ppfSha256'],
                         projectId=self.timeline['projectId'], timelineRevision=2, frames=48,
                         timelineSha256=editor.timeline_fingerprint(self.timeline),
                         mediaSha256=editor.sha(self.payload), mediaBytes=self.payload.stat().st_size)
        self.probe = dict(frames=48, duration=2, fps=24, width=320, height=180)
        self.samples = 'first, left\nsecond, right\n'
        self.streams = [dict(codec_type='audio', sample_rate='48000', channels=2)]
        self.measurement = SimpleNamespace(returncode=0, stderr='Summary:\n I: -16.0 LUFS\n Peak: -0.5 dBFS')
        for stub in [patch.object(editor, 'probe', return_value=self.probe),
                     patch.object(editor, 'run', side_effect=self.stub),
                     patch.object(editor.subprocess, 'run', return_value=self.measurement)]:
            stub.start()
            self.addCleanup(stub.stop)

    def stub(self, cmd):
        if cmd[0] == 'ffprobe':
            return json.dumps({'streams': self.streams})
        self.assertEqual(cmd[0], 'ffmpeg')
        self.assertEqual(cmd[-1], '-')
        if 'framemd5' in cmd:
            return self.samples
        self.assertEqual(cmd[-2], 'null')
        return ''

    def audit(self, **updates):
        path = self.base/'receipt.json'
        path.write_text(json.dumps(dict(self.data, **updates)))
        return editor.audit_render(self.timeline, self.script, self.payload, path)

    def test_technical_result_never_substitutes_for_playback_or_approval(self):
        result = self.audit()
        self.assertEqual(result['cutPoints'][0]['cutFrame'], 24)
        self.assertEqual(result['plannedAudioCues'][0]['outFrameExclusive'], 48)
        self.assertEqual(result['audio']['integratedLufs'], -16)
        self.assertTrue(result['audio']['reviewWarnings'])
        self.assertFalse(result['audio']['spokenWordSyncVerified'])
        for k in ['humanListeningReviewed', 'approvedMaster', 'nativePpfModified', 'visualPlaybackReviewed']:
            self.assertIs(result[k], False)
        self.assertFalse(self.audit(timelineSha256=None)['timelineDigestMatchesReceipt'])

    def test_source_identity_and_receipt_checks_are_mandatory(self):
        for field in ['sourcePPFSha256', 'projectId', 'timelineSha256', 'mediaSha256', 'timelineRevision', 'mediaBytes']:
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.audit(**{field: 'wrong'})
        self.script.write_text('Changed source')
        with self.assertRaisesRegex(ValueError, 'source SHA'):
            self.audit()

    def test_exact_cut_and_audio_bounds(self):
        cuts = self.timeline['tracks']['video']
        original = copy.deepcopy(cuts)
        cuts[1]['startFrame'] += 1
        with self.assertRaisesRegex(ValueError, 'gaps or overlaps'):
            self.audit(timelineSha256=editor.timeline_fingerprint(self.timeline))
        self.timeline['tracks']['video'] = original
        self.timeline['tracks']['dialogue'][0]['durationFrames'] += 1
        with self.assertRaisesRegex(ValueError, 'Audio cue exceeds'):
            self.audit(timelineSha256=editor.timeline_fingerprint(self.timeline))

    def test_invalid_measurements_fail_closed(self):
        self.samples = 'only one result\n'
        with self.assertRaisesRegex(ValueError, 'sampling incomplete'):
            self.audit()
        self.measurement.returncode = 1
        with self.assertRaisesRegex(RuntimeError, 'measurement failed'):
            self.audit()
        self.streams[0]['channels'] = 1
        with self.assertRaisesRegex(ValueError, 'stereo'):
            self.audit()
        self.probe['frames'] -= 1
        with self.assertRaisesRegex(ValueError, 'frame count'):
            self.audit()


if __name__ == '__main__':
    unittest.main()
