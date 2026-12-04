# PlotPickle release synchronization (#22)

The existing compact release ledger is the source of version and approval state.
The existing Studio download builder creates the candidate ZIP. The release-sync
check independently validates the README's private plugin and public ZIP rows,
both source and ZIP manifests, the exact Sites/OAuth connection, safe ZIP
members and required files, and the checksum. Hosted runtime version still
needs independent readback; it is not inferred from the plugin or the ZIP.

| Existing workflow | Disposition |
| --- | --- |
| Production Design | Retain the specialist tests and historical branch overlay. |
| Transfer Plugin Package | Retain the historical transfer overlay; it is not the Studio release ZIP. |
| Studio Download | Reuse the deterministic builder; leave historical one-off publish jobs and artifacts alone. |

The **PlotPickle release sync** workflow runs without publication credentials on
PRs and release tags, and can run on demand. After an approved release, dispatch
with **verify_public** to compare the published checksum and ZIP bytes with the
candidate, and verify the download links at the website root and HOME. No
release, listing, Site, project, or OAuth connection is modified by the check.

For a local release check, first read the version from the existing private
Plugin Creator listing and use it explicitly:

```sh
python3 scripts/package_studio_download.py --tag "v$VERSION"
python3 scripts/verify_release_sync.py --version "$VERSION" \
  --private-version "$PLUGIN_CREATOR_VERSION" --report dist/release-sync.json
```

After publication, add `--check-public` using the exact release source. The
machine-readable report uses `verified`, `failed`, `unavailable`, and
`not_checked`. The GitHub check does not query private Plugin Creator data;
without a recorded readback it reports `not_checked`, never a pass. Keep the
report alongside the existing release evidence and add its summary to system
health when recording acceptance. A report does not LOCK a release and does
not establish installed feature behavior, hosted runtime version, or
cross-account access. Require those separately where applicable.
