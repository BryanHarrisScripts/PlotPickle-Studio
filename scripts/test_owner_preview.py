#!/usr/bin/env python3
"""Regression tests for the explicit preview boundary; no network or publication."""
from pathlib import Path
from tempfile import TemporaryDirectory
import copy,json,unittest
from unittest.mock import patch
from verify_owner_preview import BASE, OWNER, VERSION, TAG, PORTABLE, CLOUD, inspect_preview

E={'schema':'plotpickle.owner-preview.v1','productVersion':VERSION,'releaseTag':TAG,'releaseType':'developer-preview','ownerObserved':OWNER,'independentAccountVerified':False,'stableReleaseVerified':False,'legacyOAuthCoordinated':False,'latestStable':'3.0.0','assets':{PORTABLE:'x',CLOUD:'y'},'assetSourceCommit':'388c34a7483b5ee62405969b09a47fc9b1a0e10d'}
class Boundary(unittest.TestCase):
    def reject(self,changed,expected):
        with TemporaryDirectory() as d:
            root=Path(d); (root/BASE).mkdir(parents=True)
            e=copy.deepcopy(E);e.update(changed); (root/BASE/'preview-evidence.json').write_text(json.dumps(e))
            with patch('verify_owner_preview.audit_candidate',return_value={'errors':{},'coordinatedRelease':'blocked','strictSource':'failed','strictCoordination':'failed','packageSha256':'x'}):
                with self.assertRaisesRegex(ValueError,expected): inspect_preview(root,root,root)
    def test_independent_claim_rejected(self): self.reject({'independentAccountVerified':True},'may not claim')
    def test_stable_claim_rejected(self): self.reject({'stableReleaseVerified':True},'may not claim')
    def test_legacy_coordinated_claim_rejected(self): self.reject({'legacyOAuthCoordinated':True},'may not claim')
    def test_wrong_scope_rejected(self): self.reject({'releaseType':'stable'},'wrong preview scope')
    def test_wrong_tag_rejected(self): self.reject({'releaseTag':'v3.0.1'},'wrong preview scope')
    def test_missing_observation_rejected(self): self.reject({'ownerObserved':dict(OWNER,nativeSidebarObserved=False)},'runtime readback')
    def test_portable_digest_drift_rejected(self): self.reject({'assets':{PORTABLE:'wrong',CLOUD:'y'}},'portable digest drift')
    def test_asset_source_pin_drift_rejected(self): self.reject({'assetSourceCommit':'latest'},'source is not pinned')
    def test_strict_boundary_must_fail(self):
        with TemporaryDirectory() as d:
            root=Path(d); (root/BASE).mkdir(parents=True); (root/BASE/'preview-evidence.json').write_text(json.dumps(E))
            with patch('verify_owner_preview.audit_candidate',return_value={'errors':{},'coordinatedRelease':'verified','strictSource':'verified','strictCoordination':'verified'}):
                with self.assertRaisesRegex(ValueError,'strict stable boundary'): inspect_preview(root,root,root)
if __name__=='__main__':unittest.main()
