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
        self.assertEqual(self.index['topicCount'], 15)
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
