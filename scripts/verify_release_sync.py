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


def verify_source(root, version, zip_url, sums_url):
    ledger = strictly_json((root / LEDGER).read_bytes())
    require(ledger["currentVersion"] == version and ledger["releases"][-1]["version"] == version,
            "version differs from release ledger")
    readme = (root / "README.md").read_text(encoding="utf-8")
    current = readme.split("## Current release versions\n", 1)[1].split("\n## ", 1)[0]
    for surface in ("Private PlotPickle Studio plugin", "Public GitHub ZIP"):
        row = [line for line in current.splitlines() if line.startswith(f"| {surface} |")]
        require(len(row) == 1 and f"| **{version}** |" in row[0], f"README version drift: {surface}")
        if surface == "Public GitHub ZIP":
            require(zip_url in row[0] and sums_url in row[0], "README download or checksum link drift")
    verify_manifests(lambda path: (root / path).read_bytes(), version)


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

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.hrefs.update(v for k, v in attrs if k == "href" and v)


def verify_page(data, source, expected):
    page = Links()
    page.feed(data.decode("utf-8"))
    candidates = {urljoin(source, link) for link in page.hrefs
                  if urljoin(source, link).startswith(ORIGIN + "/") and "PlotPickle-Studio-" in link}
    require(candidates == {expected}, "website download link missing, stale, or ambiguous")


class PublicRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        url = urlsplit(newurl)
        require(url.scheme == "https" and url.hostname in {"github.com", "release-assets.githubusercontent.com",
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


def audit(root, artifacts, version, live=False, private_version=None, fetch=download):
    filename, zip_url, sums_url = release_paths(version)
    result = {"version": version, "source": "not_run", "candidate": "not_run",
              "privatePlugin": "not_checked", "publicDownload": "not_checked",
              "website": "not_checked", "packageSha256": None, "errors": {}}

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

    check("source", lambda: verify_source(root, version, zip_url, sums_url))
    result["packageSha256"] = check("candidate", lambda: verify_zip(
        (artifacts / filename).read_bytes(), (artifacts / "SHA256SUMS.txt").read_bytes(), filename, version))
    if private_version is not None:
        check("privatePlugin", lambda: require(private_version == version, "Plugin Creator version differs"))

    if live:
        def public():
            actual = verify_zip(fetch(zip_url, LIMIT), fetch(sums_url, 65536), filename, version)
            require(actual == result["packageSha256"], "download differs from locally built ZIP")
        check("publicDownload", public)

        def website():
            for url in PAGES:
                verify_page(fetch(url, 4 * 1024 * 1024), url, zip_url)
            if result["publicDownload"] == "unavailable":
                raise Unavailable("website links match; download bytes unavailable")
            require(result["publicDownload"] == "verified", "website link found, but download bytes not verified")
        check("website", website)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True)
    parser.add_argument("--artifacts", type=Path, default=ROOT / "dist")
    parser.add_argument("--check-public", action="store_true")
    parser.add_argument("--private-version", help="Version independently read from existing Plugin Creator listing")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    report = audit(ROOT, args.artifacts, args.version, args.check_public, args.private_version)
    output = json.dumps(report, indent=2) + "\n"
    print(output, end="")
    if args.report:
        args.report.write_text(output, encoding="utf-8")
    return int(bool(report["errors"]))


if __name__ == "__main__":
    sys.exit(main())
