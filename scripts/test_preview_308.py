"""Negative checks for the approved preview. No requests or release writes."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import verify_preview_308 as check
from build_cloud_preview_308 import build
from native_intake_308 import install_readonly_intake


class PreviewTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.record = check.strictly_json((check.PREVIEW/'preview-evidence.json').read_bytes())
        self.record['assets'] = {}
        for name, key in [(check.PORTABLE, 'SHA256SUMS.txt'), (check.CLOUD, check.SUM)]:
            fake = ('fixture '+name).encode()
            self.put_asset(name, fake)
            self.put_asset(key, (check.sha(fake)+'  '+name+'\n').encode())

    def put_asset(self, name, data):
        (self.root/name).write_bytes(data)
        self.record['assets'][name] = check.sha(data)

    def test_missing_approval_or_fabricated_deployment_is_rejected(self):
        for k in ('ownerReleaseApproval', 'stableReleaseVerified', 'independentAccountVerified', 'deploymentVerified'):
            with self.subTest(k=k), self.assertRaisesRegex(ValueError, 'incorrect preview'):
                check.validate_inputs(self.root, dict(self.record, **{k: not self.record[k]}))
        with self.assertRaisesRegex(ValueError, 'incorrect preview'):
            check.validate_inputs(self.root, dict(self.record, status='published'))

    def test_release_authorization_cannot_transfer_to_a_different_build(self):
        for k in ('testedSource', 'testedPanelSha256', 'testedRuntimeSha256', 'approvedRecordDigest'):
            with self.subTest(k=k), self.assertRaisesRegex(ValueError, 'incorrect preview'):
                check.validate_inputs(self.root, dict(self.record, **{k: '0' * len(self.record[k])}))

    def test_wrong_bytes_or_relabeled_digest_cannot_pass(self):
        (self.root/check.PORTABLE).write_bytes(b'wrong')
        with self.assertRaisesRegex(ValueError, 'pinned preview'):
            check.validate_inputs(self.root, self.record)
        self.put_asset(check.PORTABLE, b'wrong')
        with self.assertRaisesRegex(ValueError, 'checksum does not'):
            check.validate_inputs(self.root, self.record)

    def test_published_307_change_cannot_be_reinterpreted_as_source_maintenance(self):
        (self.root/check.OLD_PORTABLE).write_bytes(b'not the released bundle')
        with self.assertRaisesRegex(ValueError, 'published bytes changed'):
            check.compare_public(self.root)
        with self.assertRaisesRegex(ValueError, 'base drift'):
            build(self.root/check.OLD_PORTABLE, self.root)

    def test_source_fingerprint_is_independent_of_candidate_zip_pins(self):
        with patch.object(check, 'tracked_skills', return_value=set()):
            with self.assertRaisesRegex(ValueError, 'fingerprint'):
                check.validate_inputs(self.root, self.record)

    def test_unknown_service_template_fails_closed(self):
        with self.assertRaises(ValueError):
            install_readonly_intake('export default {};')


if __name__ == '__main__':
    unittest.main()
