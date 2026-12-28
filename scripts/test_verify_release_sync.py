import hashlib
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from package_studio_download import ROOT, package
from verify_release_sync import LEDGER, MCP, REPO_API, Unavailable, audit, release_paths, verify_readme, verify_zip
from verify_release_candidate import audit_candidate


class ReleaseSyncTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.artifacts = Path(cls.temp.name) / "artifacts"
        cls.artifacts.mkdir()
        cls.fixture_root = Path(cls.temp.name) / "coordinated-fixture"
        cls.fixture_root.mkdir()
        cls.version = json.loads((ROOT / "plugin.json").read_bytes())["version"]
        # The public release is not necessarily coordinated while a draft is under review.
        # Use an explicitly synthetic coordinated source fixture for unit tests; the actual
        # checked-out source is verified independently below and by the strict workflow.
        cls.workspace_version = cls.version
        cls.zip = package(cls.artifacts, f"v{cls.version}")
        cls.original = cls.zip.read_bytes()
        cls.sums = (cls.artifacts / "SHA256SUMS.txt").read_bytes()
        cls.name, cls.link, cls.sum_link = release_paths(cls.version)
        cls.fixture_root.joinpath(LEDGER).parent.mkdir(parents=True)
        cls.fixture_root.joinpath(LEDGER).write_text(json.dumps({"currentVersion": cls.version,
            "releases": [{"version": cls.version, "state": "LOCKED"}]}))
        for relative in ("plugin.json", ".codex-plugin/plugin.json", "mcp.json", ".mcp.json"):
            target = cls.fixture_root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes((ROOT / relative).read_bytes())
        cls.fixture_root.joinpath("README.md").write_text(cls.coordinated_readme(cls.version))

    @classmethod
    def coordinated_readme(cls, workspace_version):
        hosted_rows = (f"| Hosted PlotPickle Studio and MCP | **{cls.version}** | Synthetic fixture |"
                       if workspace_version == cls.version else
                       f"| Hosted PlotPickle Studio | **{workspace_version}** | Synthetic fixture |\n"
                       f"| MCP connection | **{cls.version}** | Synthetic fixture |")
        return ("## Public downloads\n"
                f"| Private PlotPickle Studio plugin | **{cls.version}** | Synthetic fixture |\n"
                f"{hosted_rows}\n"
                f"| Public GitHub ZIP | **{cls.version}** | [Download the ZIP]({cls.link}) · [SHA-256]({cls.sum_link}) |\n")

    def fake_fetch(self, url, size):
        tag = f"v{self.version}"
        if url == f"{REPO_API}/releases/tags/{tag}":
            return json.dumps({"tag_name": tag, "draft": False, "prerelease": False,
                               "assets": [{"name": self.name}, {"name": "SHA256SUMS.txt"}]}).encode()
        if url == f"{REPO_API}/git/ref/tags/{tag}":
            return json.dumps({"ref": f"refs/tags/{tag}",
                               "object": {"type": "commit", "sha": "a" * 40}}).encode()
        return {self.link: self.original, self.sum_link: self.sums}.get(
            url, (f'<a href="{self.link}">Download Studio</a>'
                  f'<p class="pp-shared-footer__version">PlotPickle release v{self.workspace_version} · Notes</p>').encode())

    def test_source_candidate_and_both_public_surfaces(self):
        r = audit(self.fixture_root, self.artifacts, self.version, True, self.version, self.fake_fetch)
        self.assertEqual(r["errors"], {})
        for key in ("source", "candidate", "privatePlugin", "publicDownload", "website"):
            self.assertEqual(r[key], "verified")

    def test_coordinated_audit_requires_independent_readback(self):
        r = audit(self.fixture_root, self.artifacts, self.version, True, self.version, self.fake_fetch,
                  hosted_version=self.version, hosted_mcp=MCP, expected_tag_sha="a" * 40,
                  require_coordinated=True)
        self.assertEqual(r["coordination"], "verified")
        self.assertEqual(r["errors"], {})
        self.assertTrue(r["approvedSourceCompared"])

    def test_no_hosted_readback_cannot_pass_coordination(self):
        r = audit(self.fixture_root, self.artifacts, self.version, True, self.version, self.fake_fetch,
                  expected_tag_sha="a" * 40, require_coordinated=True)
        self.assertEqual(r["hostedMcp"], "not_checked")
        self.assertEqual(r["coordination"], "failed")
        self.assertIn("hostedMcp", r["errors"]["coordination"])

    def test_hosted_endpoint_or_version_drift(self):
        for version, url in (("0.0.1", MCP), (self.version, "https://example.org/mcp")):
            with self.subTest(version=version, url=url):
                r = audit(self.fixture_root, self.artifacts, self.version, hosted_version=version, hosted_mcp=url)
                self.assertEqual(r["hostedMcp"], "failed")

    def test_wrong_approved_tag_commit(self):
        r = audit(self.fixture_root, self.artifacts, self.version, True, fetch=self.fake_fetch, expected_tag_sha="b" * 40)
        self.assertEqual(r["githubRelease"], "failed")
        self.assertFalse(r["approvedSourceCompared"])
        self.assertEqual(r["publicDownload"], "verified")

    def test_draft_release_metadata_cannot_pass(self):
        def draft(url, size):
            data = self.fake_fetch(url, size)
            if "/releases/tags/" in url:
                meta = json.loads(data)
                meta["draft"] = True
                return json.dumps(meta).encode()
            return data
        r = audit(self.fixture_root, self.artifacts, self.version, True, fetch=draft)
        self.assertEqual(r["githubRelease"], "failed")

    def test_private_version_mismatch(self):
        r = audit(self.fixture_root, self.artifacts, self.version, private_version="0.0.1")
        self.assertEqual(r["privatePlugin"], "failed")
        self.assertEqual(r["candidate"], "verified")

    def test_readme_requires_exact_clickable_current_downloads(self):
        readme = (self.fixture_root / "README.md").read_text(encoding="utf-8")
        verify_readme(readme, self.version, self.link, self.sum_link, workspace_version=self.workspace_version)
        _, old_zip, old_sum = release_paths("0.0.1")
        cases = {
            "stale ZIP": readme.replace(self.link, old_zip),
            "stale checksum": readme.replace(self.sum_link, old_sum),
            "plain URL": readme.replace(f"[Download the ZIP]({self.link})", self.link),
            "swapped labels": readme.replace("[Download the ZIP]", "[SHA-256]", 1).replace(
                f"[SHA-256]({self.sum_link})", f"[Download the ZIP]({self.sum_link})"),
            "ambiguous ZIP": readme.replace(f"]({self.sum_link})",
                                           f"]({self.sum_link}) · [Older ZIP]({old_zip})"),
        }
        for label, body in cases.items():
            with self.subTest(label=label):
                self.assertNotEqual(body, readme, "fixture must change the README")
                with self.assertRaisesRegex(ValueError, "README must link directly"):
                    verify_readme(body, self.version, self.link, self.sum_link, workspace_version=self.workspace_version)

    def test_readme_hosted_version_cannot_hide_in_another_column(self):
        readme=(self.fixture_root / "README.md").read_text(encoding="utf-8")
        label = ("Hosted PlotPickle Studio" if self.workspace_version != self.version
                 else "Hosted PlotPickle Studio and MCP")
        original = f"| {label} | **{self.workspace_version}** |"
        self.assertIn(original, readme)
        for replacement in (f"| {label} | **0.0.1** | **{self.workspace_version}** |",
                            "| Hosted runtime missing | Unverified |"):
            with self.subTest(replacement=replacement), self.assertRaisesRegex(ValueError, "README version drift: Hosted"):
                verify_readme(readme.replace(original, replacement), self.version, self.link, self.sum_link,
                              workspace_version=self.workspace_version)

    def test_hosted_only_release_keeps_the_mcp_version_independent(self):
        # Exercise a split hosted version even when the actual source is coordinated.
        separate = "0.0.2" if self.version != "0.0.2" else "0.0.3"
        readme = self.coordinated_readme(separate)
        verify_readme(readme, self.version, self.link, self.sum_link, workspace_version=separate)
        wrong_mcp = readme.replace(f"| MCP connection | **{self.version}** |",
                                   f"| MCP connection | **{separate}** |")
        with self.assertRaisesRegex(ValueError, "README version drift: MCP connection"):
            verify_readme(wrong_mcp, self.version, self.link, self.sum_link,
                          workspace_version=separate)

    def test_actual_source_draft_cannot_pass_coordinated_release(self):
        ledger = json.loads((ROOT / LEDGER).read_bytes())
        latest = ledger["releases"][-1]
        preview = self.version in ("3.0.8", "3.0.9", "3.0.10", "3.0.11", "3.0.12", "3.0.13", "3.0.14", "3.0.15", "3.0.19", "3.1.0") and latest.get("state") == "LOCKED"
        if not preview and (latest.get("state") not in ("DRAFT", "TESTED") or latest.get("scope") == "hosted-site"):
            self.skipTest("actual source is not an unpublished package candidate")
        candidate = audit_candidate(ROOT, self.artifacts, self.version)
        if preview:
            self.assertEqual(candidate["source"], "failed")
            self.assertIn("must explicitly be TESTED", candidate["errors"]["source"])
        self.assertEqual(candidate["candidate"], "verified")
        self.assertEqual(candidate["coordinatedRelease"], "blocked")
        strict = audit(ROOT, self.artifacts, self.version, True, self.version, self.fake_fetch,
                       hosted_version=self.version, hosted_mcp=MCP, expected_tag_sha="a" * 40,
                       require_coordinated=True)
        # Even fabricated matching external evidence cannot conceal historical README rows.
        self.assertEqual(strict["source"], "failed")
        self.assertEqual(strict["coordination"], "failed")

    def test_candidate_rejects_false_state_unlabeled_release_or_missing_archive(self):
        ledger = json.loads((ROOT / LEDGER).read_bytes())
        preview = self.version in ("3.0.8", "3.0.9", "3.0.10", "3.0.11", "3.0.12", "3.0.13", "3.0.14", "3.0.15", "3.0.19", "3.1.0") and ledger["releases"][-1].get("state") == "LOCKED"
        if preview:
            ledger["releases"][-1].update(state="TESTED", ownerReleaseApproval="")
        if ledger["releases"][-1].get("state") != "TESTED":
            self.skipTest("actual source is not an unpublished tested candidate")
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            for relative in ("plugin.json", ".codex-plugin/plugin.json", "mcp.json",
                             ".mcp.json", "README.md", LEDGER):
                out = root / relative
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_bytes((ROOT / relative).read_bytes())
            readme = (root / "README.md").read_text()
            if self.version in ("3.0.8", "3.0.9", "3.0.10", "3.0.11", "3.0.12", "3.0.13", "3.0.14", "3.0.15", "3.0.19", "3.1.0"):
                marker = f"**Unpublished {self.version} candidate**"
            elif self.version in ("3.0.5", "3.0.6", "3.0.7"):
                marker = f"**{self.version} developer preview**"
            else:
                marker = f"**Unpublished {self.version} candidate:**"
            if preview:
                # Recreate an explicitly unpublished fixture without changing the actual checkout.
                readme = readme.replace(f"**{self.version} developer preview**", marker)
                readme = readme.replace(f"/releases/download/v{self.version}-preview.1/", "/fixture/")
                (root / LEDGER).write_text(json.dumps(ledger))
                (root / "README.md").write_text(readme)
                self.assertEqual(audit_candidate(root, self.artifacts, self.version)["source"], "verified")
            self.assertEqual(readme.count(marker), 1)
            (root / "README.md").write_text(readme.replace(marker, "**Published release**"))
            wrong = audit_candidate(root, self.artifacts, self.version)
            self.assertEqual(wrong["source"], "failed")
            self.assertEqual(wrong["coordinatedRelease"], "blocked")
            (root / "README.md").write_text(readme)
            ledger["releases"][-1]["deploymentVerified"] = True
            (root / LEDGER).write_text(json.dumps(ledger))
            wrong = audit_candidate(root, self.artifacts, self.version)
            self.assertEqual(wrong["source"], "failed")
            self.assertEqual(wrong["coordinatedRelease"], "blocked")
            (root / LEDGER).write_bytes((ROOT / LEDGER).read_bytes())
            gone = audit_candidate(root, self.artifacts / "missing", self.version)
            self.assertEqual(gone["candidate"], "failed")
            self.assertEqual(gone["coordinatedRelease"], "blocked")

    def test_correct_website_link_cannot_mask_stale_missing_or_duplicate_label(self):
        for value in ("stale","missing","duplicate"):
            with self.subTest(value=value):
                link=f'<a href="{self.link}">Download Studio</a>'
                old='<p class="pp-shared-footer__version">PlotPickle release v0.0.1 · Notes</p>'
                good=f'<p class="pp-shared-footer__version">PlotPickle release v{self.workspace_version} · Notes</p>'
                html={"stale":link+old,"missing":link+f"<script>PlotPickle release v{self.workspace_version}</script>","duplicate":link+good+old}[value]
                def fetch(url,size):
                    return html.encode() if url.endswith("/home") else self.fake_fetch(url,size)
                r=audit(self.fixture_root,self.artifacts,self.version,True,fetch=fetch)
                self.assertEqual(r["publicDownload"],"verified")
                self.assertEqual(r["website"],"failed")
                self.assertIn("website release label",r["errors"]["website"])

    def test_missing_archive(self):
        r = audit(self.fixture_root, self.artifacts / "missing", self.version)
        self.assertEqual(r["candidate"], "failed")
        self.assertEqual(r["publicDownload"], "not_checked")

    def test_incorrect_checksum(self):
        with self.assertRaisesRegex(ValueError, "checksum"):
            verify_zip(self.original, self.sums.replace(self.sums[:64], b"0" * 64), self.name, self.version)

    def rewrite(self, name, content):
        out = BytesIO()
        with ZipFile(BytesIO(self.original)) as source, ZipFile(out, "w") as archive:
            for old in source.namelist():
                if old != name:
                    archive.writestr(old, source.read(old))
            if content is not None:
                archive.writestr(name, content)
        data = out.getvalue()
        return data, f"{hashlib.sha256(data).hexdigest()}  {self.name}\n".encode()

    def test_missing_manifest(self):
        with self.assertRaisesRegex(ValueError, "required ZIP member"):
            verify_zip(*self.rewrite("plugin.json", None), self.name, self.version)

    def test_invalid_manifest_json_even_if_rehashed(self):
        with self.assertRaises(ValueError):
            verify_zip(*self.rewrite("plugin.json", b"not json"), self.name, self.version)

    def test_archive_version_mismatch_even_if_rehashed(self):
        with self.assertRaisesRegex(ValueError, "identity, version"):
            verify_zip(*self.rewrite("plugin.json", b'{"name":"plotpickle-studio","version":"0.0.1"}'),
                       self.name, self.version)

    def test_unsafe_archive_path(self):
        with self.assertRaisesRegex(ValueError, "unsafe ZIP path"):
            verify_zip(*self.rewrite("skills/../notes.txt", b"synthetic"), self.name, self.version)

    def test_no_pdfs(self):
        with self.assertRaisesRegex(ValueError, "unexpected file"):
            verify_zip(*self.rewrite("skills/test/example.pdf", b"synthetic"), self.name, self.version)

    def test_stale_website_link(self):
        def stale(url, size):
            if url.endswith("/home"):
                return f'<a href="{release_paths("0.0.1")[1]}">Download</a>'.encode()
            return self.fake_fetch(url, size)
        r = audit(self.fixture_root, self.artifacts, self.version, True, fetch=stale)
        self.assertEqual(r["website"], "failed")
        self.assertEqual(r["publicDownload"], "verified")

    def test_unreachable_public_download_is_not_verified(self):
        def unavailable(url, size):
            if url == self.link:
                raise Unavailable("timed out")
            return self.fake_fetch(url, size)
        r = audit(self.fixture_root, self.artifacts, self.version, True, fetch=unavailable)
        self.assertEqual(r["publicDownload"], "unavailable")
        self.assertEqual(r["website"], "unavailable")

    def test_rehashed_valid_but_different_public_zip(self):
        zip_bytes, sums = self.rewrite("skills/plotpickle-studio/SKILL.md", b"synthetic")
        def changed(url, size):
            if url == self.link:
                return zip_bytes
            if url == self.sum_link:
                return sums
            return self.fake_fetch(url, size)
        r = audit(self.fixture_root, self.artifacts, self.version, True, fetch=changed)
        self.assertEqual(r["publicDownload"], "failed")
        self.assertIn("differs from locally built ZIP", r["errors"]["publicDownload"])


if __name__ == "__main__":
    unittest.main()
