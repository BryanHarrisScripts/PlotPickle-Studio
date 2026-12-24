import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
bridge_path=ROOT/'scripts'/'curriculum-bridge.py'
spec=importlib.util.spec_from_file_location('pp_bridge',bridge_path)
bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
class EmbeddedCurriculumAcceptance(unittest.TestCase):
    def setUp(self):
        self.index=bridge.load_manifest()
        self.base=ROOT/'data'/'learn'
    def test_all_declared_lessons_and_sources_have_real_content(self):
        rec=bridge.verified_library(self.index,self.base)
        self.assertEqual(len(rec), len(self.index["topics"]))
        self.assertEqual(sum(len(b['lessons']) for _,b in rec), self.index['lessonCount'])
        self.assertEqual(sum(len(l['sources']) for _,b in rec for l in b['lessons']), self.index['sourceCount'])
    def test_all_topic_files_match_recorded_sha256(self):
        manifest=json.loads((ROOT/'data'/'curriculum-package-manifest.json').read_text())
        for topic,item in manifest['sourceFiles'].items():
            blob=(self.base/item['file']).read_bytes()
            self.assertEqual(hashlib.sha256(blob).hexdigest(),item['sha256'],topic)
            self.assertEqual(bridge.git_blob_id(blob),item['gitBlobSha1'],topic)
    def test_retrieve_real_lessons_and_sections(self):
        rec=bridge.verified_library(self.index,self.base)
        lookup={(topic['id'],l['id']):l for topic,b in rec for l in b['lessons']}
        for key,head in [(('structure','24b-dynamic-scenes'),'The dynamic scene chain'),
                         (('character','characters-choice-proof'),'Build the evidence chain'),
                         (('dialogue','dialogue-subtext'),'The pressure system')]:
            lesson=lookup[key]
            self.assertTrue(any(s['heading']==head and len(' '.join(s.get('paragraphs',[])))>50 for s in lesson['sections']))
    def test_search_returns_canonical_lesson(self):
        rec=bridge.verified_library(self.index,self.base)
        hits=bridge.ranked_lessons(rec,'character pressure choice agency',10)
        self.assertIn(('character','characters-choice-proof'), {(r['topic'],r['lessonId']) for r in hits})
    def test_evolution_of_storytelling_flagship(self):
        records = bridge.verified_library(self.index, self.base)
        topic_id = 'evolution-of-storytelling'
        lesson_id = 'from-ancient-mythology-to-star-wars'
        _, topic = next(pair for pair in records if pair[0]['id'] == topic_id)
        lesson = next(item for item in topic['lessons'] if item['id'] == lesson_id)
        self.assertEqual(lesson['number'], 85)
        catalogue = bridge.embedded_catalog(self.index)
        entry = next(row for row in catalogue['lessons'] if (row['topic'], row['id']) == (topic_id, lesson_id))
        self.assertEqual((entry['number'], entry['title']), (lesson['number'], lesson['title']))
        hits = bridge.ranked_lessons(records, 'ancient mythology star wars', 5)
        self.assertEqual((hits[0]['topic'], hits[0]['lessonId']), (topic_id, lesson_id))
        self.assertTrue(any(s['heading'] == 'Review rubric' for s in lesson['sections']))
        self.assertIn('circular', lesson['exercise'])
        self.assertTrue(all(s['url'].startswith('https://') for s in lesson['sources']))
        self.assertEqual({s['id'].removeprefix(topic_id + '-') for s in lesson['sources']},
                         {'gilgamesh', 'popol-vuh', 'joyce-vico', 'joyce-archive', 'campbell', 'lucas', 'carr'})
    def test_audience_psychology_is_complete_and_source_scoped(self):
        records = bridge.verified_library(self.index, self.base)
        lookup = {(topic['id'], lesson['id']): lesson for topic, data in records for lesson in data['lessons']}
        audience = [lesson for (topic, _), lesson in lookup.items() if topic == 'audience-psychology']
        self.assertGreaterEqual(self.index['lessonCount'], 95)
        self.assertEqual(self.index['topicCount'], 17)
        self.assertEqual(self.index['lessonCount'], 116)
        for topic, expected in [('writing-craft-lab', range(103,111)), ('writers-through-history', range(111,117))]:
            self.assertEqual([l['number'] for (t,_),l in lookup.items() if t==topic], list(expected))
        self.assertEqual([lesson['number'] for lesson in audience], list(range(86, 95)))
        self.assertEqual(len(audience), 9)
        self.assertEqual(lookup[('audience-psychology','audience-information-gap')]['title'], 'A Question Worth Following')
        for lesson in audience:
            self.assertTrue(lesson['exercise'] and lesson['reflection'])
            self.assertEqual(len(lesson['reviewQuestions']), 2)
            self.assertTrue(all(src['url'].startswith('https://') and src['evidenceLimit'] for src in lesson['sources']))
            self.assertTrue(all((ref['topic'], ref['id']) in lookup for ref in lesson['relatedLessons']))
    def test_camera_viewpoint_lesson(self):
        records = bridge.verified_library(self.index, self.base)
        topic = next(data for item, data in records if item['id'] == 'visual-storytelling')
        lesson = next(item for item in topic['lessons'] if item['id'] == 'plan-the-move')
        self.assertEqual(lesson['number'], 95)
        self.assertEqual(len(lesson['sections']), 4)
        self.assertIn('not observable', lesson['sections'][2]['paragraphs'][0])
        self.assertIn('reference only', lesson['sources'][0]['usage'])
    def test_studio_audit_exercises_preserve_existing_lessons(self):
        rec=bridge.verified_library(self.index,self.base)
        lookup={(topic['id'],l['id']):l for topic,b in rec for l in b['lessons']}
        for key,number,phrase in [
            (('structure','24b-dynamic-scenes'),28,'next Block'),
            (('character','characters-choice-proof'),58,'neighbour’s claim'),
            (('audience-psychology','audience-information-gap'),88,'a new fact'),
        ]:
            lesson=lookup[key]
            sections=[s for s in lesson['sections'] if s['heading'].startswith('Studio exercise:')]
            self.assertEqual(lesson['number'],number)
            self.assertEqual(len(sections),1)
            self.assertIn(phrase,' '.join(sections[0]['paragraphs']))
        self.assertGreaterEqual(self.index['lessonCount'],95)
        self.assertGreaterEqual(self.index['topicCount'],15)
    def test_same_words_is_one_lesson_with_two_immutable_examples(self):
        records=bridge.verified_library(self.index,self.base)
        lesson=next(l for t,b in records if t['id']=='structure' for l in b['lessons']
                    if l['id']=='same-words-different-story')
        self.assertEqual(lesson['number'],96)
        catalogue=bridge.embedded_catalog(self.index)
        self.assertEqual(sum(row['id']==lesson['id'] for row in catalogue['lessons']),1)
        routes={s['heading'].split(':',1)[0]:s for s in lesson['sections'] if ':' in s['heading']}
        self.assertEqual(set(routes),{'ONCE','REEL'})
        for route,s in routes.items():
            self.assertEqual([p.split(': ',1)[0] for p in s['paragraphs']],list('ABCD'),route)
        self.assertIn("my mother's handwriting.",routes['ONCE']['paragraphs'][-1])
        self.assertIn('\nMARA: This was supposed to be my last show.',routes['REEL']['paragraphs'][-1])
        self.assertIn('outside both versions',lesson['sections'][-1]['paragraphs'][0])
    def test_offline_growth_preserves_previous_topic_bytes(self):
        before = bridge.load_manifest()
        expanded = copy.deepcopy(before)
        topic_id = "synthetic-curriculum-growth"
        name = topic_id + ".json"
        lesson = {"id": "one-more-lesson", "title": "Unpublished synthetic lesson",
                  "topic": topic_id, "number": before["lessonCount"] + 1,
                  "sources": [{"id": "synthetic-growth-original",
                               "content": "Original fixture for offline tests only."}]}
        content = (json.dumps({"schemaVersion": "2.0", "topic": {"id": topic_id},
                               "lessonCount": 1, "sourceCount": 1, "lessons": [lesson]}) + "\n").encode()
        expanded["topics"].append({"id": topic_id, "file": name, "lessons": 1, "sources": 1,
                                   "gitBlobSha1": bridge.git_blob_id(content)})
        for field in ("topicCount", "lessonCount", "sourceCount"):
            expanded[field] += 1
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            library = directory / "learn"
            shutil.copytree(bridge.EMBEDDED_LEARN_DIR, library)
            (library / name).write_bytes(content)
            index = directory / "index.json"
            index.write_text(json.dumps(expanded))
            records = bridge.verified_library(bridge.load_manifest(index), library)
            self.assertEqual(len(records), before["topicCount"] + 1)
            self.assertEqual(records[-1][1]["lessons"], [lesson])
            for entry in before["topics"]:
                path = entry["file"]
                self.assertEqual((library / path).read_bytes(), (bridge.EMBEDDED_LEARN_DIR / path).read_bytes())
            (library / name).unlink()
            with self.assertRaisesRegex(ValueError, "Missing or unsupported"):
                bridge.verified_library(bridge.load_manifest(index), library)

    def test_original_story_craft_coaching_exercises(self):
        rec = bridge.verified_library(self.index, self.base)
        lookup = {(topic['id'], lesson['id']): lesson
                  for topic, data in rec for lesson in data['lessons']}
        cases = [
            ('drafting', 'concept-to-draft', 5, 'Challenge the obvious', 'six distinct possibilities'),
            ('drafting', 'pickle-draft', 9, 'Reverse the question', 'would never reasonably do next'),
            ('structure', '24b-reflection', 26, 'Earn the ending', 'removing luck'),
        ]
        for topic, lesson_id, number, title, phrase in cases:
            lesson = lookup[(topic, lesson_id)]
            self.assertEqual(lesson['number'], number)
            sections = [section for section in lesson['sections']
                        if section['heading'] == 'Coaching exercise: ' + title]
            self.assertEqual(len(sections), 1)
            content = ' '.join(sections[0]['paragraphs'] + sections[0]['points'])
            self.assertIn(phrase, content)
            self.assertIn('Original practice:', content)
        guide = (ROOT / 'references' / 'learn-coaching.md').read_text(encoding='utf-8')
        for _, _, _, title, _ in cases:
            self.assertIn(title, guide)
        self.assertIn('Critique requests remain read-only', guide)
        self.assertIn('never unsolicited story or dialogue replacement', guide)

    def test_partial_library_fail_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)
            shutil.copy2(self.base/'character.json',d/'character.json')
            with self.assertRaisesRegex(ValueError,'Missing'):
                bridge.verified_library(self.index,d)
    def test_mutated_file_fail_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)
            for f in self.base.glob('*.json'):shutil.copy2(f,d/f.name)
            with (d/'character.json').open('ab') as f:f.write(b' ')
            with self.assertRaisesRegex(ValueError,'identity mismatch'):
                bridge.verified_library(self.index,d)
if __name__=='__main__':unittest.main()
