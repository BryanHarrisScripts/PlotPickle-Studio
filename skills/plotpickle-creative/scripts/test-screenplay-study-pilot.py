import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("pilot", Path(__file__).with_name("screenplay-study-pilot.py"))
pilot = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pilot)

class StudyPilot(unittest.TestCase):
    def setUp(self):
        self.packet = pilot.evidence(pilot.SOURCE_ID, pilot.DRAFT, "P05")
        self.setup = dict(sourceId=pilot.SOURCE_ID,draft=pilot.DRAFT,page=1,scene="S01",passage="P02",
                          quote="A two-note chime comes from the parcel shelf.")
        self.payoff = dict(sourceId=pilot.SOURCE_ID,draft=pilot.DRAFT,page=2,scene="S02",passage="P05",
                           quote="an old phone lights up: DRAWER CLOSED.")

    def test_exact_fixture_and_scope(self):
        self.assertEqual(self.packet["focus"], "P05")
        self.assertEqual(len(self.packet["evidence"]), 6)
        self.assertFalse(self.packet["projectMutated"])
        self.assertTrue(pilot.verify_citations(self.packet,[self.setup,self.payoff]))

    def test_mismatched_authorization(self):
        for source,draft in [(pilot.SOURCE_ID,"other draft"),("another-screenplay",pilot.DRAFT)]:
            with self.assertRaisesRegex(ValueError,"only the selected"):
                pilot.evidence(source,draft)

    def test_unknown_passage_does_not_supply_evidence(self):
        x=pilot.evidence(pilot.SOURCE_ID,pilot.DRAFT,"P99")
        self.assertEqual(x["status"],"unknown")
        self.assertEqual(x["evidence"],[])

    def test_fake_page_scene_and_quote_rejected(self):
        for changes in [dict(page=2),dict(scene="S02"),dict(quote="Nora built the alert herself."),dict(draft="v2"),dict(sourceId="another-screenplay"),dict(passage="P99")]:
            with self.subTest(changes=changes),self.assertRaises(ValueError):
                pilot.verify_citations(self.packet,[dict(self.setup,**changes)])

    def test_source_bytes_are_pinned(self):
        with TemporaryDirectory() as tmp:
            bad=Path(tmp)/"fixture.json"
            bad.write_bytes(pilot.SOURCE.read_bytes()+b"\n")
            with patch.object(pilot,"SOURCE",bad),self.assertRaisesRegex(ValueError,"pinned draft"):
                pilot.evidence(pilot.SOURCE_ID,pilot.DRAFT)

if __name__ == "__main__":
    unittest.main()
