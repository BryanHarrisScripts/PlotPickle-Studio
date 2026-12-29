"""Original isolated fictional tests for the two industry labs."""
import importlib.util
import json
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("coverage",ROOT/"skills/plotpickle-reports/scripts/coverage-analysis.py")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def move(start,end,**kw):
    return dict({"current":True,"kind":"motion","status":"placed","verified":True,"start":start,"end":end},**kw)
def src(id,frames):
    return {"sourceId":id,"frames":frames,"verified":True,"eligible":True}
pspec=importlib.util.spec_from_file_location("performance",ROOT/"skills/plotpickle-reports/scripts/film-performance-analysis.py")
performance=importlib.util.module_from_spec(pspec);pspec.loader.exec_module(performance)
class FilmPerformance(unittest.TestCase):
    def test_compatible_range_and_unknowns(self):
        base={"titleId":"fictional-A","editionId":"fictional-cut","runId":"fictional-release","currency":"USD","nominalYear":2026,"status":"reported","source":"fictional source","observedDate":"2026-12-29"}
        gross=dict(base,territory="worldwide",amount=30)
        budget=dict(base,scope="production-only",low=10,high=15)
        self.assertEqual(performance.gross_production_cost_multiple(gross,budget),(2,3))
        self.assertIsNone(performance.gross_production_cost_multiple(dict(gross,territory="domestic"),budget))
        self.assertIsNone(performance.gross_production_cost_multiple(gross,dict(budget,currency="EUR")))
        self.assertIsNone(performance.gross_production_cost_multiple(gross,dict(budget,low=0)))
        self.assertIsNone(performance.gross_production_cost_multiple(gross,dict(budget,runId=None)))
        self.assertIsNone(performance.gross_production_cost_multiple(gross,dict(budget,source="")))
class Coverage(unittest.TestCase):
    def test_hybrid(self):
        d=m.evaluate({"mode":"fictional","finalFrames":43200,"generatedMotion":[src("g",25920)],"placements":[move(0,8640),move(8640,43200,kind="still")],"stillCandidateCount":19,"placedStillCount":11,"assumedMbps":8})
        self.assertEqual(d["generatedMotionRatio"],3); self.assertEqual(d["candidatePayloadEstimateMB"],1080); self.assertEqual(d["placedStillCount"],11)
        self.assertIsNone(d["capturedRatio"])
    def test_multicamera_and_duplicate(self):
        self.assertEqual(m.ratio(m.distinct_verified_frames([src("A",1440),src("B",1440),src("A",1440)]),1440),2)
        self.assertIsNone(m.distinct_verified_frames([src("A",1440),src("A",1439)]))
    def test_missing_zero_and_unverified(self):
        for num,den in [(1,0),(None,1),(1,None),(True,2)]: self.assertIsNone(m.ratio(num,den))
        self.assertIsNone(m.verified_interval_frames([move(0,72,verified=False)]))
        self.assertIsNone(m.distinct_verified_frames([dict(src("A",1440),verified=False)]))
    def test_revision_overlap(self):
        self.assertEqual(m.verified_interval_frames([move(0,72),move(24,96),move(96,120,current=False),move(0,24,kind="still")]),96)
    def test_store_dedup_and_partial(self):
        row={"store":"a","sha256":"a"*64,"bytes":100,"status":"verified"}
        p={"store":"b","transferId":"part1","bytes":10,"status":"partial"}
        s=m.verified_storage([row,row,dict(row,store="b"),p,p])
        self.assertEqual(s,{"durableBytes":200,"partialObservedBytes":10})
        self.assertIsNone(m.verified_storage([row,dict(row,bytes=99)])["durableBytes"])
    def test_estimation(self):
        self.assertEqual([m.estimated_payload_mb(8,k*24*60) for k in (6,18,36,54,72)],[360,1080,2160,3240,4320])
        self.assertIsNone(m.estimated_payload_mb(float("nan"),72))
        with self.assertRaises(ValueError):m.evaluate({"mode":"guess"})
    def test_course_and_skill_links(self):
        lesson=next(x for x in json.loads((ROOT/"skills/plotpickle-creative/data/learn/industry.json").read_bytes())["lessons"] if x["number"]==13)
        self.assertTrue(any(x["heading"]=="Optional: Film Performance and Shooting Ratio and Coverage Labs" for x in lesson["sections"]))
        self.assertIn("Film Performance Lab",(ROOT/"skills/plotpickle-pitch-deck/SKILL.md").read_text())
        for name in ("film-performance-lab","shooting-ratio-coverage-lab"):
            self.assertTrue((ROOT/f"skills/plotpickle-creative/references/{name}.md").exists())
            self.assertIn(name,(ROOT/"skills/plotpickle-reports/SKILL.md").read_text())
if __name__=="__main__":unittest.main()
