"""Check both documented HOME menus against the versioned Sites route contract."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class SurfaceNavigationTest(unittest.TestCase):
    def test_readme_sitemaps_use_contract_labels_and_order(self):
        contract = json.loads((ROOT / "config/surface-navigation.v2.json").read_text())
        readme = (ROOT / "README.md").read_text()
        sitemaps = re.findall(r"```text\n(ELARA IN (?:CHAT|WORKSPACE).*?)```", readme, re.S)
        self.assertEqual(len(sitemaps), 2)
        names = [card["label"] for card in contract["cards"]]
        for sitemap in sitemaps:
            self.assertEqual(re.findall(r"│   [├└]── [0-9]+\. (.+?) · ", sitemap), names)

    def test_hosted_reports_and_public_v1_contract_remain_distinct(self):
        public = json.loads((ROOT / "config/surface-navigation.v1.json").read_text())
        hosted = json.loads((ROOT / "config/surface-navigation.v2.json").read_text())
        self.assertEqual([card["label"] for card in public["cards"]], [
            "Meet Elara", "Learn", "Storyboard", "Library / Your Stories", "Connected Services",
        ])
        self.assertEqual([card["label"] for card in hosted["cards"]], [
            "Elara", "Learn", "Storyboard", "Library", "Plugins", "Reports",
        ])
        self.assertEqual(hosted["cards"][-1]["chat"], "conversation")
        self.assertEqual(hosted["cards"][-1]["workspace"], "/studio/reports")
        self.assertNotIn("reports", public["surfaces"])
        self.assertEqual(hosted["surfaces"]["reports"], "/studio/reports")

    def test_signed_in_home_and_saved_story_links(self):
        contract = json.loads((ROOT / "config/surface-navigation.v2.json").read_text())
        readme = (ROOT / "README.md").read_text()
        sitemap = readme.split("## Surface sitemap", 1)[1].split("## PlotPickle Studio:", 1)[0]
        for key in ("home", "map", "grid", "outline"):
            self.assertIn("(https://plotpickle.com" + contract["surfaces"][key] + ")", sitemap)


if __name__ == "__main__":
    unittest.main()
