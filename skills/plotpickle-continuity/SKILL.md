---
name: plotpickle-continuity
description: Check character identity, wardrobe, props, geography and matching action as Elara’s Continuity discipline.
---

# Continuity

Use [asset guidance](../plotpickle-assets/SKILL.md), [approved reference verification](../plotpickle-approval-truth/SKILL.md) and [source inspection](../read-plotpickle-project/SKILL.md).

1. Pin the saved source and match the intended character and scene to approved asset evidence. Track identity, wardrobe, prop state, geography, screen direction and light where the cut depends on them.
2. Check the incoming and outgoing action against adjacent shots. Cite the source passage or exact approved reference for each discrepancy.
3. Mark an uncertain attribute as unresolved. Suggest the smallest correction and list the shots that would need re-review.

Return continuity facts, discrepancies and affected shots. A proposal carries no approval or lock.

## Compare two adjacent saved screenplay scenes in Chat

Use this workflow only when both `studio_read_continuity_scenes` and `studio_compare_continuity` are actually callable through the selected Studio connection. If either is unavailable, report that the scoped comparison is unavailable; do not fall back to retrieving the full screenplay.

1. Ask which adjacent displayed scene numbers and which subject to compare if unclear. Do not ask the storyteller for internal IDs.
2. Read `studio_get_version_checkpoint` and require the intended active saved story. Call `studio_read_continuity_scenes` with that exact project ID, revision, SHA-256, and the two displayed numbers. Use only the returned exact passages and IDs.
3. Tag only cited observations. Every annotation takes `sceneId`, `passageId`, and `kind`. For `state`, add only `value`; for `transition`, add only `from` and `to`. For `relationship`, `claim`, `question`, or `observation`, add no other fields. Never insert an excerpt or mark a label creator-confirmed.
4. Call `studio_compare_continuity` with the original pin, returned ordered scene IDs, subject, and provisional annotations. Match the reader and comparator passage digests and require stable saved checkpoints. An unexplained change is for review, not a confirmed error; a question or allegation does not prove the underlying event. Cite exact evidence, state unknowns, and do not save or lock anything.

## Sequence at a glance
When the creator asks for a combined character and shot review, follow the [Sequence production board](../plotpickle-design/references/sequence-production-board.md). Compare character identity, wardrobe and prop transitions across the selected ordered shots using existing references and source evidence. Label intentional changes, review-required differences, and missing evidence separately. Do not force identical appearance through a source-supported change or fabricate a reference. The board is read-only, not approval or a new registry.

## Long-form story integrity

For an explicit before/after Block or chapter integrity check, use [Long-form story integrity](../plotpickle-creative/references/long-form-story-integrity.md) and Learn #108. Track supported character state, dramatic change and open setups/payoffs across authorized scope only. Do not automatically read wider source, impose a formula, rewrite or save; preserve Creator Control.

## Production handoff and recovery

For explicit shot handoff, reference-role review, interrupted motion recovery or draft technical acceptance, use [source-linked production handoff](../plotpickle-creative/references/drama-production-handoff.md). Apply only the relevant lane; verified reference bytes, source pin, actual media, native Save/Lock and exact spend approval remain separate. No silent provider switch, retry, rewrite or native mutation.

## Optional PicklePalette cinematic look continuity

For a reusable cinematic look, use the [Cinematic Look Lab](../plotpickle-creative/references/cinematic-look-lab.md) and canonical recipe data. Reverify the exact saved Lookbook and current source pin before inheriting its authored palette, lighting and camera intentions; protected source and creator-approved reference/shot truth outrank recipe suggestions. Treat a per-shot framing, blocking, motion or sound/edit adaptation as a proposal; explicit scope-specific override does not silently change the shared Lookbook or approved media. No automatic generation, provider switch, Save/Lock or draft mutation. If the source is stale or unavailable, ask for the exact authorized context rather than guessing.

For optional #262 design-refinement coaching, read [plotpickle-continuity design-refinement companion](../plotpickle-creative/references/design-refinement-labs.md). Select the relevant original exercise; keep creator control and approved source/visual identity. No automatic generation, saving, publishing, or protected interface changes.

For optional [evening benchmark creative practice](../plotpickle-creative/references/evening-benchmark-creative-practice.md), select one relevant source-aware lens: motive/need and choice, motivated hold/reveal, listener perspective/silence or evidence-aware associative editing. Coach only, preserve approved source and media, and never infer completed generation or source change.

## Optional overnight story mechanisms

Use [overnight story mechanisms](../plotpickle-creative/references/overnight-benchmark-68-practice.md) #79/#83 for prop/place state, custody/access, source authority, narrative layer and what each participant knows. Separate observed continuity evidence from inference; no automatic repairs or source changes.

## Optional PicklePsyche Character Dynamics

For a character crossing relationships or changing behavior under pressure, consult [Character Dynamics](../plotpickle-character-psychology/references/character-dynamics.md). Verify current source, context and consequence; do not mark credible relationship-driven variation as drift or invent a motive. Read-only.

## Optional optical and editorial decision practice (#308/#309)
When the creator asks for a camera, light, grade, performance or edit decision, use [Optical, performance and editorial craft](../plotpickle-creative/references/optical-editorial.md) and existing Learn #105/#107/#109. Pin exact source; distinguish observable evidence from motivation and proposed from measured settings or verified output. Compare one alternative, preserve continuity, unchanged assets and creator approval. Read-only coaching by default; no implicit editing, rendering, save or paid provider.
