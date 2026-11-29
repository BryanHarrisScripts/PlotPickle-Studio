# PlotPickle Radar migration receipt — Phase 1

Tracking #24 and draft PR #25. Owner authorized beginning migration. Source and destination share the AGPL-3.0 licence text. Only Radar discovery modules were reviewed and transferred; source blob provenance is embedded in each migrated file. No credentials, private report history, story assets, or Windows runner were transferred. Public-only search and explicit private-result exclusion are required.

## Migrated modules
- discover-github.mjs: original discovery, shortlist and pacing/retry logic; new configuration path, public-only guard and request timeout.
- enrichment.mjs: bounded README/manifest evidence; request timeout and redirect rejection.
- query-normalization.mjs and scoring.mjs: original normalization and preliminary discovery ranking.
- oss-discovery.json: 37 public GitHub queries mapped to 18 creative and 19 technical topics; up to 70 initial OSS pointers (17/18 per heading, alternating), 16 README enrichments (4 per heading); all 37 queries retained, with three query families per heading rotating daily.
- oss-channel.mjs: corroborated README/metadata research leads; preliminary keyword scoring is not validated educational value or actual integration fit.
- preview.mjs: read-only report preview with three creative headings and protected AI EVOLUTION; all four channels connected for preview. Optional supplied normalized history; separate production publisher stores public-only selected fingerprints in monthly issue comments.
- plotpickle-radar-verify.yml: PR verification and manual read-only preview, no production schedule.

## Remaining gates
1. Confirm exact-head Node regression results and run a live OSS preview; audit actual candidate quality and topic coverage. Preserve legacy retry, state and history behavior through parity tests.
2. Implement the final declared creative and AI scoring dimensions and evidence/rights review; current keyword projection is preliminary. Equal 25% heading and 70% OSS/30% external planned pointer budgets are implemented for preview (100 total, 25 per heading; 24 preliminary evaluation slots, 12 report slots); live verification remains outstanding.
3. Verify and integrate OER, Literature, Research and official AI platform feeds separately.
4. Implement versioned state migration, same-date idempotency, monthly issue publisher, compact report, artifact retention, approved Project intake, and readback.
5. Before cutover, verify public/private report and state boundary; never publish private history. Owner approves cutover only after parity and rollback proof. Retain original scheduled job until then. One daily schedule at 04:24 America/Toronto after cutover.
6. No plugin version or deployment changes in this migration; obsolete user-facing Radar bridge removal is separate.

Production is not activated. Original repository files and private state branch remain unchanged. Live preview 46216153823 passed all four channels and the 100/24/12 limits; 23 evaluated, 12 reported. Literature uses Open Library fallback; Gutendex timed out. The production publisher uses a 90-day rolling public history, same-date idempotency, bot-author validation and comment readback. No private history is copied into the public repository; prior history remains archived in place. Production workflow is staged without a schedule and with activation flags off. A main-branch configuration activation can generate the first public report before legacy schedule retirement. Only after verified publication, remove old automatic triggers and add the single daily schedule. Final scoring is preliminary, project intake remains human-led, and no plugin release is involved.
