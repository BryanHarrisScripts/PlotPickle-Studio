"""Exercises the existing handoff boundary in an in-memory synthetic host.

This is test code, not a ChatGPT connection, authentication service, or adapter
shipped to a live provider. All identities, prompts and media are disposable.
"""
from copy import deepcopy
from hashlib import sha256
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("handoff", Path(__file__).resolve().parents[1] / "skills/plotpickle-assets/scripts/neutral-handoff.py")
handoff = importlib.util.module_from_spec(spec)
spec.loader.exec_module(handoff)


class SyntheticHost:
    def __init__(self):
        self.actor = "actor-a"
        self.conversation = "synthetic-chat"
        self.pin = {
            "projectId": "project-synthetic",
            "shotId": "shot-1",
            "revision": 1,
            "sourceSha256": "a" * 64,
            "correlationId": "request-1",
        }
        self.owner = "actor-a"
        self.approvals = {"locked-existing"}
        self.exposed = {}
        self.grants = set()
        self.used = set()
        self.assets_seen = set()

    def prepare(self, prompt):
        return {"status": "copyable-brief", "text": prompt, "projectMutated": False}

    def run(self, *, destination, consent, prompt):
        if self.actor != self.owner:
            raise ValueError("Project unavailable to this account")
        route = (self.actor, self.conversation, destination)
        capability = self.exposed.get(destination)
        if capability is None or capability[0] != "synthetic.image.preview":
            return self.prepare(prompt)
        if route not in self.grants:
            raise ValueError("No current host authorization")
        if not isinstance(consent, dict) or consent.get("route") != route:
            raise ValueError("No scoped user consent")
        task = handoff.build_task(self.pin, consent.get("task", {}), destination, prompt, [])
        key = (*route, task["correlationId"])
        if key in self.used:
            raise ValueError("Request already submitted")
        self.used.add(key)
        envelope = {
            "capability": "synthetic.image.preview",
            "correlationId": task["correlationId"],
            "prompt": task["prompt"],
        }
        # This callable is the host-owned mock in the test, not a network call.
        response, content = capability[1](envelope)
        if response.get("correlationId") != task["correlationId"]:
            raise ValueError("Response correlation mismatch")
        # Source metadata remains on the trusted host side, never in the mock request.
        receipt = {**response, **{k: task[k] for k in
                   ("projectId", "shotId", "revision", "sourceSha256", "destination")}}
        candidate = handoff.inspect_return(task, receipt, content, self.pin,
                                           self.assets_seen | self.approvals)
        self.assets_seen.add(candidate["assetId"])
        return candidate


class HostTests(unittest.TestCase):
    def setUp(self):
        self.host = SyntheticHost()
        self.prompt = "Synthetic scene: a closed door and an empty chair."
        self.destination = "mock-image"
        self.route = (self.host.actor, self.host.conversation, self.destination)
        self.consent = {"route": self.route, "task": {
            **self.host.pin,
            "destination": self.destination,
            "promptSha256": sha256(self.prompt.encode()).hexdigest(),
            "referenceHashes": [],
            "approved": True,
        }}
        self.calls = []
        self.media = b"\x89PNG\r\n\x1a\nsynthetic-only"
        self.return_changes = {}
        self.before = deepcopy(self.host.pin), set(self.host.approvals)

    def enable(self, kind="synthetic.image.preview"):
        self.host.exposed[self.destination] = (kind, self.mock)
        self.host.grants.add(self.route)

    def mock(self, request):
        self.calls.append(request)
        receipt = {"correlationId": request["correlationId"], "assetId": "synthetic-candidate",
                   "mediaType": "image/png", "sha256": sha256(self.media).hexdigest(),
                   "rightsStatus": "review-required"}
        return {**receipt, **self.return_changes}, self.media

    def run_task(self, **changes):
        return self.host.run(**{**{"destination": self.destination, "consent": self.consent,
                                   "prompt": self.prompt}, **changes})

    def test_no_optional_plugin_returns_copyable_brief(self):
        self.assertEqual(self.run_task()["status"], "copyable-brief")
        self.assertEqual(self.calls, [])
        self.assertEqual((self.host.pin, self.host.approvals), self.before)

    def test_wrong_capability_does_not_invoke_provider(self):
        self.enable("synthetic.text")
        self.assertEqual(self.run_task()["status"], "copyable-brief")
        self.assertEqual(self.calls, [])

    def test_visible_tool_without_current_host_grant_does_not_run(self):
        self.enable()
        self.host.grants.clear()
        with self.assertRaisesRegex(ValueError, "host authorization"):
            self.run_task()
        self.assertEqual(self.calls, [])

    def test_missing_or_different_consent_does_not_run(self):
        self.enable()
        for changes in ({"consent": None}, {"prompt": self.prompt + " Changed."}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                self.run_task(**changes)
        self.assertEqual(self.calls, [])

    def test_other_account_cannot_use_the_request_or_source(self):
        self.enable()
        self.host.actor = "actor-b"
        with self.assertRaisesRegex(ValueError, "Project unavailable"):
            self.run_task()
        self.assertEqual(self.calls, [])

    def test_wrong_conversation_does_not_reuse_grant_or_consent(self):
        self.enable()
        self.host.conversation = "other-synthetic-chat"
        self.host.grants.add((self.host.actor, self.host.conversation, self.destination))
        with self.assertRaisesRegex(ValueError, "scoped user consent"):
            self.run_task()
        self.assertEqual(self.calls, [])

    def test_minimum_payload_candidate_only_and_preservation(self):
        self.enable()
        result = self.run_task()
        self.assertEqual(set(self.calls[0]), {"capability", "correlationId", "prompt"})
        self.assertEqual(result["approval"], "pending")
        self.assertFalse(result["locked"])
        self.assertFalse(result["projectMutated"])
        self.assertEqual((self.host.pin, self.host.approvals), self.before)

    def test_unchanged_request_is_not_called_twice(self):
        self.enable()
        self.run_task()
        with self.assertRaisesRegex(ValueError, "already submitted"):
            self.run_task()
        self.assertEqual(len(self.calls), 1)

    def test_wrong_return_correlation_is_rejected(self):
        self.enable()
        self.return_changes["correlationId"] = "different-request"
        with self.assertRaisesRegex(ValueError, "correlation"):
            self.run_task()
        self.assertEqual(self.host.assets_seen, set())

    def test_bad_digest_is_rejected(self):
        self.enable()
        self.return_changes["sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            self.run_task()
        self.assertEqual(self.host.assets_seen, set())

    def test_existing_locked_asset_is_never_replaced(self):
        self.enable()
        self.return_changes["assetId"] = "locked-existing"
        with self.assertRaisesRegex(ValueError, "duplicate asset"):
            self.run_task()
        self.assertEqual((self.host.pin, self.host.approvals), self.before)


if __name__ == "__main__":
    unittest.main()
