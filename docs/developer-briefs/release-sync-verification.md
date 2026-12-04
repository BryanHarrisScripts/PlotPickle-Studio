# PlotPickle release synchronization (#22)

The existing compact release ledger is the source of version and approval state.
The existing Studio download builder creates the candidate ZIP. The release-sync
check independently validates the README's private plugin and public ZIP rows,
the two exact clickable asset links in the README, both source and ZIP manifests, the exact Sites/OAuth connection, safe ZIP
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

## After-publication coordination gate

Use the same ledger, not a second release manifest. Run the coordination gate
from the release source workspace using the private Plugin Creator version and
the signed-in hosted MCP version and endpoint read independently from the
existing connection:

```sh
python3 scripts/verify_release_sync.py --version "$VERSION" --check-public \
  --private-version "$PLUGIN_CREATOR_VERSION" --hosted-version "$HOSTED_VERSION" \
  --hosted-mcp "$HOSTED_MCP_URL" --expected-tag-sha "$APPROVED_RELEASE_COMMIT" \
  --require-coordinated --report dist/release-sync.json
```

The gate checks the approved tag commit, published GitHub metadata, private
and hosted readbacks, exact ZIP bytes and both website links. Missing or
failed evidence makes coordination fail; merely building the ZIP never passes
it. The workflow saves only the JSON report, for seven days, including failed
readbacks. CI needs no OAuth token or private credentials. It does not guess a
signed-in readback from a hosted HTTP response. The gate does not establish
installed feature behavior, independent install, or branch protection. Treat
those as separate acceptance/configuration checks.

### README release requirement

Update **Current release versions → Public GitHub ZIP** in the same release
change. Put direct **Download the ZIP** and **SHA-256** links to the new ZIP
and its `SHA256SUMS.txt` in that row. A link to an older ZIP, an old checksum, or a
release page instead of the exact asset fails the candidate check. Historical
links outside that row may remain. After publishing, the public check verifies
those same target URLs and their bytes.
