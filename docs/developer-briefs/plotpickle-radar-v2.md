# PlotPickle Radar V2 — Discovery, Scoring & Permanent Deduplication

**Status:** Owner-approved implementation, 2026-12-02; not yet released.  
**Tracking:** #45 · Roadmap #23 · Engineering queue #37 · Migration #24 · Native scoring #30.  
**Baseline:** e549c3205e8779d50b9eb8f58d720c67f723a31d.  
**Incident:** [production run 46852239253](https://github.com/BryanHarrisScripts/PlotPickle-Studio/actions/runs/46852239253), 11/12 findings, bounded OSS refill exhausted, report withheld.

## 1. Objective and evidence

Radar is creative discovery, not a recurring leaderboard. Every daily OSS finding must be new to the published lifetime history, relevant to storytellers and Elara's skills, and evidence-backed. Maintain LEARN, CREATE, PRODUCE, AI EVOLUTION, the 18 creative topics and the established AI concept taxonomy. Source policy: at least 70% known-licence OSS, no more than three supplemental findings total or one per heading; no padding. Target twelve, up to three per heading. Keep the single 04:20 America/Toronto production schedule.

Confirmed repetitions in official #26/#42 reports: CozyClay (Nov 28, Nov 29, Dec 1); STEM-Bridge-AI and Awesome Novel Writing (Nov 29, Dec 1). Current publisher reads 90-day bot comments, last fingerprint per identity, excludes unchanged candidates after enrichment. Old private history was not migrated. Current search budgets 70 raw OSS pointers and 16 enrichments/pass, first pages, two refill passes. Native scoring nominally 100, actually maximum 91. December 2 source search coverage completed; README evidence failures made OSS health partial. The one-finding shortfall is not proof of which exact reject caused the gap.

## 2. Lifetime identity and data boundaries

Canonical identity: stable numeric GitHub repository ID with github: prefix. Normalize canonical owner/repo URL case, trailing slash and known aliases; resolve redirects through trusted GitHub metadata when needed. Stable ID survives rename/transfer. Keep fork handling and evidence checks; independent forks require their own relevance and divergence evidence. Distinguish observed raw identities (rediscovery diagnostics only) from published identities (permanent exclusion). Never exclude a candidate merely because it was searched but not published.

Recover all official Studio publication states across months; validate schema and bot provenance, paginate completely, reject ambiguous or missing coverage rather than silently treating history as empty. Audit legacy OSS Radar historical publication state in its original private location, recover only published identity membership and alias coverage. Do not copy private report text, unapproved private identities, credentials, or raw legacy records into the public repository or public artifacts. Design an approved confidential membership mechanism or explicitly review a minimized seed of identities known public and suitable for transfer; record source checkpoint, counts, completeness and verification without revealing private data. If legacy membership cannot be established, production lifetime parity remains BLOCKED; no false certification.

Exclude prior published OSS IDs/aliases before shortlist/enrichment, at final selection, and at publication after a fresh history read. Fingerprint changes, new releases, URL changes or passage of time do not reset eligibility. Explicitly requested follow-up reviews are not new Radar discoveries. Keep same-date idempotency; no duplicate monthly issue or day comment. One scheduled publisher; verify readback after write, avoid concurrent publishing races using existing workflow concurrency or equivalent serialized guard. Failed writes do not enter publication membership; verify ambiguous results before retry.

## 3. Broad, bounded discovery

Restore 500+ raw OSS pointers as a budget target where API limits and available results permit, distinct from the curated 100 new-candidate target. Search diverse query families, pages, activity windows and popularity ranges deterministically over time. Preserve zero minimum stars and access to older useful projects; do not equate popularity or recent commits with educational value. Retain all 37 configured creative/AI concepts; coverage diagnostics must report omitted queries and rate-limit/README errors. Use GitHub rate-limit headers, bounded retries and stop conditions; no bypass, paid API, or uncontrolled crawling. Search breadth must be observable, not claimed from configuration alone.

Pipeline: broad discovery -> stable-ID/alias dedup and prior-publication exclusion -> 100 new candidate target (keep 70/30 OSS/external discovery intent where applicable; report actual mix) -> evidence enrichment and 24 evaluation slots -> maximum 12 qualified unique findings. Preserve balanced opportunity for all four headings, but target three each rather than force irrelevant entries. Refill missing headings with unseen, relevant candidates and varied search strategies. Treat README oversized/missing, timeouts, rate limits, unknown licence and topical insufficiency as distinct reasons; use bounded relevant evidence extraction if supported, never fabricate README evidence.

## 4. Ranking V2

| Criterion | Maximum | Evidence rubric |
|---|---:|---|
| Storytelling/creative relevance | 30 | Documented narrative, film, teaching or AI architecture connection to the heading and Studio mission |
| Educational value | 25 | Transferable technique, learning material, examples, mentoring or conceptual knowledge |
| Practical creative usefulness | 20 | Evidence of a repeatable method, workflow or capability useful to creators |
| New knowledge or capabilities | 15 | Distinct documented ideas, coverage gaps, or architectural concepts; not stars/recency alone |
| Documented evidence quality | 10 | Source-backed description, README and supporting documentation/manifest where relevant |
| Total | 100 | Attainable, bounded, deterministic and explainable |

Use heading-specific anchors and synonyms/concept evidence from README, not exact metadata terms alone. Keep provider-centric integrations deferred where they conflict with the native-first scope. Distinguish evidence of documentation from runtime, implementation or compatibility proof. Record dimension breakdown and matched evidence; avoid model-only ranking, inflated certainty, keyword-count bias or double-counting. Licensing, source identity, valid evidence, scope, privacy and permanent uniqueness are mandatory gates, not substitutes for creative relevance. Calibrate threshold on actual positive/negative fixtures and recent reports; initial proposed threshold remains 60 until evidence supports a change. Test attainable 100 and low-signal false positives. The human assesses adoption separately.

## 5. Publication and operational resilience

Target 12; when healthy discovery/refill is exhausted and a nonempty report meets rights/source policy, publish the actual qualified count with shortfall reason. No repeat, padding or dilution. Distinguish partial evidence health from unavailable/failed search coverage; preserve existing fail-closed handling for unavailable channels/incomplete mandatory search coverage until a separately verified degraded-mode policy is approved. Zero eligible findings produces a truthful diagnostic, not a fabricated report. Evidence artifacts must survive failure, record raw/unique/new/excluded/enriched/evaluated/selected funnel by heading, scores, rejection causes, search coverage, publication membership status and source mix; no private membership lists in public artifacts. X-ready draft matches selected findings only, manual review.

## 6. Implementation and acceptance

1. Audit existing workflow, source, historical ledger, current CI; pin baseline. Establish lifetime ledger migration coverage and privacy mechanism.
2. Implement durable membership, exclusion at all three stages and same-day idempotency. Test multi-day/month, >90 days, fingerprint change, renamed repo, previously observed but not published, migrated prior IDs, malformed/absent history, concurrent/retry/readback behavior.
3. Expand and rotate discovery under documented limits. Test actual planned budgets, page/range variation, query coverage, pacing/retries and early exclusion. Verify that 500+ budget does not promise 500 distinct returns.
4. Implement calibrated scoring and evidence-backed eligibility, test concept synonyms, README-only evidence, appropriate rejection, attainable maxima, heading variety, rights and no padding. Compare with V1 for real samples and include explainability.
5. Replay incident and repeat fixtures; run offline suites, exact-head CI and read-only live preview. Confirm no repeated published IDs, sufficient relevant findings, truthful shortfall, >=70% OSS, <=3 supplemental, <=1 per heading, <=24 evaluation slots, <=12 final, evidence diagnostics. Validate historical membership without leaking private records.
6. Only after verified gates, authorized promotion through normal protected PR, confirm one production publication with readback, no duplicate report, one unchanged schedule, and record LOCKED receipt. Review seven daily runs for yield, novelty, score distribution and relevance. Do not claim LOCKED before real evidence.

## 7. Non-goals and release safeguards

No plugin version change, site/MCP change, paid external provider, private story mutation, autonomous lesson import or implementation. Responsible Adoption remains research -> human review -> rights/compatibility/attribution -> approved change. Never modify prior report comments to hide repeats. No bypass of branch protection, private history exposure or weakening source/rights criteria. Rollback via reviewed source/config reversion; preserve publication ledger and same-date idempotency. Record PASS/FAIL/BLOCKED/UNVERIFIED by acceptance item and exact commit/run. Issue #45 stays open until acceptance.

## 8. Legacy migration receipt (2026-12-02)

Read-only audit of the original private state branch at checkpoint `4651cea02e34b4a3155e78166931d888c2b0cde2`: 77 published daily reports (Sept 13–Nov 28), 1,702 main/Creative Focus listings, 1,205 distinct historical aliases, 1,182 stable IDs from review history. The 23 historical aliases absent from the state map were resolved against GitHub repository metadata or GitHub's permanent repository-ID redirects; union 1,197 stable IDs. This preserves rename continuity, including the Creative Focus companion. The original search did not require public visibility, so publishing the legacy identities would violate the privacy boundary. The minimized seed is prepared in an isolated **private** legacy repository branch, not in Studio source or artifacts; no original history mutation. Require the encrypted GitHub Actions repository secret `PLOTPICKLE_RADAR_LEGACY_HISTORY` containing the validated seed. The connected GitHub capability cannot create repository secrets. Owner provisioning is a release blocker, not an excuse to bypass verification. Private data is never printed by the runner. Read-only preview may run without seed to evaluate current Studio discovery, but full live acceptance rejects missing/invalid seed; production fails closed before publication. After confidential provisioning, rerun exact-head live verification and merge only if all gates are green. No extra daily scheduler.
