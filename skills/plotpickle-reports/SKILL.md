---
name: plotpickle-reports
description: "Use for scored screenplay reviews, Show rubric, rubrik, screenplay benchmark bands, and PlotPickle Reports: project, story, characters, scenes, dialogue, production, feedback, connections, project-readiness, or printable/exportable story reports sourced from actual PPF records."
---

# PlotPickle — Reports (v0.8.21)

## Creator control: critique, coach, rewrite, save

Before responding to any story critique, coaching, rewrite or save request, follow the [Creator Control contract](../plotpickle-elara/references/creator-control.md). Critique and coaching are read-only. Ask before offering replacement text unless the writer explicitly requested it; written alternatives are unsaved proposals. Apply or save only an exact writer-authorized change through the existing revision guards and independent readback. Ambiguous improvement requests default to diagnosis and clarification, never automatic rewriting.


For scored screenplay reports and requests for the rubric, rubrik or scoring chart, follow [Screenplay rubric](references/rubric.md). Lead with score /100 and uppercase band from the exact weighted result. Offer “Show rubric” and show the full matrix on request, even without a draft. Keep standalone Cold Read ungraded. Use the rubric’s revision-coaching format for the ranked recommendations in a scored screenplay report. Run the rubric’s setup → choice → payoff check on one major turn; show it on request or within an existing ranked recommendation when it helps the writer.


Use [native Studio](../plotpickle-studio/references/native-studio-v3.md) **Home → Reports** (sixth card) for reports, on explicit request and authorized source. Project, Story, Characters, Scenes, Dialogue, Production, Feedback and Connections are report types available on request, not additional required native menus; original desktop production-report references remain historical.

## Source and truth

Read `../read-plotpickle-project/SKILL.md` and locate the latest actually available saved `.ppf.json`, screenplay/scene records and relevant supplied media. Each report must identify project ID, revision, raw-file SHA-256, source filename, and data/evaluation time if applicable. Do not infer active project from a previous chat, forge source refs or count the full canonical 24 blocks / 96 Mini-Blocks / 2,400 slots as populated. Return `unknown` or `not recorded` where sources are missing; do not transform estimates into measured production facts. Read-only by default: no database, changes to screenplay, native Save/Lock, approvals, media, revision history or provider connections.

For users without a PPF, offer a *clearly labelled draft report template*, not invented populated metrics. Use documented assumptions for estimates and cite the associated source passage IDs or source fields. Report credentials/connection statuses only from a current authorized provider probe; static service catalogues never mean Connected. Reports may embed approved artwork if actually supplied and accessible, otherwise show missing/review-required.

## Functional outputs

- **Project**: identity, source revision, element counts, declared plan and image-map coverage, saved/locked states verified from current records.
- **Story**: Act/Sequence/Block/Mini-Block progress based on actual saved records; pacing, threads and payoffs are marked interpretive when not measured.
- **Characters**: screenplay cue counts, dialogue by speaker, source references, world/visual continuity gaps.
- **Scenes**: scene heading/order, screenplay passages, Block associations, linked cast/locations when recorded.
- **Dialogue**: count and word statistics from source cue records; never fabricate speech duration.
- **Production**: shot/media state, needs, breakdown and schedule from project; absent schedule means no schedule.
- **Feedback**: only stored project feedback/review threads, with unresolved status; never assume no notes means approval.
- **Connections**: current *verified* provider operations only; unavailable/unchecked remains unverified.

Use standard ChatGPT document, spreadsheet or PDF creation tools if the user asks for a finished exported artifact. The portable CLI `scripts/reports.py` produces an evidence-bound JSON or Markdown readout without external packages. Example: `python3 scripts/reports.py --project story.ppf.json --format markdown --section all --out reports.md`. For source-specific layouts supplement the CLI with screenplay/asset evidence and candid uncertainty. The helper cannot attest media bytes without supplied assets, has no provider authentication and does not create a live dashboard.

## Validation

Run `python3 scripts/test-reports.py` for structural and safety coverage; also check a real current PPF sample. A successful generated report is a **draft analytical projection**, not project canon, a saved report database or a completed production. Existing desktop Windows reports are references, not a live synchronized source.


## Production > Handoff and asset completeness

Route asset storage, transfer gaps, source/character/world review and readiness questions to `../plotpickle-assets/references/asset-handoff.md`. Generate a current scoped report with `../plotpickle-assets/scripts/asset-handoff.py`. Show transfer completeness separately from approval, Save/Lock and editor readiness. Read the newest actual receipts; historical bundled The Third Bell inventories are not live status. Explain each blocker and the exact shot/cue needing attention. Unknown visual continuity requires review; do not invent a wrong-character diagnosis from a file hash.

## Screenplay craft calibration

When explicitly scoring a screenplay, use [Screenplay craft calibration](../plotpickle-creative/references/screenplay-craft-calibration.md) for evidence and form-aware diagnostics, not as an additional score or weight. Keep the existing rubric exact; mark familiar-reader limits, incomplete evidence and avoid double-counting.

## Optional First Ten Pages Check
For an explicit opening or first-ten-pages review, use [First Ten Pages Check](../plotpickle-creative/references/first-ten-pages.md) and Learn #104. Read-only, ungraded, scoped to verified available opening pages. Do not rewrite, save, score or silently expand the authorized source.

## Optional Film Performance and Shooting Ratio and Coverage Labs
Use [Film Performance Lab](../plotpickle-creative/references/film-performance-lab.md) and [Shooting Ratio and Coverage Lab](../plotpickle-creative/references/shooting-ratio-coverage-lab.md) for explicit evidence-based comparison or read-only production planning (Learn #13). Keep existing scoring exact and independent; distinguish receipt-backed captured duration, generated candidate duration, actually placed moving frames, still counts, storage by independently verified store/hash and unknown fields. The optional local pure-data helper `scripts/coverage-analysis.py` evaluates fictional or authorized observed input only. No project writes, production/resource commitments, automatic generation, pricing or capacity claims.

## Optional Readers Panel — 16 modeled perspectives
Open Control → Production → Agents (PickleCrew), or when explicitly invited to compare alternative dramatic approaches, use [Readers Panel](../plotpickle-reports/references/reader-panel.md) and the exact source-pinned private packet helper. Sixteen fictional lenses inspired by MBTI preferences, no demographic or personality claims. Run genuinely independent isolated reader invocations only when the host provides them; report actual completion and preserve dissent. No automatic adoption, rewrite or save.
