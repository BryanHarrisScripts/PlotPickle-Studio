# Read-only Studio continuity candidate (#41)

This is the reviewable release candidate for **one subject across two adjacent saved scenes**. It is not a release of the broader Story Bible, semantic search, or Story Knowledge Graph roadmap.

## Host integration

Apply [hosted-worker.patch](story-bible-studio-continuity/hosted-worker.patch) to the matching hosted Studio 2.0.95 source. The public plugin repository does not contain the hosted worker itself; merging this patch record does not deploy or enable it.

The tool uses the existing signed-in Studio connection and the account's active saved story. It verifies the exact project, source revision, and PPF SHA-256, reads canonical passages server-side, and checks the saved state again before returning. It does not change stories, write findings, validate proposed labels as canon, or take any creative approval. Passage IDs and provisional annotations are supplied by the caller; caller-provided screenplay text and out-of-scene evidence are not accepted.

The catalogue and dispatch are both unchanged unless the host explicitly enables `PLOTPICKLE_CONTINUITY_CANDIDATE=1`. Keep it disabled outside separately authorized acceptance environments until release approval.

## Acceptance evidence

- Hosted worker packaged locally; 27 worker tests passed, including default-off discovery, active-account separation, stale/wrong source, exact citations, and no mutation.
- The exact packaged worker passed 11 read-only tests against an owner-authorized saved source. Its complete document checksum and live Studio checkpoint matched before and after. No private source material or project identifiers are in this pull request.
- The exact candidate modules then passed 6/6 cases in a fresh, signed-in, owner-only Studio Chat against a disposable fictional PPF imported through native Studio. The tool returned cited observations, separated claims and questions, returned no evidence when unsupported, rejected stale and out-of-scene inputs, and preserved both the saved fingerprint and source pin.
- The fixture's approved-source adoption was not tested. This candidate does not automatically extract annotations, install general semantic search or the persistent Story Bible, or replace #29 analytics.

## Release checklist (not part of this draft)

1. Verify the reviewed patch against the intended hosted source and confirm the exact candidate tests.
2. Obtain separate release approval. Decide the user-facing entry point and scoped evidence workflow with the tool disabled by default until the coordinated launch.
3. Coordinate the hosted worker and flag, plugin package, ZIP/checksum, README, website, and release-health surfaces. Run a fresh production read-only smoke test and verify the existing tool catalogue and version.
4. Record the narrow continuity milestone in #41 without closing the broader issue. Keep the prior hosted build and disable flag available as rollback.
