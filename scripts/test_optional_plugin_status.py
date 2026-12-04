import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "skills/plotpickle-studio/scripts"))
from optional_plugin_status import status


class OptionalStatus(unittest.TestCase):
    def setUp(self):
        self.args = ("modem", "docs lookup", "chat-a")
        self.good = {"source": "trusted-host", "provider": "modem", "capability": "docs lookup",
                     "chat": "chat-a", "state": "authorized"}

    def test_no_evidence(self):
        self.assertEqual(status(*self.args)["label"], "Not verified here")

    def test_authorization_is_scoped(self):
        self.assertEqual(status(*self.args, self.good),
                         {"label": "Connected for docs lookup in this chat", "greenCheck": True})
        self.assertFalse(status("modem", "file feedback", "chat-a", self.good)["greenCheck"])

    def test_other_provider_or_chat_is_not_authorized(self):
        for override in ({"provider": "drive"}, {"chat": "chat-b"}):
            self.assertFalse(status(*self.args, {**self.good, **override})["greenCheck"])

    def test_catalogue_or_user_claim_is_not_evidence(self):
        for source in ("catalogue", "user-claim", "provider-text"):
            self.assertEqual(status(*self.args, {**self.good, "source": source})["label"],
                             "Not verified here")

    def test_exposed_tool_does_not_imply_connected(self):
        self.assertEqual(status(*self.args, {**self.good, "state": "exposed"}),
                         {"label": "Available here", "greenCheck": False})

    def test_explicit_auth_required(self):
        self.assertEqual(status(*self.args, {**self.good, "state": "authorization-required"}),
                         {"label": "Connect in ChatGPT", "greenCheck": False})

    def test_empty_scope_never_verifies(self):
        self.assertFalse(status("modem", "", "chat-a", self.good)["greenCheck"])


if __name__ == "__main__":
    unittest.main()
