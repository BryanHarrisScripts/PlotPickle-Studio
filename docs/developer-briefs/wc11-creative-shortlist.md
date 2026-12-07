# WC-11 Creative Lab: two-still shortlist pilot

**Approved scope:** One beat, two already attached stills, one exact candidate or neither, one short creator note. Compare the frames using the existing Reviewer skill. Save a reversible draft choice, then independently reopen it. No ranking, reject/restore, image generation, new panel, paid action, new production connection, or Story Graph dependency.

## Contract

- `studio_get_creative_shortlist` and `studio_save_creative_shortlist` require the active project ID, source revision/SHA-256, exact Block/Mini-Block/shot address, and two distinct candidate IDs and hashes. Verify both candidates' available bytes, same-shot linkage, and original source passage pins before use. Reverse display order must resolve the same draft.
- The writer accepts the expected Studio revision, a candidate ID or null for neither, and a note up to 500 characters. It requires an explicit creator choice and instruction to save. Store only private draft metadata beside the existing workspace, and independently reopen the persisted record. A shortlist is not approval, Save→Lock, or a replacement. Do not mutate registered images, locked originals, screenplay bytes, timeline, or provider state.
- From the exact Sites 2.0.94 source at `4a85fbfa1e0479d596be4c988d1e3ea73a94f712`, apply [the hosted worker patch](wc11-creative-shortlist/hosted-worker.patch). It includes a disposable-story integration test using only synthetic PNGs. No production data or credentials are in the patch.

## Verification

Nine pilot tests passed against the built Studio worker, including choose either or neither, independent close and reopen, stale and concurrent writes, wrong-shot/unavailable imagery, byte mismatch, and account isolation with the same-origin web API guard. Eight existing approved-original regressions also passed against the same build.

Still required: a fresh signed-in **isolated** Studio Chat in which the two tools are actually exposed, Elara compares two fictional stills, and the creator explicitly authorizes a choice and note. Reopen the disposable story and verify both survived and the original stays locked. Do not count a simulated receipt or the local worker run as installed Chat acceptance. The WC-10 catalogue problem is separate, but release requires checking that the new tools are visible. No production release or version reserved.
