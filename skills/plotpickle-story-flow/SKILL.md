---
name: plotpickle-story-flow
description: "Continue PlotPickle Script → Storyboard → Visuals → Produce on demand with source-verifiable readiness, not an autonomous factory."
---

# PlotPickle — Story Flow / Continue Film (v0.8.25)

PlotPickle is an on-demand creative production system. Preserve the [six-choice native Home](../plotpickle-studio/references/native-studio-v3.md), with Library for explicit story selection and Storyboard for resuming the selected story. Script → Storyboard → Visuals → Produce are logical stages, not automatic sequential charging or a requirement to work through 2400 reserved positions. The creator can review, revise and jump to Character/World design, Reports, Assets, Posters and Pitch Deck at any time.

1. Identify the current actual PPF/screenplay or verified ChatGPT Project. Read `../plotpickle-story-workspace/SKILL.md` and `../read-plotpickle-project/SKILL.md`. Chat memory alone cannot certify latest source state. If no file is present, help creatively as **idea-only** instead of inventing persisted state.
2. Read the exact scoped Act/Sequence/Block/Mini-Block and real source passage IDs. If an accessible `.ppf.json` exists, `scripts/story-flow.py` can generate a **read-only** evidence packet; it never writes source. Summarize where the story is, what is verified, one sensible next action, and what remains for review.
3. With no script, help write it. With no shot mapping, plan a small source-linked batch. With missing images, create candidates only at the user's instruction. With real image bytes, follow guarded native Save → Lock and separate acceptance evidence. With production-ready stills, propose a still-image animatic via `../plotpickle-animatic/SKILL.md`. For requested motion, prepare a source-verified, no-spend fal brief via `../plotpickle-fal-production/SKILL.md`. Never silently invoke fal.
4. Use specialized skills: navigator, design, assets, animatic, fal-production, reports and pitch-deck. The source screenplay and independently verified media outrank any illustrative plan.
5. After an action return actual source revision/artifact, plus Continue / Review / Revise options. Any script or image change triggers only affected downstream validation, never an automatic overwrite or paid re-generation.

## Four gates

**Script → Storyboard:** real screenplay passages and stable source identity when present; proposal must be labelled as such.
**Storyboard → Visuals:** scoped 25-position shot map with valid passages and camera/continuity instructions; missing positions are unplanned.
**Visuals → Produce:** actual image bytes and hashes; native saved, locked and accepted status remain distinct and must be read from source.
**Produce → Review:** actual verified MP4/animatic, duration, frame rate, sound provenance and hash; report draft vs accepted master accurately. A Motion Span represents 1–5 consecutive editorial 3-second positions, or 72–360 frames at 24 fps; fal's native duration may differ.

Run `python3 scripts/test-story-flow.py` for the bounded readiness helper. `scripts/story-flow.py --project story.ppf.json --block 1 --mini 1 --format markdown` reads metadata only; provide `--assets-root` to hash-check actual portable image bytes. Do not promise a completed provider integration, saved PPF, paid clip or approved master from a successful offline test.


## Reconcile each handoff

At generation completion, after transfer or approved image changes, and before Produce, use `../plotpickle-assets/references/asset-handoff.md`. Reconcile provider listing coverage, original Library bytes, exact source image and approval/project state; return a scoped handoff report with actionable gaps. Run this during the current authorized turn; no recurring automation is installed. Keep existing paid-generation approval rules.

## Mandatory image truth gate (v2.0.43)

The Storyboard → Visuals step MUST read `../plotpickle-image-production/SKILL.md` and `../plotpickle-truth-gate/SKILL.md` before continuing a shot or five-shot batch. First reopen actual screenplay/PPF, approved reference image bytes and preceding shot; run source/shot preflight. Never combine five requested shots into one generated storyboard image. Inspect each returned original for identity, action, vehicle, location, single-frame composition and source alignment before listing it as usable. A drifted attempt never advances the continuation pointer; a Library filename is never a native PPF Lock receipt. This is production logic only; it changes no approved HOME or Surface Library layout.

## Long-form story integrity

For an explicit before/after Block or chapter integrity check, use [Long-form story integrity](../plotpickle-creative/references/long-form-story-integrity.md) and Learn #108. Track supported character state, dramatic change and open setups/payoffs across authorized scope only. Do not automatically read wider source, impose a formula, rewrite or save; preserve Creator Control. Use source-pinned focused resume notes from the existing PPF projectModel only when explicitly selected; stale source notes require re-review. Do not treat portable checkpoint persistence as a native Studio save.

## Production handoff and recovery

For explicit shot handoff, reference-role review, interrupted motion recovery or draft technical acceptance, use [source-linked production handoff](../plotpickle-creative/references/drama-production-handoff.md). Apply only the relevant lane; verified reference bytes, source pin, actual media, native Save/Lock and exact spend approval remain separate. No silent provider switch, retry, rewrite or native mutation.

## Scene Pass: one scoped production decision

When the creator wants to shape a selected scene or Block into a playable picture-and-sound draft, use the [Scene Pass](../plotpickle-editor/references/scene-pass.md) to continue conversation-first. Lead with the dramatic intention, audition exact proposed sound against already verified picture/voice, then request one explicit scoped decision covering only the reviewed candidates and their guarded technical steps. Preserve the story, existing picture/voice and separate final approval.

## Optional short-film / episode / motion-comic practice (#274)
When asked to develop, review or plan a short drama, episode or motion comic, use [Short-form story and motion-comic practice](../plotpickle-creative/references/short-form-story-practice.md). Start with character choice and changed audience understanding; carry the same authorized source through StoryMap, verified continuity, one timed shot brief, and the existing Edit workflow. Check actual provider capability separately from the editorial frame interval; no provider default, automatic generation, silent repair, extra project type, Save, Lock or spend. Preserve original and approved versions; check/recover the exact failed result before proposing an authorized revision.

## Optional overnight story mechanisms

Use [overnight story mechanisms](../plotpickle-creative/references/overnight-benchmark-68-practice.md) as optional source-aware creative coaching, from goal/choice to shot/sound/edit and truthful pitch. Use existing StoryMap/Books and only the relevant mechanism, no new automatic stage, production gate or state mutation.
