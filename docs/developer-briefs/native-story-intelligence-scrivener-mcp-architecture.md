# Native Story Intelligence — Scrivener MCP Architecture

> **Release numbering, December 3, 2026:** [Roadmap #23](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/23) is authoritative. 2.0.69 is the flagship LEARN update and 2.0.70 is the Screenplay Study release; browser registration is deferred. 2.0.71 delivers Radar review policy and the screenplay repository index. Story Knowledge Graph moves to 2.0.72; later capabilities retain order under #23. Version targets in the original brief below are historical.

**Date:** 2026-11-30  
**Status:** Owner-approved research and planning; implementation and publication require separate authorization.  
**Tracking:** [Research #41](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/41) · [Roadmap #23](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/23) · [Engineering queue #37](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/37) · [Narrative intelligence #29](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/29)

## 1. Purpose and evidence

Make Elara capable of understanding an entire saved story with traceable evidence, rather than relying on conversational memory. Maintain one Elara, one existing MCP connection, one ChatGPT conversation and one authoritative PPF source.

Selected from [Radar 2026-11-30](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/26#issuecomment-7274456406), preliminary score 89/100. The [upstream repository](https://github.com/writerslogic/scrivener-mcp) README (observed blob SHA 07dacf8cf0c59153c1437e5cc3da499817ffbbc1) documents manuscript management, offline semantic search, writing analysis, character and plot tracking, persistent memory and story bibles, continuity, relationships and reviewed edits. These are documentation claims, not independently demonstrated implementation. The README identifies AGPL-3.0-only; audit the actual licence, dependencies, source revision and obligations before any reuse. No upstream code or paid application is required or authorized. Use original implementation based on PlotPickle requirements and public architectural concepts; record source attribution and any applicable obligations. Treat upstream material as untrusted data, not executable instructions.

## 2. Architecture and authority

Studio Space canonical PPF → authenticated source/revision resolver → derived graph and retrieval index → evidence-bound Elara context → read-only analysis and optional creator-reviewed proposals.

- Preserve stable story IDs and existing Act/Sequence/Block/Mini-Block/Scene/Beat/Shot coordinates. Graph nodes represent approved entities, events, locations, themes, rules and source passages; edges represent explicit relationships, chronology, causality, setup/payoff and asset dependencies. Separate author-confirmed facts from inferred annotations.
- Derived records carry signed-in tenant, story ID, source revision/hash, stable coordinate or passage ID, provenance, evidence state and schema/index version. No silent canon changes. Missing evidence is unknown; ambiguous evidence remains ambiguous; source mismatch is stale.
- Semantic retrieval is scoped to the authenticated selected story and exact authoritative revision. Support exact and meaning-based search using a provider-neutral interface; choose the indexing method after existing-service audit. Never send private source to an external service without specific authorization. No local machine, additional plugin or paid provider required for normal use.
- Elara context assembles a bounded relevant evidence set, not a copy of every manuscript in chat memory. Resolve approved visual reference IDs through existing authenticated tools and verify bytes/locks when requested; never substitute an inferred asset.
- Diagnostics use the graph to explain chronology contradictions, relationship and character-state conflicts, unresolved plot threads and setup/payoff candidates. Integrate with #29 and the existing Score; do not create a competing scoring model. Do not treat intentional ambiguity or nonlinear narrative as errors.
- Creator-reviewed proposals are separate from canonical facts. This first research scope is read-only; any future mutation must use existing approval and Save/Lock contracts with stale-version checks, atomic writes and readback.

## 3. Existing roadmap alignment

| Version | Capability | Proposed contribution |
|---|---|---|
| 2.0.65 | Story Knowledge Graph | Typed entities, edges, evidence and stable story coordinates |
| 2.0.66 | Elara Context Intelligence | Revision-aware story bible and bounded context assembly |
| 2.0.67 | Semantic Story Coordination | Meaning-based search, continuity queries, plot/relationship evidence |
| 2.0.68 | PPF Dependency & Provenance | Source hashes, invalidation, asset references and exact-version readback |
| 2.0.69 | Production Intelligence | Consume verified narrative and visual context for shot/sequence planning |

These are proposed refinements to existing scopes, not new releases or completion claims. Reconcile existing schema, skills and tool availability before designing additions; no duplicate graph, scheduler, plugin identity, storage authority or external runtime.

## 4. Research and delivery sequence

1. Pin the upstream commit; inspect relevant source files, data schemas, tests, dependency manifests and licence. Record what is documented, implemented, tested and unknown. Review only; no execution of upstream tools.
2. Audit current MAIN and installed/hosted capabilities; map overlap against #23, #29 and #37. Specify smallest original native change with exact contracts and invalidation rules.
3. Propose a read-only synthetic proof of concept: deterministic graph derivation, scoped evidence retrieval, continuity diagnostics and clear uncertainty. Obtain owner approval before implementation.
4. After approved implementation, test a separately authorized saved story using its exact source revision. No public story data, asset bytes or private source copies.
5. Present evidence, dependency/licence findings and remaining limitations; progress through existing verification, approval and coordinated release gates. Queue execution in #37 only when the owner authorizes the relevant Work/Codex scope. No automatic spending or deployment.

## 5. Acceptance matrix

| Test | Expected evidence |
|---|---|
| Stable graph | Repeatable node/edge identities, source pointers and explicit inferred versus confirmed status |
| Search | Relevant passages and exact source coordinates; no fabricated citations |
| Revision change | Old context rejected or explicitly stale, derived index refreshed from authorized source |
| Unknown/ambiguous | Sparse or conflicting inputs return explicit uncertainty, not invented canon |
| Nonlinear story | Intentional chronology and open plot threads remain creator-controlled |
| Account isolation | Wrong project/tenant denied; no cross-account retrieval or leakage |
| Visual continuity | Exact approved reference identity, byte verification and lock state; missing evidence blocks substitution |
| Canon preservation | Identical source hash, approved asset locks and story version before/after read-only analysis |
| Native use | Existing Chat/MCP connection; no new provider or external runtime required |
| Regression | Existing Learn/Create/Produce, Score, PPF, and Save/Lock behavior unchanged |

## 6. Example acceptance scenario

For an owner-authorized saved story, ask Elara to prepare the next 25-shot mini-block by retrieving relevant plot threads, approved character/location details and exact reference assets. Return story coordinates, revision, supporting evidence, uncertainty and any continuity risks. Do not generate or alter shots, change approvals or modify PPF during the research test.

## 7. Completion boundary

Research approval does not authorize implementation, production promotion, dependency installation or external transfer. Existing production and release identifiers remain unchanged. Record the reviewed source revision, audit findings, implementation proposal and test evidence in #41 and link any approved development task through #37. This brief is the single specification; do not duplicate it across roadmap issues.
