# PlotPickle Radar — Developer Brief

Status: approved design basis; staged implementation specification (not deployed).
Tracking: #24; roadmap #23; release standard #20; verification #22.

## 1. Product intent
Technology serves creativity. Education empowers the storyteller. The human remains the author.
Recreate the original OSS Radar as PlotPickle Radar, a GitHub-native, creative-first research engine. No Radar UI, dependency, or scheduler in the Studio plugin. No Windows Software Factory. One engine, one daily schedule, one evidence trail. The original runner remains operational until a separately approved cutover.

## 2. Approved architecture
Four research channels -> Evidence & Licence Verification (relevance, quality, rights, provenance) -> Learn / Create / Produce -> GitHub Projects (approved discoveries and development opportunities).
The creative journey is iterative, with learning throughout:
| LEARN | CREATE | PRODUCE |
|---|---|---|
| Storytelling, Education, Creative Exploration | Imagination, Discovery, Development | Visual Storytelling, Filmmaking, Technology |
| Story craft | Ideas | Storyboards |
| Film language | Stories | Cinematography |
| Creative exercises | Characters | Previsualization |
| Story analysis | Worlds | Editing |
| Mentorship | Screenplays | Sound & music |
| Creative criticism | Pitch decks | Presentation |

Research areas: Stories; Characters; Worlds; Ideas & Development; Pitch & Presentation; Visual Storytelling; AI & Technology. Owner-approved equal research allocation: LEARN 25%, CREATE 25%, PRODUCE 25%, AI EVOLUTION 25%. Equal planned heading budgets; actual qualified findings may differ. Owner-approved source allocation: 70% GitHub OSS, 30% external metadata discovery (10% each OER, Literature, Research). Preserve all 37 topics and do not pad reports. Education is cross-cutting. Research all seven areas and all 18 journey topics. Publish at most three distinct qualified findings per main pillar (Learn, Create, Produce), maximum nine creative findings. All four channels may contribute to any pillar. Add one protected AI EVOLUTION section of up to three qualified technical findings, for a maximum of twelve total. No separate OSS Rules list or duplicate digest in the human report. Never pad. Preserve full research telemetry and alternate candidates in bounded artifacts.

## 3. Channel adapters
- OSS: reuse the original GitHub discovery, query pacing, enrichment, scoring and source evidence. Target writing pedagogy, character/world development, pitch, visual production, and AI/plugin progress. Avoid generic technology dominating.
- OER: stage the OERSI open search API (https://oersi.gitlab.io/oersi-pages/en/docs/integrate/metadata-search/) for a bounded metadata-only pilot. Verify current API/feed, authentication, access terms, attribution and item-level rights before enabling.
- Literature: stage Project Gutenberg catalogue discovery through the independent Gutendex JSON API (https://gutendex.com/). Use metadata and links; validate edition, translator, jurisdiction and rights before reuse.
- Research: stage bounded keyless OpenAlex catalogue queries (https://help.openalex.org/api/authentication/). Metadata openness does not establish full-text rights. Prefer review papers and education/creative studies; qualify claims and limitations.
External adapters are staged for read-only preview; actual availability and relevance require live verification. No production activation. Use official supported endpoints; no arbitrary crawling, paywall bypass, hidden credentials, downloaded code execution, or third-party instruction execution. Per-adapter rate limits, bounded retries/timeouts, quotas, and explicit partial/unavailable status. Start with OSS parity and one external adapter at a time. No new schedule for any channel.

## 3a. AI EVOLUTION (protected technology watch)

**Emerging AI concepts, multi-model capabilities and plugin architecture.**

Research the concepts behind generative AI systems, not only releases or engineering infrastructure. Use this example taxonomy:
- Product: generative AI assistants/chatbots, user-facing apps and creative workspaces.
- Engine: LLMs, foundation models and specialized multimodal models; study inference and generation methods, without assuming all outputs use the same prediction mechanism.
- Capabilities: text, image, audio and video understanding/generation; distinguish native multimodal models from products that coordinate several specialized models (multi-model routing and interoperability).
- Runtime: skills, harnesses, agents, tools, MCP, reasoning/planning, context, memory, retrieval, grounding, evaluations and human control.
- Architecture: plugin/app design, generative interfaces, distribution, security and reliability.

Discover newly relevant concepts, architectural patterns and documented implementations even if no new product release occurred. Each finding should explain what the concept means, its place in the AI stack and practical relevance to PlotPickle. Separate documented availability from announcements or experiments. Preserve the protected Top 3 and existing rights/evidence gates.
Continue the original Radar's architecture intelligence. Monitor emerging AI concepts/models, ChatGPT plugin/app architecture and capability changes, MCP/tools, skills and orchestration, context/memory/knowledge graphs, generative UI, multimodal workflows, security/privacy/reliability, developer tools and release automation. Prioritize primary documentation, official changelogs, official release feeds and verified OSS evidence. The exact approved source adapters and access terms must be verified before enabling; do not claim an announced change is available to every account. Reserve the same 25% planned research capacity for AI EVOLUTION as for each creative pillar. Use distinct technology scoring and reserve up to three report slots regardless of creative shortlist volume. A candidate selected for the technology watch must not repeat in creative headings; if no qualified technical finding exists say so. Each item explains what changed, why it matters to the existing Studio, evidence/rights/risk and a recommended investigation. Keep the research-only, human approval gate. Add dedicated regression fixtures for saturated creative pools, technical-only candidates, cross-section duplicates, weak evidence, and empty watch sections.

## 4. Original implementation reuse
In the existing private PlotPickle repository, inspect the original discovery contract and adaptive/creative configuration; GitHub discovery, enrichment, normalization, scoring, creative-focus, learning-evolution, OSS Rules, history, state store, issue lifecycle, renderers, digest, evidence bundle and orchestrator. Retain the original regression suite (discovery, rate limit, history, Creative Focus, OSS Rules, learning/evolution). A private source inventory and dependency/licence review must precede any transfer to the public Studio repo. This public brief and contract are independently authored; no private source or historical reports are included.

## 5. Normalized candidate and evidence contract
Each finding must include stable canonical ID (repository ID, DOI, catalogue/edition ID or canonical URL), channel, source URL/title, author/publisher where available, retrieval date, publication/release date when known, evidence excerpts or factual summaries with provenance, Learn/Create/Produce tags, research area, licence identifier and licence evidence URL, rights scope (metadata, code, text, assets separately), jurisdiction caveats, score explanation, current Studio coverage, possible benefit, learning/practice proposal, proposed action and human disposition.
Deduplicate across channels using stable IDs and canonical URLs; suppress unchanged prior findings, allow documented material changes or requested review. Do not treat popularity as quality. For literature and educational resources, age alone is not disqualifying; current evidence and enduring value matter. Score educational/creative relevance 40, actionable learning value 25, Studio fit 15, evidence 10, maintenance/licence feasibility 10. Separate AI scoring and hard rights/security gates. Technical watch weights: strategic Studio relevance 35, practical benefit 25, novelty/material change 15, evidence 15, compatibility/risk 10. A technical finding need not have a direct creative topic if it demonstrably benefits current or future Studio architecture. Unknown rights = reference/watch only, not adoption. CC BY requires attribution; CC BY-SA/GPL/AGPL compatibility review; NC requires intended-use review; ND no adapted redistribution; CC0/public domain verify scope and jurisdiction. MIT/Apache notices and obligations apply. No automatic copying of curriculum, media, or code.

## 6. Responsible Adoption and reporting
Every recommendation answers: What can this teach a storyteller? How does it develop imagination? Can it become a lesson, exercise or creative technique? Can it improve Elara's mentorship? Does it improve an existing workflow?
Map against the verified current curriculum and Studio features (81 lessons / 12 topics is the existing baseline; refresh before evaluation). Distinguish verified gap from hypothesis. Prefer independently authored examples, exercises, lessons and skills, with attribution and rights clearance. Human remains author and adoption authority.
Monthly [PLOTPICKLE RADAR] issue with one idempotent dated report, a brief channel-health line, three creative headings and a protected AI EVOLUTION heading, each with at most three distinct findings. Each item provides source, documented relevance, rights status and a proposed next step. Keep detailed telemetry, alternative AI candidates, OSS Rules and optional public digest in evidence artifacts, not appended to the human report. Preserve legacy history with migration receipts; do not publish private historical content. Store machine state apart from human report; retain one compact state snapshot, bounded artifacts and rollback pointer. An unavailable channel never fabricates results or suppresses healthy channels. Approval -> linked development issue -> Project intake -> implementation/test -> LOCKED release. No automatic implementation issues, adoption or production changes.

## 7. Delivery sequence
1. Inventory private modules, dependency/licence boundaries, old workflow health and state schema; verify Studio baseline.
2. Implement shared channel contract and OSS parity with creative queries, category selection and scoring. Offline fixtures first; no production publication.
3. Implement OER adapter, then Literature, then Research, with source-specific approval and access checks.
4. Extend normalization, evidence/rights gates, cross-channel dedupe, history, and report renderer. Preserve same-day idempotency and original Creative Focus/OSS Rules value.
5. Run shadow/manual report on isolated branch; compare against legacy output and verify no private data publication. Record actual source health and evidence.
6. Verify Project intake with a human-approved example. Native Projects operations may require owner setup/authorized API permission; use linked issues rather than claiming unsupported automatic Project writes.
7. Owner-approved cutover: enable exactly one daily schedule (retain existing 04:24 America/Toronto unless changed), disable old schedule only after successful parity/rollback proof. Verify first published report and subsequent scheduled execution. If failure, restore previous schedule and stop new one; no simultaneous production publishers.
8. Separately remove the obsolete plugin Radar bridge from future packages under release standards. Radar itself does not require a plugin version bump.

## 8. Required acceptance tests
- [ ] Four channels represented with explicit enabled/disabled/partial/unavailable status; disabled channels make no calls.
- [ ] All 18 creative-journey topics are mapped; no more than three findings per creative pillar, nine creative total, three protected technical findings and twelve overall; no duplicate source across sections; education/creative research dominates when adequate candidates exist; no weak-result padding.
- [ ] Positive/negative rights fixtures: missing licence, licence scoped only to code, CC BY attribution, NC/ND restrictions, incompatible share-alike, jurisdiction uncertainty.
- [ ] GitHub legacy regression parity, bounded pacing/retries, stable IDs, duplicate suppression, material change, same-day rerun, monthly rollover, state round-trip.
- [ ] Independent failures (403/429/timeouts/malformed payload) preserve healthy channels and explicit failure telemetry.
- [ ] Prompt-injection / hostile README / unsafe link / oversized input fixtures; no execution of external content or secrets in logs.
- [ ] Evidence-backed scoring, curriculum comparison, actionable learning proposal, source link, human approval only; no invented capability gaps.
- [ ] Shadow report and state migration verified, no public private-source/history leakage; release evidence and rollback documented.
- [ ] One daily schedule verified after authorized cutover; no plugin or user project mutation.

## 9. Definition of done
A verified GitHub daily PlotPickle Radar report, powered by approved source channels, supports Learn, Create and Produce with evidence-backed, rights-aware research. The approved proposals feed the existing Development Project. No parallel factory, plugin Radar feature, or redundant scheduled runner. This foundation does not certify external integrations, workflow health, full migration or production readiness.

## Responsible Adoption policy
Discover → Learn → Verify → Adapt → Adopt. Catalogue metadata and repository licence signals do not establish permission to reuse content. Require source/version, licence evidence and scope, compatibility review, required attribution/notices, and human approval before adoption. Unknown rights remain reference-only. No content imports, paid access or credentials in the preview. Persistent publication remains outstanding. Source and heading budgets are implemented for preview; actual live distribution and relevance require verification.

## Source allocation (70/30)
Daily planned intake: 100 candidate pointers, 70 GitHub OSS and 30 external (10 per source). Each heading receives 25 pointers; alternate 17/18 OSS and 8/7 external by UTC day. Rotate three GitHub query families per heading per day and one external query per source/heading. All 37 OSS topics remain configured and rotate over time. Up to 16 OSS README enrichments (four per heading); unified preliminary evaluation shortlist up to 24 (six per heading); report up to 12 (three per heading). No forced findings, redistribution on source failure, or weakened evidence and rights gates. Candidate intake is not API response size or request count. Gutendex may return a fixed page; only allocated pointers are examined. Review quality after seven daily runs; no production schedule yet.

## OSS-first publication policy
The 70/30 intake budget is not a report quota. Publish known open-source licence-signal GitHub projects first, subject to relevance, evidence and human review. At least 70% of the main report must be qualified OSS projects; no more than three supplemental external findings total and one per heading. A full 12-item report therefore contains at least nine OSS leads. If qualified OSS is scarce, publish fewer items rather than substituting catalogue results. Public repositories with unknown licence signals remain reference-only research leads outside the main report. A licence signal is not completed licence verification or approval. The 24-candidate evaluation also prioritizes known-licence OSS. Extra external leads remain in bounded evaluation evidence, not in the main report. All 37 topics and four channels remain active.


## Detailed reporting and 12-finding acceptance revision
Owner requested restoration of original detailed criteria, scores, coverage, age/history and X-ready social draft, exactly twelve findings rather than routine shorter reports. Preserve four headings with three distinct findings each, minimum 70% known-licence OSS, maximum three external supplements. Keep 100 initial raw pointers (70 OSS, 30 external), 24 final preliminary evaluation slots, 12 published findings. If initial selection is short, up to two additional 70-pointer OSS-only search passes are allowed (240 maximum combined raw pointers on exceptional shortfall days, not the default). Preserve evidence and licence gates; never pad or lower thresholds. If still short, fail publication and retain evidence rather than publish a misleading 12/12 or partial normal report. Restore actual legacy discovery/enriched scores, weighted dimensions and penalty alongside separately labelled current preliminary ranking; query/README evidence, targets, activity, review history, age and discovery coverage; compact 90-day observed public OSS identity history beginning with upgraded reports, not private historical transfer. Add copy-ready long-form X/thread draft derived only from the same selected twelve findings; no automatic social posting. Production remains locked until updated acceptance passes.
