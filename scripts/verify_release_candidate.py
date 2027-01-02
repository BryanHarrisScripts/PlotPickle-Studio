#!/usr/bin/env python3
"""Validate an explicitly unpublished PlotPickle package candidate, never a release.

The strict verify_release_sync.py gate remains independent and mandatory. This
tool checks only the draft source and local ZIP; it must never return release
coordination success.
"""
import argparse
import json
from pathlib import Path
import sys
from zipfile import BadZipFile

from package_studio_download import ROOT
from verify_release_sync import (
    LEDGER, audit, release_paths, require, strictly_json, verify_manifests,
    verify_readme, verify_zip,
)


def audit_candidate(root, artifacts, version):
    report = {
        "schema": "plotpickle.unpublished-candidate-evidence.v1",
        "version": version, "source": "not_run", "candidate": "not_run",
        "coordinatedRelease": "blocked", "privatePlugin": "not_checked",
        "hostedMcp": "not_checked", "githubRelease": "not_checked",
        "publicDownload": "not_checked", "website": "not_checked",
        "historicalPackageVersion": None, "packageSha256": None, "errors": {},
    }

    def check(key, fn):
        try:
            out = fn()
        except (ValueError, TypeError, OSError, KeyError, IndexError, RuntimeError, BadZipFile) as exc:
            report[key] = "failed"
            report["errors"][key] = str(exc)
        else:
            report[key] = "verified"
            return out

    def check_draft_source():
        ledger = strictly_json((root / LEDGER).read_bytes())
        latest = ledger["releases"][-1]
        packages = [r for r in ledger["releases"] if r.get("scope") != "hosted-site"]
        require(len(packages) >= 2 and latest == packages[-1],
                "candidate must be the latest package entry, not a hosted-only release")
        require(ledger["currentVersion"] == latest["version"] == version,
                "draft package version differs from ledger")
        require(latest.get("state") == "TESTED" and latest.get("deploymentVerified") is False,
                "candidate must explicitly be TESTED and not deployment verified")
        # A published prerelease is never the stable baseline. Preserve the
        # exact prior stable record and reject any unknown intervening state.
        historical = packages[-2]
        if version == "3.1.60":
            require(historical.get("version") == "3.1.59" and historical.get("state") == "LOCKED", "previous coordinated preview is not locked")
            stable = [row for row in packages[:-1] if row.get("version") == "3.0.0"]
            require(len(stable) == 1 and stable[0].get("state") == "LOCKED", "stable 3.0.0 baseline differs")
            historical = stable[0]
        elif version == "3.0.5":
            require(len(packages) >= 3 and packages[-2].get("version") == "3.0.1"
                    and packages[-2].get("state") == "TESTED"
                    and packages[-3].get("version") == "3.0.0", "unexpected preview history")
            historical = packages[-3]
        elif version == "3.0.6":
            require(len(packages) >= 4 and packages[-2].get("version") == "3.0.5"
                    and packages[-2].get("state") == "TESTED"
                    and packages[-3].get("version") == "3.0.1"
                    and packages[-3].get("state") == "TESTED"
                    and packages[-4].get("version") == "3.0.0", "unexpected preview history")
            historical = packages[-4]
        elif version == "3.0.7":
            require(len(packages) >= 5 and
                    [(r.get("version"), r.get("state")) for r in packages[-5:-1]] ==
                    [("3.0.0", "LOCKED"), ("3.0.1", "TESTED"), ("3.0.5", "TESTED"), ("3.0.6", "TESTED")],
                    "unexpected preview history")
            historical = packages[-5]
        elif version in ("3.0.19", "3.1.0"):
            # Published previews do not move the stable download baseline.
            prior = [("3.0.0", "LOCKED"), ("3.0.1", "TESTED")]
            prior.extend((f"3.0.{n}", "TESTED" if n < 8 else "LOCKED") for n in range(5, 19))
            if version == "3.1.0":
                prior.append(("3.0.19", "TESTED"))
            require([(r["version"], r["state"]) for r in packages[-len(prior)-1:-1]] == prior,
                    "unexpected preview history")
            historical = packages[-len(prior)-1]
        elif version == "3.0.15":
            require(len(packages) >= 13 and packages[-2]["version"] == "3.0.14" and packages[-2]["state"] == "LOCKED" and packages[-13]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-13]
        elif version == "3.0.14":
            require(len(packages) >= 12 and packages[-2]["version"] == "3.0.13" and packages[-2]["state"] == "LOCKED" and packages[-12]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-12]
        elif version == "3.0.13":
            require(len(packages) >= 11 and packages[-2]["version"] == "3.0.12" and packages[-2]["state"] == "LOCKED" and packages[-11]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-11]
        elif version == "3.0.12":
            require(len(packages) >= 10 and packages[-2]["version"] == "3.0.11" and packages[-2]["state"] == "LOCKED" and packages[-10]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-10]
        elif version == "3.0.11":
            require(len(packages) >= 9 and packages[-2]["version"] == "3.0.10" and packages[-2]["state"] == "LOCKED" and packages[-9]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-9]
        elif version == "3.0.10":
            require(len(packages) >= 8 and packages[-2]["version"] == "3.0.9" and packages[-2]["state"] == "LOCKED" and packages[-8]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-8]
        elif version == "3.0.9":
            require(len(packages) >= 7 and packages[-2]["version"] == "3.0.8" and packages[-2]["state"] == "LOCKED" and packages[-7]["version"] == "3.0.0", "unexpected preview history")
            historical = packages[-7]
        elif version == "3.0.8":
            require(len(packages) >= 6 and
                    [(r.get("version"), r.get("state")) for r in packages[-6:-1]] ==
                    [("3.0.0", "LOCKED"), ("3.0.1", "TESTED"), ("3.0.5", "TESTED"),
                     ("3.0.6", "TESTED"), ("3.0.7", "TESTED")],
                    "unexpected preview history")
            historical = packages[-6]
        require(historical.get("state") in ("LOCKED", "RELEASED"),
                "prior historical package was not release-locked")
        old_version = historical["version"]
        require(old_version != version, "historical and draft version must differ")
        readme = (root / "README.md").read_text(encoding="utf-8")
        if version in ("3.0.8", "3.0.9", "3.0.10", "3.0.11", "3.0.12", "3.0.13", "3.0.14", "3.0.15", "3.0.19", "3.1.0"):
            require(f"**Unpublished {version} candidate**" in readme and "stable public release remains 3.0.0" in readme
                    and "A fresh independent Plus-account cloud installation has NOT been verified" in readme
                    and f"/releases/download/v{version}" not in readme and not latest.get("ownerReleaseApproval"),
                    "unpublished candidate cannot imply release approval or live downloads")
        elif version in ("3.0.5", "3.0.6", "3.0.7"):
            require(f"**{version} developer preview**" in readme and "stable public release remains 3.0.0" in readme
                    and "A fresh independent Plus-account cloud installation has NOT been verified" in readme,
                    "README must distinguish the preview from stable")
        elif version == "3.1.60":
            require(f"**Unpublished {version} candidate:**" in readme and not latest.get("ownerReleaseApproval")
                    and "**PlotPickle Studio 3.1.59** is the last coordinated service" in readme
                    and "prospective GitHub 3.1.60 prerelease files are separate" in readme,
                    "unpublished source-validator candidate cannot imply release approval or coordination")
        else:
            require(f"**Unpublished {version} candidate:**" in readme,
                    "README must explicitly label the package candidate as unpublished")
        _, old_zip, old_sums = release_paths(old_version)
        # Existing coordinated baseline link rows must stay intact while the draft
        # is not published. This says nothing about fresh live installation.
        verify_readme(readme, old_version, old_zip, old_sums)
        verify_manifests(lambda path: (root / path).read_bytes(), version)
        report["historicalPackageVersion"] = old_version

    check("source", check_draft_source)
    filename, _, _ = release_paths(version)
    # Use exactly the same archive validator as the coordinated release gate.
    report["packageSha256"] = check("candidate", lambda: verify_zip(
        (artifacts / filename).read_bytes(), (artifacts / "SHA256SUMS.txt").read_bytes(),
        filename, version))

    # An unpublished source cannot be represented as release-coordinated by this
    # path. Independently confirm the strict source/coordination gates reject it.
    strict = audit(root, artifacts, version, require_coordinated=True)
    report["strictSource"] = strict["source"]
    report["strictCoordination"] = strict["coordination"]
    if strict["source"] != "failed" or strict["coordination"] != "failed":
        report["errors"]["releaseBoundary"] = "unpublished candidate must not pass the strict source or coordination gate"
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True)
    parser.add_argument("--artifacts", type=Path, default=ROOT / "dist")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    report = audit_candidate(ROOT, args.artifacts, args.version)
    output = json.dumps(report, indent=2) + "\n"
    print(output, end="")
    if args.report:
        args.report.write_text(output, encoding="utf-8")
    return int(bool(report["errors"]))


if __name__ == "__main__":
    sys.exit(main())
