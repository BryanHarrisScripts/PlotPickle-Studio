# Private scoped original transfer performance gate (#251)

**Not a release or deployment.** Based on immutable 3.1.54 merge 4e55cf76761b2ccab4a8728697a27634b22d8abe and the existing 143rd LOCKED record. No new tool, schema, permission, storage namespace, concurrency, chunk limit, UI, provider or project mutation. Full device/website synchronization of 3.1.54 remains separate.

The exact opening source wrapper previously invoked the full byte-scanning studio_prepare_render for both existing audio and a selected placed clip, even on 256 KiB range reads. The capacity wrapper invoked it again for every segment chunk, and a new manifest invoked the full film plan. Offset-zero segment playback also reopened every picture. The existing engine's pure prepareRender and structural segment planner are reused through local in-process methods only, never a tool or HTTP route. For staging/range reads, both source revisions and current engine/timeline CAS remain required, and structural inventory, approval metadata, exact plan fingerprint and manifest validation remain. The selected still is independently hashed with its lock, and selected segment is independently fully hashed before slicing the requested bytes. These narrower receipts explicitly report unrelatedOriginalBytesReverified:false. Full critical source verification is performed before register/lock/place/segment commit/final join, including all registered original PNGs, locked identities, placed motion originals and all stored audio originals, plus the previously existing critical checks. No cache, trust-on-first-use or mutable verification ticket.

## Measured local evidence
Instrumented exact production worker with an in-memory R2-compatible bucket, existing fictional snapshots only. Timing is local CPU time, not hosted latency. Actual hosted previous still ranges 10–15s and segment transfer 20–30s; those are not new acceptance results. No real story was accessed.

| Operation | Locked 3.1.54 storage GETs | Candidate GETs |
|---|---:|---:|
| 2-picture still range | 25 | 17 |
| 120-picture still range | 261 | 17 |
| 120-picture new segment first stage | 415 | 26 |
| 120-picture subsequent/replayed stage | 263 | 19 |
| 120-picture segment read first range | 379 | 14 |
| 120-picture subsequent segment read | 258 | 14 |
| 120-picture motion range | 23 | 23 |
| Full plan preview | 402 | 402 |

The 120-picture snapshot has 121 registered image originals, 43,200f, one actual placed motion and one verified PCM. It is a larger picture-count scale than the proposed 96/4/2 but **not** exactly that media mix. Small baseline has two pictures/one motion/one PCM. Still range local large fixture time ~0.8s → ~0.6s; initial segment stage ~0.55s → ~0.22s; replay ~0.38s → ~0.17s. Actual attached segment ranges ~0.37–0.60s → ~0.14–0.21s. Large state JSON is still reopened, so bytes transferred within the service remain sizable (e.g. 23.3MB per still read, 10.3MB per repeated segment stage); no attempt to bypass state/source checks. Critical commit can still make hundreds of reads, deliberately preserving full proof. No claim <10 minutes hosted.

Acceptance: new test transfer-performance.test.mjs uses existing 120-picture actual fictional motion/audio/segment fixture and checks exact plan parity, selected still complete hash/range, bounded GET counts, owner mismatch, omitted/stale CAS, bad chunk, immutable conflicting chunk, unrelated image corruption tolerated only on selected transfer, selected corruption denied, unrelated PNG/audio/placed-motion corruption denied before critical commit, unrelated original corruption denied before lock/final join, exact segment commit + all ranges independent byte equality after reopening worker, selected segment corruption denied, source/legacy state byte unchanged. Existing actual 30-minute synthetic output and all 24 exact rendered segment receipts replay through candidate worker with original immutable join manifest and 120 PNG originals independently reopened; no rerender. Full production entry test reuses actual preassembled 3.1.54 panel, same app/tool contracts and graph reference, existing cross-block 2-file exact source/motion/PCM fixture.

Future hosted qualification only with explicit private fixture and safety gates. Quantify actual p50/p95 and whole realistic import/export elapsed time; no claiming sub-10-minute based on local or extrapolated counts. With ~376 chunks for 49.3MB stage+read, serial 3s still exceeds 10min; bounded independent concurrency or a small batch envelope may be separately considered only if demonstrated necessary after hosted measurement. No such change in this candidate.
