---
name: plotpickle-assets
description: "Use for PlotPickle Assets: character, world, collectible, poster, Foley, narration and music libraries; asset inventory, media verification, creative requests, provenance and portable exports."
---

# PlotPickle — Assets (v0.8.21)

Use [current native Studio](../plotpickle-studio/references/native-studio-v3.md): Make → Characters, World, Storyboard, Motion and Posters; Edit → Voices, Foley and Music. The historical Assets catalogue (including Collectibles and Sounds) remains an internal reference and can be queried on request; it is not a standalone native menu or a competing registry. Expose associated storyboard frames and motion clips in their proper existing project-linked surfaces. Posters route to `../plotpickle-posters/SKILL.md`; Character/World creation and Layout Sheets route to `../plotpickle-design/SKILL.md`; soundtrack briefs route to `../plotpickle-creative/SKILL.md` and current authorized music provider when requested.

## Asset identity and media boundaries

Use `../read-plotpickle-project/SKILL.md` and existing `assetRegistry`, `build.foundations.visualArtifacts`, and saved workflow image mappings. The PPF is the project record, not a proof that external media bytes exist. Keep stable asset and variation IDs, approved/accepted evidence, project revision and source passages. Avoid a second asset database, never infer approval from matching a title or working filename. For asset files supplied alongside the PPF, independently check path containment, presence, bytes, and SHA-256 before saying **verified bytes**. If the user only provides references, show **metadata only / media unavailable**. An `acceptedVisualArtifactIds` record is distinct from `locked` and `savedMarkerPresent`; report all separately. Do not infer a story shot ID from numeric filenames.

Character and location catalogues may be derived from actual screenplay cues/headings as *names only*. A generated visual design is a proposal until the user reviews it, the bytes are verified, and any native Save/Lock operation succeeds in a new separately saved PPF. Collectibles and Sounds retain their destination names even if empty. Posters remain marketing assets and do not become storyboards automatically. For Foley, Narration and Music, do not claim a playable file, license, speaker identity, audio measurement or provider credit balance without actual media and authorization.

## User actions

Show **Browse Assets**, **Build Character**, **Build World**, **Create Poster**, **Create Collectible**, **Prepare Foley**, **Prepare Narration**, **Prepare Music**, **Audit Missing Media**, **Export Asset Inventory**. Each action produces real source-linked proposals or artifacts in ChatGPT, not a fake desktop navigation route. Generate images using the image tool when explicitly requested; preserve approved reference continuity and show drafts for review. Use available audio provider only when actually connected and user authorizes any spend. A change to asset records requires the guarded native project mutation workflow and a durable new version; browsing is read-only.

Portable command: `python3 scripts/assets.py --project story.ppf.json [--assets-root path] --format json --out inventory.json`. It inventories recorded assets and verifies matching local media where supplied. A report of `missing` or `not-supplied` is not a deletion instruction. It does not upload, move, link, approve, generate or save media.

## Validation

Run `python3 scripts/test-assets.py` and inspect a source-backed sample. Asset presentation can be provided as clickable in-chat cards, but these are transient UI, not a permanent host-installed library. Do not imply synchronization with the original Windows desktop application.


## Asset synchronization and handoff

For where files are stored, missing transfers, provider-versus-Library reconciliation, source-image discrepancies and editor readiness, read `references/asset-handoff.md` and run `scripts/asset-handoff.py` against real current evidence. Keep the existing registry as canon. Show exact query scope and snapshot time, stable provider IDs, Library destinations, verified originals versus derivatives, unassigned assets, and actionable blockers. BUZZ and Modem are on hold for this milestone. This is on-demand reconciliation, not an installed background synchronization service.


## v2.0.18 audio integration

For movie dialogue, Foley, ambience and music, use `../plotpickle-editor/references/audio-workflow.md`. Original MP3/PCM WAV candidates can be imported with exact-byte/full-decode evidence, independently reopened, creator-locked (lock includes approval), attached to the four sound tracks and included in a verified 48-kHz mix using the ChatGPT media runtime. Read the actual current Studio state; do not infer candidate approval, Library ingestion or complete film loading from this release. Action remains a marker lane. Native PPF writeback remains separate.

For the updated native gallery, Wardrobe and source-scoped unsent sound prompts, follow [Native Characters, Wardrobe and Sound](../plotpickle-studio/references/native-character-wardrobe-sound.md). This guidance grants no automatic save, lock, generation or provider spend.

## Production handoff and recovery

For explicit shot handoff, reference-role review, interrupted motion recovery or draft technical acceptance, use [source-linked production handoff](../plotpickle-creative/references/drama-production-handoff.md). Apply only the relevant lane; verified reference bytes, source pin, actual media, native Save/Lock and exact spend approval remain separate. No silent provider switch, retry, rewrite or native mutation.

## Scene Pass: one scoped production decision

For [Scene Pass](../plotpickle-editor/references/scene-pass.md), reopen existing originals, independently verify exact hashes and full decode and distinguish proposed candidates from registered and creator-locked assets. Reuse an exact imported candidate on retry; never regenerate or duplicate a placement.

## Private storage checkpoint and archive relay (3.0.17)

Use [Storage checkpoint and private archive relay](references/storage-checkpoint.md) only when the installed Studio exposes the exact checkpoint tools. Review the selected source and timeline, obtain explicit confirmation to create the immutable metadata checkpoint, then use the authorized account-scoped original ranges. A checkpoint is not an archive or a native restore. Desktop remains optional; do not silently route a Space destination to the desktop.

## OpenAI-first sound readiness

Before narration, dialogue, Foley, ambience or original music, use [OpenAI-first Sound](../plotpickle-creative/references/openai-first-sound.md) and Learn #107. Check real native OpenAI tools first, not a plugin card or instructions. If unavailable, clearly report the limitation and keep cue planning read-only; no substituted provider or added cost. If available and authorized, audition independently verified bytes, preserve approved voices and media, and apply the existing exact-source Scene Pass/Editor safeguards.

## Optional production craft practice

For source-linked sound planning, use [Sound Lab](../plotpickle-creative/references/production-craft-labs.md) and Learn #107: specify cue, perspective, priority and evidence; OpenAI-first actual capability check, safe original or authorized audio only, no silent provider switch or generation.

For optional [evening benchmark creative practice](../plotpickle-creative/references/evening-benchmark-creative-practice.md), select one relevant source-aware lens: motive/need and choice, motivated hold/reveal, listener perspective/silence or evidence-aware associative editing. Coach only, preserve approved source and media, and never infer completed generation or source change.
