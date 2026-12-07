# Scoped Studio continuity: proposed 2.0.96 release scope

This follows the hosted continuity patch from PR #120. Apply the existing patch first, then [scoped-reader.patch](story-bible-studio-continuity/scoped-reader.patch). The on-demand review is limited to a named subject and two adjacent scenes from the signed-in account’s active saved screenplay. It does not release the Story Bible ledger, broad semantic search, or automatic canon.

## Acceptance evidence

- The exact packaged worker passed 32 local tests. Both tools are absent and uncallable when the candidate flag is off.
- A fresh, signed-in private Chat started with only the fictional story title and scene numbers 1 and 2. It called the existing checkpoint, read the requested two scenes, derived every citation ID from the returned passages, and ran two native comparisons. There was no hand-entered ID or screenplay text, and the tool did not return the full screenplay.
- Reader and comparator passage digests matched. It retained the difference between action shown and an accusation, rejected a stale revision and a nonadjacent request, and independently reopened an unchanged checkpoint.
- A proposed relationship annotation with an extra descriptive field was rejected and a correctly shaped retry succeeded. The Continuity skill now specifies exactly which fields each annotation kind allows. The hosted runtime patch is unchanged from that acceptance.

## Coordinated production gate (not run)

1. Confirm approval, the current production version and the exact release source. Freeze the public and private plugin ZIPs and checksum, compact release ledger, README and release notes; align Studio and hosted MCP numbering. Keep the established MCP connection and scopes.
2. Verify the release-sync check, default-off catalogue, and rollback to the preceding 2.0.95 hosted version and plugin package. Do not enable either new tool or describe it as live until approved rollout.
3. After enabling in the approved release, refresh discovery on the existing connection and verify both tools in a fresh installed Studio Chat. Use an explicitly authorized read-only scene pair. Require the same evidence digest and unchanged final fingerprint; if the tool is missing or the source cannot be pinned, stop rather than use the full-screenplay route.
4. Verify website downloads, checksums, release notes, and signed-in system health. Keep issue #41 open for the broader work.

This PR records the candidate patch and prepares the scoped user entry point. It does not change any live or released version.
