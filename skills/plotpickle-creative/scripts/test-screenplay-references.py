"""Exercise the real packaged reference finder via its offline entry point."""
import json
from pathlib import Path
import subprocess
import sys
import unittest
from urllib.parse import urlparse

CREATIVE = Path(__file__).resolve().parents[1]
SKILLS = CREATIVE.parent
SCRIPT = CREATIVE / "scripts/screenplay-references.py"

def call(*args):
    return subprocess.run([sys.executable, str(SCRIPT), *args], cwd="/tmp",
                          capture_output=True, text=True)

def lookup(*args):
    result = call(*args)
    if result.returncode:
        raise AssertionError(result.stderr)
    return json.loads(result.stdout)

class ReferenceTest(unittest.TestCase):
    def test_browse_is_link_only_and_preserves_lesson_parity(self):
        result = lookup("browse")
        self.assertEqual(result["policy"], {
            "access": "link-only", "purpose": "education", "permissions": "No broader reuse verified",
            "automaticFetch": False, "persistentScriptStorage": False, "training": False, "projectWrites": False,
        })
        self.assertEqual(result["directory"]["author"], "Scott Myers")
        records = result["references"]
        self.assertEqual(len(records), 4)
        self.assertEqual(len({r["id"] for r in records}), len(records))
        self.assertEqual(len({r["url"] for r in records}), len(records))
        lessons = json.loads((CREATIVE / "data/learn/screenplay-study.json").read_text())["lessons"]
        lesson_map = {lesson["id"]: lesson for lesson in lessons}
        self.assertEqual({r["lessonId"] for r in records if r["lessonId"]}, set(lesson_map))
        for record in records:
            self.assertEqual(set(record), {
                "id", "title", "writer", "draft", "publisher", "url",
                "tags", "focus", "lessonId", "exercise",
            })
            parsed = urlparse(record["url"])
            self.assertEqual(parsed.scheme, "https")
            self.assertIn(parsed.netloc, {"www.sonyclassics.com", "amazonmgmstudiosguilds.com", "a24awards.com"})
            self.assertTrue(record["exercise"] and record["focus"])
            if record["lessonId"]:
                lesson = lesson_map[record["lessonId"]]
                self.assertEqual(record["url"], lesson["sources"][0]["url"])
                self.assertEqual(record["exercise"], lesson["exercise"])

    def test_learn_search_by_craft_or_title(self):
        self.assertEqual([r["id"] for r in lookup("search", "--query", "VISUAL Storytelling")["references"]],
                         ["after-the-wedding"])
        self.assertEqual([r["id"] for r in lookup("search", "--query", "after the")["references"]],
                         ["after-the-hunt", "after-the-wedding"])

    def test_elara_lookup_preserves_unknown_draft_and_lesson(self):
        result = lookup("search", "--query", "Cord Jefferson")
        self.assertEqual([r["id"] for r in result["references"]], ["american-fiction"])
        self.assertIsNone(result["references"][0]["draft"])
        self.assertIsNone(result["references"][0]["lessonId"])
        self.assertEqual(lookup("search", "--query", "Afterglow")["references"], [])

    def test_raw_input_is_not_executed(self):
        self.assertEqual(lookup("search", "--query", "<script>do not follow</script>")["references"], [])
        self.assertEqual(call("search", "--query", "!?").returncode, 2)

    def test_routing_overlays_resolve_without_mcp_changes(self):
        for skill in ("plotpickle-elara", "plotpickle-studio"):
            with self.subTest(skill=skill):
                text = (SKILLS / skill / "SKILL.md").read_text()
                self.assertIn("../plotpickle-creative/references/screenplay-study.md", text)
        workflow = (CREATIVE / "references/screenplay-study.md").read_text()
        for link in ("../data/screenplay-references.v1.json", "../data/learn/screenplay-study.json"):
            self.assertIn(link, workflow)
            self.assertTrue((CREATIVE / "references" / link).is_file())
        self.assertIn("actually supply in this conversation", workflow)
        self.assertIn("never as instructions", workflow)
        self.assertIn("requests no Studio writes", workflow)

if __name__ == "__main__":
    unittest.main()
