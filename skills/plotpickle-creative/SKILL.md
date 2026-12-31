---
name: plotpickle-creative
description: Use PlotPickle's verified, extensible screenplay curriculum with source-linked creative decisions and verified story production handoffs. Also run read-only evidence dashboards and the original Structural Score for an explicitly selected saved Studio story.
---

## Current hosted core routing — November 11, 2026

Use `../plotpickle-studio/references/hosted-core.md` for the current Sites-hosted core and Elara handoff. This routing supersedes older source-only, independent-host migration, and mandatory separate Transfer setup descriptions. Follow the [current native Studio](../plotpickle-studio/references/native-studio-v3.md) navigation (Skin V2 Home and nonconflicting Skin V1 child layouts), with the original project truth rules and current authenticated App connection. Elara converses in this ChatGPT conversation while the application runs beside it; do not add a website chatbot or request an API key for chat.


# PlotPickle — Creative System (v0.8.25)

## Creator control: critique, coach, rewrite, save

Before responding to any story critique, coaching, rewrite or save request, follow the [Creator Control contract](../plotpickle-elara/references/creator-control.md). Critique and coaching are read-only. Ask before offering replacement text unless the writer explicitly requested it; written alternatives are unsaved proposals. Apply or save only an exact writer-authorized change through the existing revision guards and independent readback. Ambiguous improvement requests default to diagnosis and clarification, never automatic rewriting.


For scored screenplay reports and requests for the rubric, rubrik or scoring chart, follow [Screenplay rubric](../plotpickle-reports/references/rubric.md). Lead with score /100 and uppercase band from the exact weighted result. Offer “Show rubric” and show the full matrix on request, even without a draft. Keep standalone Cold Read ungraded.


Elara coordinates learning and creation inside ChatGPT, which is the human creative workspace. PlotPickle contains portable story tools and authored craft teaching; it is neither a background agent nor a repository of the user's private scripts or provider credentials.

## Authoritative story and lessons

For PPF import, identity, screenplay passages, four-act organization, storyboard 25-shot Mini-Blocks, image candidates, Save/Lock and guarded revisions, follow `../read-plotpickle-project/SKILL.md`. Never infer a successful durable native save from a chat response.

For teaching, use `references/curriculum-guidance.md`. The embedded `data/learn/` curriculum grows through reviewed topic files. Use the current inventory and source pins in `data/curriculum-index.json` and `data/curriculum-package-manifest.json` for totals. Run:

    python3 scripts/curriculum-bridge.py verify
    python3 scripts/curriculum-bridge.py search --query "character choice and pressure" --limit 5
    python3 scripts/curriculum-bridge.py lesson --topic character --lesson-id characters-choice-proof

Require `completeSnapshotVerified: true` before describing the embedded corpus as verified. All lessons are bundled, but this does not mean all curriculum quality reviews were completed: historical Foundations status was `complete`, eleven other topics `source-imported`.

## Coach me in Learn

When the learner asks “Coach me,” asks to practise a Learn lesson with Elara, or asks for coaching on a craft skill, use [Conversational coaching](references/learn-coaching.md). Ask one question at a time and let the learner choose, try and compare. Use a verified lesson or a labelled original exercise. No unsolicited rewrite, grade or project access. Ordinary review and rewrite requests keep their existing routes.

## Screenplay Study

For the Screenplay Study topic or educational screenplay analysis with Elara, follow [Screenplay Study](references/screenplay-study.md). Use the curated reference finder and original exercises for craft study. A public link is for the reader to open, not permission for Studio to ingest the script. Apply the authoritative story workflow above when the user is working on their own project.

## Cold Read
When someone wants first-reader reactions to a finished draft, use [Cold Read](references/cold-read.md). Start with the explicitly selected clean copy, distinguish suspense from confusion, verify printed-page quotes, and report Protect / Test / Leave alone. Do not confuse this pass with Structural Score or revise a screenplay without separate authorization.

## Elara's reasoning contract

1. Inspect actual current screenplay or saved source ID/revision/hash; do not derive state from a prior conversation summary.
2. Retrieve full relevant lesson sections and tie observations to exact screenplay passage IDs, distinguishing evidence, inference, unknowns and recommendations.
3. Use `scripts/craft-review.py` and `scripts/decision-preview.py` as read-only, source-bound assessment tools when available. Recommendations remain optional until accepted by the writer.
4. Only an authorized story revision may be applied via guarded Story Reader operations, followed by a real durable write and independent re-open. Editing a script invalidates only affected downstream media assumptions.
5. Learning → Assess → Propose → Decide → Create → Review is a creative loop, not automatic model training or an always-on software factory.

## Connections and motion

For music or song briefs, follow `references/connected-services.md` and `data/creative-services.json`; use Suno only through an independent authorized account with explicit paid action approval. For moving-video from storyboard stills, route to `../plotpickle-fal-production/SKILL.md`, with a no-spend plan first. A 3–15-second Motion Span contains 1–5 consecutive nominal 3-second positions within the same Mini-Block and preserves their addresses/passages/first-frame hash. The target is 72–360 editorial frames at 24 fps; provider native duration and actual cost must be checked separately. For still-to-animatic and draft film use `../plotpickle-animatic/SKILL.md`.

For default initial-image Save/Lock from verified images use `../read-plotpickle-project/references/default-save-lock.md`: Save → independently reopen → Lock → verify; creators may unlock exceptions. Do not equate automatically accepted production images to an explicit human final sign-off. No paid provider call, account authentication, native application write, or finished film is established by this skill alone.



## Native narrative diagnostics (development candidate)
See `references/native-narrative-intelligence.md`. Use only exact saved source bytes and human-confirmed evidence annotations. Do not present a verified metric until the helper runs successfully; never alter PPF or approved assets. No external provider is required. This source prototype does not itself establish a live hosted tool.

For a read-only creative preview use the native helper's `--preview` mode with explicitly unconfirmed source-linked annotations. Present provisional measurements and passage IDs, not creator approval. Do not fabricate confirmation or expose private story data to another service. Confirmed metrics require actual user-confirmed annotations.

## Scene audit preview in Studio
Use only when the creator explicitly selects the active saved story and asks for an audit. This workflow reads the active Studio copy including its saved screenplay, not the private Library or a different story. No automatic scans, project switching, writebacks, or Story Graph.

1. Call the selected Studio plugin's read-only `studio_get_version_checkpoint` and verify the requested active story. Stop if it is not active or not the one the creator selected. Then call `studio_get_state` once. Use its exact saved `sourceDocument` and do not repeat unrelated story content in the answer.
2. Review one focal scene and at most two consecutive neighbors. Propose only clearly supported annotations with canonical passage IDs, and mark all rows `confirmed: false`. Use the explicit source pin in the annotations.
3. Call `studio_get_version_checkpoint` again before running the analysis. Pass the structured tool results and annotation JSON unchanged to the bundled `scripts/studio-scene-audit.py --before BEFORE --state STATE --annotations NOTES --after AFTER` in temporary workspace files. Preserve the exact source document string; never recreate it from excerpts. Clean up scratch copies when done.
4. Present passage references, what the slice shows and what remains unknown. No quality score or creative approval. If either Studio tool, exact saved bytes, stable pin or Python is unavailable, report that this audit did not run; don't simulate a verified result.


## Sequence audit by Story Map Block (development preview)
For an explicit request to audit one selected Block (1–24) of the named active saved story, follow the two-checkpoint read-only workflow above and pass `--block N` to the same runner. Only use passages whose saved Block assignment matches. A scene can span Blocks: cite only its in-Block passages and preserve its actual scene ID. Never infer a Block from scene order or silently add a neighboring Block. If no passages are mapped, say so and stop. The number of scenes is determined by the saved map.

Show what each scene may contribute in that Block, available adjacent transitions, and setups/payoffs with both evidence citations. “Not observed in this Block” is not “missing from the story.” Keep observational and nonlinear modes available and label uncertainty. Coverage is not a grade. No switch, edit, project write, or Story Graph call.


## Character goals and turning points (development preview)
For an explicit request about one character in one saved Story Map Block, use the existing exact-source, two-checkpoint Block workflow. Add a `characterTrace` request as described in [native narrative intelligence](references/native-narrative-intelligence.md). Select one actual saved character cue in the Block; do not merge different cues, and leave uncertain matches ambiguous. Separate a character's own stated goal, another speaker's claim, depicted action and your inference. Show alternate readings separately. For a turning point, cite depicted before and after action in saved source order; don't fill an offscreen gap. If the writer corrects an interpretation, rerun with the revised provisional notes only. No screenplay edits, no canon/approval updates, no character database, and no Story Graph call.

## What the audience learns, and when (development preview)
For a request about information timing, use the same read-only Block workflow. Track one question with the optional `informationTiming` record in [native narrative intelligence](references/native-narrative-intelligence.md). Cite saved clues, reveals, repeats and payoffs in presentation order, even for nonlinear stories. Copy the same information detail into repeat rows; a new detail is its own reveal. Distinguish deliberate ambiguity, dramatic irony and possible confusion as separate hypotheses. Do not infer viewer reaction, first reveal outside the Block, or an unshown character belief. If evidence conflicts or is incomplete, mark it unknown. Use LEARN for practice: `structure/24b-dynamic-scenes`, `character/characters-choice-proof`, or `audience-psychology/audience-information-gap` now have companion Studio exercises in this candidate.

## Compare two whole Story Map Blocks (development preview)
When the writer asks whether one whole Block could move past an adjacent Block, use the exact saved source and two checkpoints, then `--compare-blocks FIRST SECOND` with the proposed alternate order. Inspect scene fragments at the cut and both outer joins, including portions of shared scenes in neighboring Blocks. Cite the known order dependencies and optional gain/loss hypotheses. Never sell an intact move when the map cuts across a scene. Do not run an edit or change the saved script, timeline, media, IDs or approvals.

## PlotPickle Score: structural report card (development preview)
Run only on explicit request for the selected saved story. Use the same exact saved source, before/after checkpoints, and `--evidence-dashboard`. Report creator-confirmed complete Blocks divided by 24, separately from mapped screenplay Blocks and Mini-Blocks. Ask the creator before labeling a Block complete; don't manufacture their confirmation. An unknown or unreviewed Block is not a failure, and a populated Block is not necessarily complete.

Show separate structural evidence checks for observed links, scene contributions, and reviewed information. Use direct passage references for each supported item and gap; show provisional versus creator-confirmed status, unknowns and the sample denominator. Omit a combined quality grade and don't score unknowns as failures. The writer can choose the lens, hide panels, or opt out. No writes or automatic approvals.

For the completion score, use the equal-weight average of **all 24 Blocks**. Each Block has four equally weighted Mini-Block reviews. A creator-confirmed finished Mini-Block contributes 25 percentage points to that Block; confirm it meets the writer's agreed draft-complete standard, not merely that a passage exists. An explicit confirmation of the entire Block can establish 100% directly. Display per-Block completion and the overall mean once all Blocks are assessed, or show the confirmed minimum and possible maximum while decisions are unknown. Use a **120-page planning target** unless the creator specifies another; the page equivalent is not a literal count of finished screenplay pages.

For an **Outline Sequence handoff**, use the [read-only #70 pilot](references/outline-sequence-handoff.md) rather than the one-Block timing audit. Follow one audience question across two consecutive saved Sequences and cite both sides. Flag a provisional map or a scene that straddles the boundary; never assume it marks a real cut.

For a **Storyboard audience review** in one saved Mini-Block, use the [read-only comparison](references/storyboard-audience-review.md). Inspect both exact registered stills and their saved passage links. Keep visible evidence separate from what a viewer might infer; never invent sound, motion, approval, or a save.

## PlotPickle Structural Score v1
Only when explicitly asked for the **Structural Score** of the selected saved Studio story, follow [Structural Score](references/studio-structural-score.md). It is the original five-factor score, not creator-confirmed Story Completion or the evidence dashboard. Read the stable saved revision with the same two-checkpoint trust gate, run the installed Node helper, and give only its computed numbers and evidence basis. If the source, runtime or score is unavailable, follow the NR or blocked result rather than estimating.

### Hold or Cut? (Visual Storytelling)

Open canonical visual-storytelling/hold-or-cut with studio_get_lesson or the bundled lesson. Offer [the original A/B player](https://plotpickle.com/learn/hold-or-cut/). Ask which version drew the viewer in and for one visible detail before revealing timings. Discuss the alternative without grading. No active story or editor access is required.

## Optional craft coaching: visual continuity and scoring literacy
For a learner asking how the character sheet relates to sequential images, use the [Sequence production board](../plotpickle-design/references/sequence-production-board.md) as an original exercise. For a learner asking how a screenplay grade is calculated or how benchmarks inform review, use [Understanding PlotPickle's screenplay score](../plotpickle-reports/references/scoring-understanding.md). These are supplementary practice references, not new published lesson entries, grading requests or changes to the rubric. Preserve Creator Control and ask one question at a time.

## Cinematic craft pass

For shot-purpose, staging or an audience-attention sequence review, use the [shared craft pass](references/cinematic-shot-and-sequence-review.md). Writing Craft Lab #105 and #109 contain optional linked exercises. Keep source integrity, creator control and the established scoring rubric unchanged.

## Screenplay craft calibration

For craft calibration and optional Writing Craft Lab extensions #103–107 and #109, use [Screenplay craft calibration](references/screenplay-craft-calibration.md). Choose the relevant lane rather than imposing every diagnostic on each story. Both overnight studies are available in Learn → Overnight screenplay benchmarks; their nine-lens guidance is also an optional starting point when Elara helps develop a new premise. Use original exercises and never treat a score as proof of skill lift.

## Long-form story integrity

For an explicit before/after Block or chapter integrity check, use [Long-form story integrity](references/long-form-story-integrity.md) and Learn #108. Track supported character state, dramatic change and open setups/payoffs across authorized scope only. Do not automatically read wider source, impose a formula, rewrite or save; preserve Creator Control.

## Production handoff and recovery

For explicit shot handoff, reference-role review, interrupted motion recovery or draft technical acceptance, use [source-linked production handoff](references/drama-production-handoff.md). Apply only the relevant lane; verified reference bytes, source pin, actual media, native Save/Lock and exact spend approval remain separate. No silent provider switch, retry, rewrite or native mutation.

For an explicit **First Ten Pages Check** use [the optional opening review](references/first-ten-pages.md) and Learn #104. It is not a full Cold Read or weighted assessment. Use exact authorized opening pages, not an inferred page map; do not rewrite, score or save.

## Pitch readiness and industry context
For explicit pitch-readiness or greenlight coaching, consult [From Screenplay to Greenlight](references/pitch-readiness-greenlight.md) and Learn #110. Distinguish creative quality, pitch readiness, feasibility and actual approval; keep the workflow read-only.

For optional ethical audience discovery or campaign feedback coaching, consult [Audience Discovery Lab](references/audience-discovery-lab.md) and Learn #110; preserve the existing Pitch Lab and use the existing read-only creator-controlled flow.

## Human-scale stakes

For an underdog, courage, emotional stakes, earned preparation or personal victory question, use [The Human Underdog](references/human-underdog.md) and Learn #104. Explore goal, deeper value, allies’ agency and observable choice; adapt principles to the original story without copying reference films. Read-only coaching, no automatic rewrite or save.

## Optional PicklePsyche personality and motivation

For personality diversity, goal versus deeper value, contrasting behavior, voice, performance or context-sensitive choices, use [Personality and Motivation](../plotpickle-character-psychology/references/personality-motivation.md) and Learn #57/#105. Choose relevant flexible lenses, distinguish evidence, interpretations and unknowns, and use one playable choice and its consequence. No rankings, assigned personality types, demographics-as-proof, diagnosis, automatic rewrite, generation or save.

## OpenAI-first sound readiness

Before narration, dialogue, Foley, ambience or original music, use [OpenAI-first Sound](references/openai-first-sound.md) and Learn #107. Check real native OpenAI tools first, not a plugin card or instructions. If unavailable, clearly report the limitation and keep cue planning read-only; no substituted provider or added cost. If available and authorized, audition independently verified bytes, preserve approved voices and media, and apply the existing exact-source Scene Pass/Editor safeguards.

## Optional production craft practice

For Motion, Sound or Editing teaching, consult [The Last Light production craft labs](references/production-craft-labs.md) and canonical Learn #95/#100, #107 and #97. Work from an authorized source or the original fictional case. Offer alternative staging, cue and cut plans with exact timing and a concrete audit; no automatic media production or saves.

## Optional PicklePalette cinematic look continuity

For a reusable cinematic look, use the [Cinematic Look Lab](references/cinematic-look-lab.md) and canonical recipe data. Reverify the exact saved Lookbook and current source pin before inheriting its authored palette, lighting and camera intentions; protected source and creator-approved reference/shot truth outrank recipe suggestions. Treat a per-shot framing, blocking, motion or sound/edit adaptation as a proposal; explicit scope-specific override does not silently change the shared Lookbook or approved media. No automatic generation, provider switch, Save/Lock or draft mutation. If the source is stale or unavailable, ask for the exact authorized context rather than guessing.

For optional #262 design-refinement coaching, read [plotpickle-creative design-refinement companion](references/design-refinement-labs.md). Select the relevant original exercise; keep creator control and approved source/visual identity. No automatic generation, saving, publishing, or protected interface changes.

For optional [evening benchmark creative practice](references/evening-benchmark-creative-practice.md), select one relevant source-aware lens: motive/need and choice, motivated hold/reveal, listener perspective/silence or evidence-aware associative editing. Coach only, preserve approved source and media, and never infer completed generation or source change.

## Optional short-form and industry practice

For explicit short-drama, serial-episode or motion-comic planning, use [Short-form story and motion-comic practice](references/short-form-story-practice.md). In existing Learn #105/#109, start from character choice and consequence, pin the source and current references, compare a timed brief and retain the original. Reverify model capability independently; no automatic generation, rewrite, Save, Lock or spend.

For explicit screenplay-to-film performance comparison or shooting-ratio/coverage planning, use [Film Performance Lab](references/film-performance-lab.md) and [Shooting Ratio and Coverage Lab](references/shooting-ratio-coverage-lab.md), Learn #13. Keep source-pinned craft scores independent, film reception and commercial evidence distinct, and plan from current verified placed moving frames and store/hash bytes (or explicitly fictional assumptions). No generation, scoring change, production write, transfer or deletion.

For original optional PickleCut visual decisions and PicklePalette illustration look families, consult [Editorial and illustration labs](references/editorial-illustration-labs.md) in existing Learn #97/#17. Use source-linked dramatic intention, continuity checks, a small reversible comparison and creator approval rather than applying effects or changing approved assets automatically. No provider switching, unsupported capability claims, generation, Save, Lock or spending without explicit authorization.

## Optional overnight story mechanisms

For the fourth overnight synthesis, use [seven reusable story mechanisms](references/overnight-benchmark-68-practice.md) and the existing Learn #58/#62/#74/#79/#83/#107/#110 optional exercises. Choose only one or two relevant mechanisms; preserve source truth, purposeful ambiguity, creator control and independent craft scoring.

## Optional PicklePsyche Character Dynamics

Use [Character Dynamics](../plotpickle-character-psychology/references/character-dynamics.md) as optional extension of Learn #106/#62 and the existing PicklePsyche 12 lenses. Select the relevant relational context, observable choice and effect; preserve independent goals, uncertainty, creator control and prior curriculum.

For optional PickleLens composition and perspective practice, use `references/composition-practice.md` and Learn #17 with #16/#95/#100/#97. Contrast centered and off-axis geometry according to story intention; use actual authorized image evidence for observations, otherwise identify proposals. Optional review overlays are preview-only, not image analysis, approval, regeneration or Save.

## Optional second-viewing practice (#286)

Use Learn #104 for optional first-pass and informed-reread practice: immediate scene purpose, earlier evidence, later source-backed reading, literal recurrence versus changed meaning, and a deliberately open question. No new lesson, rating or required form. See [The Art of the Second Viewing](references/second-viewing.md). Critique and coaching remain read-only: no automatic rewrite, Save, Lock, generation, timeline change or spend.

## Optional Long Monologue Lab (#287)

In Learn #69/#107 use the optional original Long Monologue Lab: five named films with link-first authorized access, scene and timing limitations, listener agency and independent craft hypotheses. Distinguish written evidence from viewed performance. No additional rubric or compulsory monologue format. See [Long Monologue Lab](references/long-monologue-lab.md). Critique and coaching remain read-only; no automatic rewrite, Save, Lock, media generation, project changes or spend.

### Dramatic inference and creative risk (optional)
For fair revelation, limited viewpoint, playable emotion, scene entry/exit, pattern breaks or originality review, use [Dramatic inference and originality](references/dramatic-inference.md) and existing Learn lessons 104, 105, 106 and 109. Follow Creator Control; no automatic rewrite, scoring, save or media generation.

## Optional optical and editorial decision practice (#308/#309)
When the creator asks for a camera, light, grade, performance or edit decision, use [Optical, performance and editorial craft](../plotpickle-creative/references/optical-editorial.md) and existing Learn #105/#107/#109. Pin exact source; distinguish observable evidence from motivation and proposed from measured settings or verified output. Compare one alternative, preserve continuity, unchanged assets and creator approval. Read-only coaching by default; no implicit editing, rendering, save or paid provider.

## Optional editorial attention and expressive cuts (#348)

For attention or pacing choices, use [Editorial attention and expressive cuts](references/editorial-attention-reference.md) with existing PickleCut and Learn #97/#107/#109. It is not a checklist or separate lesson: draw on the relevant context, compare a reversible alternative, protect dramatic pauses and film closure, and preserve exact source/asset approval truth. Do not imply new provider, rendering or caption capabilities from this reference.
