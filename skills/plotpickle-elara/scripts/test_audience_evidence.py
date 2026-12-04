import copy
import unittest
from audience_evidence import review_evidence

class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.passages = [{"id": "excerpt-1", "text": "June notices tomorrow's date."}]
        self.findings = [{"passageId": "excerpt-1", "cue": "tomorrow's date", "prediction": 99}]
        self.pin = {"projectId": "fictional", "sourceRevision": 2, "ppfSha256": "a" * 64}

    def test_excerpt_exact_and_no_predictions(self):
        self.assertEqual(review_evidence(self.passages, self.findings, scope="excerpt"),
                         {"status": "grounded", "findings": [
                             {"passageId": "excerpt-1", "cue": "tomorrow's date", "scope": "excerpt"}]})

    def test_invented_reference_and_wrong_quote(self):
        f = [{"passageId": "invented", "cue": "June"}, {"passageId": "excerpt-1", "cue": "today"},
             {"passageId": "excerpt-1", "cue": " "}]
        self.assertEqual(review_evidence(self.passages, f, scope="excerpt")["status"], "no_supported_findings")

    def test_missing_evidence(self):
        self.assertEqual(review_evidence([], self.findings, scope="excerpt")["status"], "unavailable")

    def test_duplicate_passage_ids(self):
        self.assertEqual(review_evidence(self.passages * 2, self.findings, scope="excerpt")["status"], "unavailable")

    def test_same_source_read_only(self):
        before = copy.deepcopy((self.passages, self.findings, self.pin))
        result = review_evidence(self.passages, self.findings, scope="saved", expected=self.pin, actual=self.pin)
        self.assertEqual(result["status"], "grounded")
        self.assertEqual(before, (self.passages, self.findings, self.pin))

    def test_reject_stale_wrong_project_and_wrong_digest(self):
        for k, v in [("sourceRevision", 1), ("projectId", "another"), ("ppfSha256", "b" * 64)]:
            with self.subTest(k=k):
                self.assertEqual(review_evidence(self.passages, self.findings, scope="saved", expected=self.pin,
                                                actual={**self.pin, k: v}),
                                 {"status": "source_mismatch", "findings": []})

    def test_missing_or_malformed_binding(self):
        for actual in (None, {**self.pin, "sourceRevision": True}, {**self.pin, "ppfSha256": "z" * 64}):
            self.assertEqual(review_evidence(self.passages, self.findings, scope="saved", expected=self.pin, actual=actual),
                             {"status": "unavailable", "findings": []})

    def test_at_most_three_findings(self):
        self.assertEqual(len(review_evidence(self.passages, self.findings * 4, scope="excerpt")["findings"]), 3)

if __name__ == "__main__":
    unittest.main()
