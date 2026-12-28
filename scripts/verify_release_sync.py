#!/usr/bin/env python3
"""Read-only preflight and public release readback for PlotPickle Studio."""
import argparse
import hashlib
from html.parser import HTMLParser
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, build_opener
from zipfile import BadZipFile, ZipFile

from package_studio_download import FILES, ROOT

NAME = "plotpickle-studio"
MCP = "https://plotpickle.avairis.chatgpt.site/mcp"
SCOPES = {"openid", "resource.invoke", "email"}
ORIGIN = "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download"
REPO_API = "https://api.github.com/repos/BryanHarrisScripts/PlotPickle-Studio"
PAGES = ("https://plotpickle.com/", "https://plotpickle.com/home")
LEDGER = "skills/plotpickle-release-lock/references/release-index.v1.json"
LIMIT = 32 * 1024 * 1024


class Unavailable(Exception):
    pass


def require(condition, message):
    if not condition:
        raise ValueError(message)


def strictly_json(raw):
    def unique(entries):
        result = {}
        for key, value in entries:
            require(key not in result, "duplicate JSON key")
            result[key] = value
        return result
    return json.loads(raw, object_pairs_hook=unique)


def release_paths(version):
    require(re.fullmatch(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)", version),
            "invalid release version")
    filename = f"PlotPickle-Studio-{version}.zip"
    base = f"{ORIGIN}/v{version}"
    return filename, f"{base}/{filename}", f"{base}/SHA256SUMS.txt"


def verify_readme(readme, version, zip_url, sums_url, *, workspace_version=None):
    _, heading, section = readme.partition("## Public downloads\n")
    require(heading, "README Public downloads section missing")
    current = section.split("\n## ", 1)[0]
    surfaces = {"Private PlotPickle Studio plugin": version, "Public GitHub ZIP": version}
    if workspace_version and workspace_version != version:
        require("| Hosted PlotPickle Studio and MCP |" not in current,
                "README version drift: Hosted combined version is ambiguous")
        surfaces.update({"Hosted PlotPickle Studio": workspace_version, "MCP connection": version})
    else:
        surfaces["Hosted PlotPickle Studio and MCP"] = version
    if version == "3.0.0" and workspace_version in (None, version) and "| Release surface | Release | What shipped |" in current:
        marker = "The stable public release remains 3.0.0. All four rows describe [that release](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.0)."
        require(current.count(marker) == 1 and current.count("| Baseline |") == 4, "README version drift: stable baseline")
        current = current.replace("| Baseline |", "| **3.0.0** |")
    for surface, expected_version in surfaces.items():
        row = [line for line in current.splitlines() if line.startswith(f"| {surface} |")]
        require(len(row) == 1 and row[0].split("|", 3)[2].strip() == f"**{expected_version}**",
                f"README version drift: {surface}")
        if surface == "Public GitHub ZIP":
            # Plain URLs (including those shown in inline code) are not download links.
            visible = re.sub(r"`[^`]*`", "", row[0])
            links = re.findall(r"\[([^\]\n]+)\]\((https://[^ )]+)\)", visible)
            require(sorted(links) == sorted([("Download the ZIP", zip_url), ("SHA-256", sums_url)]),
                    "README must link directly to the current ZIP and matching SHA-256")


def verify_source(root, version, zip_url, sums_url):
    ledger = strictly_json((root / LEDGER).read_bytes())
    releases = ledger["releases"]
    latest = releases[-1]
    require(ledger["currentVersion"] == latest["version"], "latest release differs from release ledger")
    packages = [record for record in releases if record.get("scope") != "hosted-site"]
    require(packages and packages[-1]["version"] == version, "package version differs from release ledger")
    workspace_version = version
    if latest.get("scope") == "hosted-site":
        require(latest["state"] in ("LOCKED", "RELEASED"), "hosted release is not locked")
        workspace_version = latest["version"]
    verify_readme((root / "README.md").read_text(encoding="utf-8"), version, zip_url, sums_url,
                  workspace_version=workspace_version)
    verify_manifests(lambda path: (root / path).read_bytes(), version)
    return workspace_version


def verify_manifests(read, version):
    for path in ("plugin.json", ".codex-plugin/plugin.json"):
        manifest = strictly_json(read(path))
        require(manifest.get("name") == NAME and manifest.get("version") == version
                and not manifest.get("apps"), f"invalid identity, version or app binding: {path}")
        if path.startswith("."):
            require(manifest.get("mcpServers") == "./.mcp.json", "compatibility MCP binding drift")
    for path in ("mcp.json", ".mcp.json"):
        config = strictly_json(read(path))["mcpServers"]
        require(set(config) == {NAME}, f"expected exactly one Studio connection: {path}")
        endpoint = config[NAME]
        expected = {"type", "url", "extensions"}
        require(set(endpoint) in (expected, expected | {"headers"}) and not endpoint.get("headers"),
                f"MCP credentials or unexpected overrides: {path}")
        require(endpoint["url"] == MCP and endpoint["type"] == "streamable-http", "MCP identity drift")
        extensions = endpoint["extensions"]
        require(set(extensions) == {"com.openai"} and set(extensions["com.openai"]) == {"auth"},
                "unexpected MCP extension")
        auth = extensions["com.openai"]["auth"]
        scopes = auth.get("baseScopes")
        require(set(auth) == {"type", "baseScopes"} and auth.get("type") == "oauth"
                and isinstance(scopes, list) and len(scopes) == len(SCOPES) and set(scopes) == SCOPES,
                "OAuth scope or authentication drift")


def verify_zip(data, checksum, filename, version):
    digest = hashlib.sha256(data).hexdigest()
    require(checksum.decode("ascii").splitlines() == [f"{digest}  {filename}"], "ZIP checksum mismatch")
    require(len(data) <= LIMIT, "ZIP exceeds size budget")
    with ZipFile(BytesIO(data)) as archive:
        members = archive.infolist()
        require(len(members) <= 4096 and sum(m.file_size for m in members) <= 4 * LIMIT, "ZIP exceeds member budget")
        names = set()
        for m in members:
            name = m.orig_filename
            parts = name.split("/")
            require(name == m.filename and not re.search(r'[\\:\x00-\x1f]', name)
                    and all(p and p not in (".", "..") and not p.endswith((" ", ".")) for p in parts),
                    "unsafe ZIP path")
            require((m.external_attr >> 16) & 0o170000 in (0, 0o100000) and not m.flag_bits & 1,
                    "ZIP contains an encrypted or special member")
            key = name.casefold()
            require(key not in names, "duplicate ZIP path")
            names.add(key)
            require(not key.endswith((".pdf", ".ppf")) and (name in FILES or name == "mcp.json"
                    or name.startswith("skills/")), "unexpected file in public ZIP")
        require(set(FILES) | {"mcp.json", "skills/plotpickle-studio/SKILL.md"} <= set(archive.namelist()),
                "required ZIP member missing")
        require(archive.testzip() is None, "ZIP integrity check failed")
        verify_manifests(archive.read, version)
    return digest


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = set()
        self.release_stamps = []
        self._stamp_text = None

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.hrefs.update(v for k, v in attrs if k == "href" and v)
        if tag == "p" and "pp-shared-footer__version" in (dict(attrs).get("class") or "").split():
            self._stamp_text = []

    def handle_data(self, data):
        if self._stamp_text is not None:
            self._stamp_text.append(data)

    def handle_endtag(self, tag):
        if tag == "p" and self._stamp_text is not None:
            self.release_stamps.append(" ".join("".join(self._stamp_text).split()))
            self._stamp_text = None


def verify_page(data, source, expected, version):
    page = Links()
    page.feed(data.decode("utf-8"))
    candidates = {urljoin(source, link) for link in page.hrefs
                  if urljoin(source, link).startswith(ORIGIN + "/") and "PlotPickle-Studio-" in link}
    require(candidates == {expected}, "website download link missing, stale, or ambiguous")
    # A correct ZIP href alone must not mask a stale or absent shared-footer release label.
    shown = [re.match(r"PlotPickle release v([0-9]+\.[0-9]+\.[0-9]+)(?:\s|$)", text)
             for text in page.release_stamps]
    require(len(shown) == 1 and shown[0] and shown[0].group(1) == version,
            "website release label missing, stale, or ambiguous")


def verify_release_metadata(fetch, version, filename, expected_tag_sha=None):
    tag = f"v{version}"
    release = strictly_json(fetch(f"{REPO_API}/releases/tags/{tag}", LIMIT))
    require(release.get("tag_name") == tag and release.get("draft") is False
            and release.get("prerelease") is False, "GitHub release is not the expected published release")
    require(sorted(asset["name"] for asset in release["assets"]) == sorted([filename, "SHA256SUMS.txt"]),
            "GitHub release asset names differ")
    ref = strictly_json(fetch(f"{REPO_API}/git/ref/tags/{tag}", 65536))
    require(ref.get("ref") == f"refs/tags/{tag}", "unexpected GitHub tag ref")
    obj = ref["object"]
    if obj.get("type") == "tag":
        require(re.fullmatch(r"[a-f0-9]{40}", obj["sha"]), "invalid annotated tag SHA")
        obj = strictly_json(fetch(f"{REPO_API}/git/tags/{obj['sha']}", 65536))["object"]
    sha = obj["sha"]
    require(obj.get("type") == "commit" and re.fullmatch(r"[a-f0-9]{40}", sha), "tag must resolve to a commit")
    if expected_tag_sha is not None:
        require(sha == expected_tag_sha, "release tag differs from the approved source commit")
    return sha


class PublicRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        url = urlsplit(newurl)
        require(url.scheme == "https" and url.hostname in {"github.com", "api.github.com", "release-assets.githubusercontent.com",
                "objects.githubusercontent.com", "plotpickle.com", "www.plotpickle.com"}
                and not url.username and url.port in (None, 443), "unexpected public redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download(url, size=LIMIT):
    try:
        with build_opener(PublicRedirects()).open(url, timeout=20) as response:
            data = response.read(size + 1)
    except HTTPError as exc:
        if exc.code == 404:
            raise ValueError("expected public page or artifact missing (404)") from None
        raise Unavailable(f"HTTP {exc.code}") from None
    except (URLError, TimeoutError, ConnectionError):
        raise Unavailable("public resource unreachable") from None
    require(len(data) <= size, "public resource exceeds size budget")
    return data


def audit(root, artifacts, version, live=False, private_version=None, fetch=download, *,
          hosted_version=None, hosted_mcp=None, expected_tag_sha=None, require_coordinated=False):
    filename, zip_url, sums_url = release_paths(version)
    result = {"schema": "plotpickle.release-sync-evidence.v1", "version": version,
              "source": "not_run", "candidate": "not_run", "privatePlugin": "not_checked",
              "hostedMcp": "not_checked", "githubRelease": "not_checked",
              "publicDownload": "not_checked", "website": "not_checked", "coordination": "not_checked",
              "packageSha256": None, "githubTagCommit": None, "approvedSourceCompared": False, "errors": {}}

    def check(key, action):
        try:
            value = action()
        except Unavailable as exc:
            result[key] = "unavailable"
            result["errors"][key] = str(exc)
        except (ValueError, TypeError, OSError, KeyError, IndexError, RuntimeError, BadZipFile) as exc:
            result[key] = "failed"
            result["errors"][key] = str(exc)
        else:
            result[key] = "verified"
            return value

    workspace_version = check("source", lambda: verify_source(root, version, zip_url, sums_url))
    result["packageSha256"] = check("candidate", lambda: verify_zip(
        (artifacts / filename).read_bytes(), (artifacts / "SHA256SUMS.txt").read_bytes(), filename, version))
    if private_version is not None:
        check("privatePlugin", lambda: require(private_version == version, "Plugin Creator version differs"))

    if hosted_version is not None or hosted_mcp is not None:
        def hosted():
            require(hosted_version == version, "signed-in hosted MCP version differs or missing")
            require(hosted_mcp == MCP, "hosted MCP endpoint differs or missing")
        check("hostedMcp", hosted)

    if live:
        result["githubTagCommit"] = check("githubRelease", lambda: verify_release_metadata(
            fetch, version, filename, expected_tag_sha))
        result["approvedSourceCompared"] = expected_tag_sha is not None and result["githubRelease"] == "verified"

        def public():
            actual = verify_zip(fetch(zip_url, LIMIT), fetch(sums_url, 65536), filename, version)
            require(actual == result["packageSha256"], "download differs from locally built ZIP")
        check("publicDownload", public)

        def website():
            require(workspace_version is not None, "website version cannot be compared without verified release targets")
            for url in PAGES:
                verify_page(fetch(url, 4 * 1024 * 1024), url, zip_url, workspace_version)
            if result["publicDownload"] == "unavailable":
                raise Unavailable("website links match; download bytes unavailable")
            require(result["publicDownload"] == "verified", "website link found, but download bytes not verified")
        check("website", website)
    if require_coordinated:
        required = ("source", "candidate", "privatePlugin", "hostedMcp", "githubRelease",
                    "publicDownload", "website")
        def coordinated():
            missing = [key for key in required if result[key] != "verified"]
            if not result["approvedSourceCompared"]:
                missing.append("approved source commit")
            require(not missing, "missing or failed release evidence: " + ", ".join(missing))
        check("coordination", coordinated)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True)
    parser.add_argument("--artifacts", type=Path, default=ROOT / "dist")
    parser.add_argument("--check-public", action="store_true")
    parser.add_argument("--private-version", help="Version independently read from existing Plugin Creator listing")
    parser.add_argument("--hosted-version", help="Version independently read from authenticated Studio MCP")
    parser.add_argument("--hosted-mcp", help="Public endpoint independently read from the existing Site connection")
    parser.add_argument("--expected-tag-sha", help="Full approved GitHub release-source commit")
    parser.add_argument("--require-coordinated", action="store_true",
                        help="Fail if any required post-publication version or distribution evidence is missing")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    if args.expected_tag_sha and not re.fullmatch(r"[a-f0-9]{40}", args.expected_tag_sha):
        parser.error("--expected-tag-sha must be a full commit SHA")
    if args.expected_tag_sha and not args.check_public:
        parser.error("--expected-tag-sha requires --check-public")
    report = audit(ROOT, args.artifacts, args.version, args.check_public, args.private_version,
                   hosted_version=args.hosted_version, hosted_mcp=args.hosted_mcp,
                   expected_tag_sha=args.expected_tag_sha, require_coordinated=args.require_coordinated)
    output = json.dumps(report, indent=2) + "\n"
    print(output, end="")
    if args.report:
        args.report.write_text(output, encoding="utf-8")
    return int(bool(report["errors"]))


if __name__ == "__main__":
    sys.exit(main())
