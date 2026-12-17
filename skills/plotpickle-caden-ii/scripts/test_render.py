import copy, json, tempfile, unittest
from pathlib import Path
from render import load_job

FIXTURE = Path(__file__).resolve().parents[1] / "references" / "synthetic-scene.json"

class JobTests(unittest.TestCase):
    def setUp(self):
        self.base = json.loads(FIXTURE.read_text())
    def read(self, job):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"scene.json"
            p.write_text(json.dumps(job))
            return load_job(p)
    def test_fixture_order_and_cast(self):
        cast,cues=self.read(self.base)
        self.assertEqual([cast[c["speaker"]] for c in cues],["Eleanor","Iris","Vincent","Iris","Eleanor"])
    def test_rejects_bad_jobs(self):
        for change in (
            lambda x:x["cast"].update(Mira="Vincent"),
            lambda x:x["cast"].update(Mira="Bruno"),
            lambda x:x["cues"][0].update(speaker="Unknown"),
            lambda x:x["cues"][0].update(text=" "),
            lambda x:x["cues"][0].update(text="x"*321),
            lambda x:x.update(cues=x["cues"]*20),
            lambda x:x.update(cues=[x["cues"][0]]*2),
        ):
            case=copy.deepcopy(self.base)
            change(case)
            with self.assertRaises(ValueError):
                self.read(case)

if __name__=="__main__":unittest.main()
