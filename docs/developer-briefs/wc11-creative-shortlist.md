# WC-11 Creative Lab: two-still shortlist pilot

**Approved scope:** One beat, two already attached stills, one exact candidate or neither, one short creator note. Compare the frames using the existing Reviewer skill. Save a reversible draft choice, then independently reopen it. No ranking, reject/restore, image generation, new panel, paid action, new production connection, or Story Graph dependency.

## Contract

- `studio_get_creative_shortlist` and `studio_save_creative_shortlist` require the active project ID, source revision/SHA-256, exact Block/Mini-Block/shot address, and two distinct candidate IDs and hashes. Verify both candidates' available bytes, same-shot linkage, and original source passage pins before use. Reverse display order must resolve the same draft.
- The writer accepts the expected Studio revision, a candidate ID or null for neither, and a note up to 500 characters. It requires an explicit creator choice and instruction to save. Store only private draft metadata beside the existing workspace, and independently reopen the persisted record. A shortlist is not approval, Save→Lock, or a replacement. Do not mutate registered images, locked originals, screenplay bytes, timeline, or provider state.
- From the exact Sites 2.0.94 source at `4a85fbfa1e0479d596be4c988d1e3ea73a94f712`, apply [the hosted worker patch](wc11-creative-shortlist/hosted-worker.patch). It includes a disposable-story integration test using only synthetic PNGs. No production data or credentials are in the patch.

## Verification

The private signed-in Chat pilot compared the two actual bundled stills, stored the creator's fictional choice and exact note as a draft, and re-opened the saved story in a separate tool invocation. It verified that the screenplay, locked original and timeline remained unchanged. The release candidate serves the already-verified images as MCP image blocks in the user's requested order; native MCP image blocks are verified by SHA-256 in both display orders. The exact candidate also passed direct worker regressions including stale/concurrent writes and account isolation.

Production discovery is a separate gate. Do not count a private test app, an alternate route or a built tool list as proof that the installed production plugin can reach these tools. No fixtures are exposed in production.
