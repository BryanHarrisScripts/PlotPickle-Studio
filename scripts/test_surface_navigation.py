"""Keep the single native Studio sitemap aligned with the versioned route contract."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class SurfaceNavigationTest(unittest.TestCase):
    def distribution_version(self, version, readme):
        # Until the candidate is locked, live links and planned destinations must
        # independently match the approved production and prospective releases.
        ledger = json.loads((ROOT / "skills/plotpickle-release-lock/references/release-index.v1.json").read_bytes())
        if version != "3.1.17" or ledger["currentVersion"] == version:
            return version
        self.assertEqual(ledger["currentVersion"], "3.1.16")
        plan = json.loads((ROOT / "releases/3.1.17-preview/distribution-plan.json").read_bytes())
        self.assertEqual((plan["phase"], plan["production"], plan["candidate"], plan["tag"], plan["publish"]),
                         ("QA", "3.1.15", version, f"v{version}-preview.1", False))
        self.assertIn("**In QA**", readme)
        self.assertNotIn(f"/releases/download/v{version}", readme)
        self.assertNotIn("/releases/download/v3.1.16", readme)
        self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        base = "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/" + plan["tag"] + "/"
        names = [f"PlotPickle-Studio-{version}.zip", f"PlotPickle-Studio-{version}-cloud-install-kit-preview.zip",
                 "SHA256SUMS.txt", "SHA256SUMS-cloud-install-kit-preview.txt"]
        self.assertEqual(plan["assets"], {n: base + n for n in names})
        return plan["production"]

    def test_single_readme_sitemap_uses_contract_labels_and_order(self):
        contract = json.loads((ROOT / "config/surface-navigation.v2.json").read_text(encoding="utf-8"))
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        version = json.loads((ROOT / "plugin.json").read_text(encoding="utf-8"))["version"]
        sitemaps = re.findall(r"```text\n(PLOTPICKLE STUDIO · CHATGPT \+ ELARA.*?)```", readme, re.S)
        self.assertEqual(len(sitemaps), 1)
        self.assertNotIn("ELARA IN WORKSPACE ·", readme)
        self.assertNotIn("ELARA IN CHAT ·", readme)
        sitemap = sitemaps[0]
        self.assertEqual(re.findall(r"│   [├└]── [0-9]+\. (.+?) · ", sitemap),
                         [card["label"] for card in contract["cards"]])
        if "navAmendment353" in contract:
            expected={"Create":"Terminology, Outline, Structure, Treatment, Screenplay","Design":"Style, Characters, Wardrobe, World","Assets":"Casting, Motion, Foley, Music, Posters","Edit":"Editor, Voices, Grade","Control":"Shots, Camera","Share":"Bible, Pitch, Export"}
            self.assertEqual(dict(re.findall(r"│   [├└]── (Create|Design|Assets|Edit|Control|Share): (.+)", sitemap)), expected)
            self.assertRegex(sitemap,r"Studio rail . Home, Library, Learn, Elara, Plugins, Reports")
            self.assertRegex(sitemap,r"Oversight . Audit, Live Read, Graph, Production, Continuity, Delivery, Share")
            self.assertGreater(sitemap.index("Share: Bible"),sitemap.index("Oversight "))
            self.assertEqual(contract["navAmendment353"]["oversightShare"],["Bible","Pitch","Export"])
        elif "navLabelAmendment337" in contract:
            self.assertEqual(contract["navLabelAmendment337"]["topLevel"],{"Control":"Oversight"})
            self.assertEqual(contract["navLabelAmendment337"]["workspaceGroups"],{"Quality Control":"Control"})
            expected={"Create":"Outline, Structure, Treatment, Screenplay","Design":"Style, Characters, Wardrobe, World","Assets":"Casting, Motion, Foley, Music, Posters","Edit":"Editor, Voices, Grade" if "navPlacementAmendment339" in contract else "Editor, Voices","Control":"Shots, Camera" if "navPlacementAmendment339" in contract else "Shots, Camera, Grade, AudioMix","Share":"Bible, Pitch, Export"}
            self.assertEqual(dict(re.findall(r"│   [├└]── (Create|Design|Assets|Edit|Control|Share): (.+)", sitemap)), expected)
            self.assertIn("Oversight · Audit, Live Read, Graph, Production, Continuity, Delivery",sitemap)
            self.assertIn("Delivery: Rights, Provenance, Captions, Credits",sitemap)
            self.assertIn("Studio rail · Home, Elara, Learn, Library, Plugins, Reports", sitemap)
            self.assertEqual(contract["navAmendment332"]["workspaceStandalone"],"StoryMap")
        elif contract.get("navAmendment332", {}).get("displayAliases", {}).get("Story")=="Outline":
            expected={"Create":"Outline, Structure, Treatment, Screenplay","Design":"Style, Characters, Wardrobe, World","Assets":"Casting, Motion, Foley, Music, Posters","Edit":"Editor, Voices","Quality Control":"Shots, Camera, Grade, AudioMix","Share":"Bible, Pitch, Export"}
            self.assertEqual(dict(re.findall(r"│   [├└]── (Create|Design|Assets|Edit|Quality Control|Share): (.+)", sitemap)), expected)
            self.assertIn("Delivery: Rights, Provenance, Captions, Credits",sitemap)
            self.assertEqual(contract["navAmendment332"]["controlGroups"]["Delivery"],["Rights","Provenance","Captions","Credits"])
            self.assertIn("Studio rail · Home, Elara, Learn, Library, Plugins, Reports", sitemap)
            self.assertEqual(contract["navAmendment332"]["workspaceStandalone"],"StoryMap")
        elif "navAmendment332" in contract:
            expected = {
                "Create": "Story, Bible, Structure, Treatment, Screenplay",
                "Design": "Style, Characters, Wardrobe, World",
                "Assets": "Casting, Motion, Foley, Music",
                "Edit": "Editor, Voices",
                "Quality Control": "Shots, Camera, Grade, AudioMix",
                "Share": "Posters, Pitch, Export",
            }
            self.assertEqual(dict(re.findall(r"│   [├└]── (Create|Design|Assets|Edit|Quality Control|Share): (.+)", sitemap)), expected)
            self.assertIn("Studio rail · Home, Elara, Learn, Library, Plugins, Reports", sitemap)
            self.assertIn("Audit, Live Read, Graph, Production, Continuity, Delivery", sitemap)
            self.assertEqual(contract["navAmendment332"]["workspaceStandalone"], "StoryMap")
        else:
            expected = {
                "Develop": "Story (First Read), Structure, Bible, Treatment, Screenplay",
                "Design": "Lookbook, Characters, Wardrobe, World",
                "Make": "Voices (PickleScratch), Motion",
                "Edit": "Editor, Voices (PickleFinal), Foley, Music",
                "Share": "Posters, Pitch, Export (PicklePack)",
            }
            self.assertEqual(dict(re.findall(r"│   [├└]── (Develop|Design|Make|Edit|Share): (.+)", sitemap)), expected)
        self.assertIn("native ChatGPT conversation alongside the workspace", sitemap)

    def test_hosted_reports_and_public_v1_contract_remain_distinct(self):
        public = json.loads((ROOT / "config/surface-navigation.v1.json").read_text(encoding="utf-8"))
        hosted = json.loads((ROOT / "config/surface-navigation.v2.json").read_text(encoding="utf-8"))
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

    def test_current_navigation_uses_manifest_instead_of_previous_preview(self):
        import runpy
        resolver = runpy.run_path(str(ROOT / "skills/plotpickle-surface-library/scripts/resolve_surface.py"))
        version = json.loads((ROOT / "plugin.json").read_bytes())["version"]
        self.assertEqual(resolver["resolve"]("HOME")["pluginRelease"], version)
        for path in (ROOT / "skills").glob("*/SKILL.md"):
            self.assertNotRegex(path.read_text(encoding="utf-8"),
                                r"(?:Current release|native Studio) 3\.0\.[0567]\b", str(path))
        health = (ROOT / "skills/plotpickle-release-lock/references/system-health.md").read_text(encoding="utf-8")
        self.assertIn("six-card order", health)
        self.assertIn("developer preview separately", health)

    def test_installed_path_keeps_users_in_chat_and_downloads_on_exact_preview(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        installed = readme.split("### Already installed?", 1)[1].split("### Clean cloud installation", 1)[0]
        self.assertIn("Open Studio Home", installed)
        self.assertIn("continue in chat", installed)
        self.assertNotRegex(readme, r"https://plotpickle\.com/(?:studio|home)\b")
        version = json.loads((ROOT / 'plugin.json').read_text(encoding='utf-8'))['version']
        version = self.distribution_version(version, readme)
        self.assertIn(f"**{version} developer preview**", readme)
        if version == "3.1.60":
            self.assertIn("**PlotPickle Studio 3.1.59** is the last coordinated service, website and installed-plugin baseline.", readme)
            self.assertIn("Production deployment, device acceptance and full release synchronization remain pending.", readme)
            self.assertIn("prospective GitHub 3.1.60 prerelease files are separate", readme)
            self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        elif version == "3.1.59":
            self.assertIn("**PlotPickle Studio 3.1.58** is the last coordinated service, website and installed-plugin baseline.", readme)
            self.assertIn("Production deployment, device acceptance and full release synchronization remain pending.", readme)
            self.assertIn("prospective GitHub 3.1.59 prerelease files are separate", readme)
            self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        elif version == "3.1.58":
            self.assertIn("**PlotPickle Studio 3.1.57** is the last coordinated service, website and installed-plugin baseline.", readme)
            self.assertIn("Production deployment, device acceptance and full release synchronization remain pending.", readme)
            self.assertIn("prospective GitHub 3.1.58 prerelease files are separate", readme)
            self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        elif version == "3.1.57":
            # Exact prospective qualified preview is not a coordinated deployment.
            self.assertIn("**PlotPickle Studio 3.1.56** is the last coordinated service, website and installed-plugin baseline.", readme)
            self.assertIn("Production deployment, device acceptance and full release synchronization remain pending.", readme)
            self.assertIn("prospective GitHub 3.1.57 prerelease files are separate", readme)
            self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        elif version == "3.1.56":
            # The locked preview is not yet a coordinated deployment.
            self.assertIn("**PlotPickle Studio 3.1.55** is the last coordinated service, website and installed-plugin baseline.", readme)
            self.assertIn("Production deployment, device acceptance and full release synchronization remain pending.", readme)
            self.assertIn("prospective GitHub 3.1.56 prerelease files are separate", readme)
            self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        elif version == "3.1.55":
            # A qualified owner-only runtime rollout is intentionally distinct from
            # coordinated public/device acceptance. Do not assert a false live version.
            self.assertIn("**PlotPickle Studio 3.1.54** is the last coordinated service, website and installed-plugin baseline.", readme)
            self.assertIn("Device acceptance and full release synchronization remain pending.", readme)
            self.assertIn("GitHub 3.1.55 prerelease files are separate", readme)
            self.assertNotIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        else:
            self.assertIn(f"**PlotPickle Studio {version}** is the current service version", readme)
        if version == "3.1.60" and json.loads((ROOT / "skills/plotpickle-release-lock/references/release-index.v1.json").read_text(encoding="utf-8"))["releases"][-1]["state"] == "TESTED":
            self.assertIn(f"**Unpublished {version} candidate:**", readme)
        else:
            self.assertNotIn(f"Unpublished {version}", readme)
        self.assertEqual(readme.count(f"/releases/download/v{version}"), 4)
        self.assertIn("/releases/tag/v3.0.14-preview.1", readme)
        self.assertNotIn("/releases/download/v3.0.14", readme)
        for path in ("plotpickle-developer-architecture", "plotpickle-studio-architecture-workflow",
                     "plotpickle-creative-workflow"):
            svg = (ROOT / "assets" / (path+".svg")).read_text(encoding="utf-8")
            self.assertNotIn(version, svg)
            self.assertNotIn("3.0.14", svg)

    def test_cloud_preview_and_legacy_downloads_are_distinct(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("PlotPickle-Studio-3.0.0-cloud-install-kit-preview.zip", readme)
        self.assertIn("SHA256SUMS-cloud-install-kit-preview.txt", readme)
        self.assertIn("not a direct Plugin Creator upload", readme)
        self.assertIn("A fresh independent Plus-account cloud installation has NOT been verified", readme)
        self.assertIn("v3.0.1-preview.1", readme)
        self.assertIn("116 lessons, 17 topics and 51 skills", readme)
        version = json.loads((ROOT / "plugin.json").read_text(encoding="utf-8"))["version"]
        version = self.distribution_version(version, readme)
        for asset in (f"PlotPickle-Studio-{version}.zip", f"PlotPickle-Studio-{version}-cloud-install-kit-preview.zip",
                      "SHA256SUMS.txt", "SHA256SUMS-cloud-install-kit-preview.txt"):
            self.assertEqual(readme.count(f"/releases/download/v{version}-preview.1/"+asset+")"), 1)
        self.assertIn("stable public release remains 3.0.0", readme)
        self.assertIn("does **not** create the new private cloud app", readme)


if __name__ == "__main__":
    unittest.main()
