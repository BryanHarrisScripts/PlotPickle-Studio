# PlotPickle Studio 3.1.56 · Personal cloud setup

**Developer preview.** This kit contains source files for a new private Studio. It requires ChatGPT Sites and Plugin Creator access. A fresh independent account installation and cross-account isolation still need verification. Keep real stories out of the workspace until those checks pass.

## Before you begin

- Verify the downloaded ZIP against SHA256SUMS-cloud-install-kit-preview.txt from the same v3.1.56-preview.1 release. Extract it into an empty folder. Use Node.js 24 and FFmpeg on PATH for the local checks (FFmpeg decodes the synthetic PCM fixture).
- Do not upload this ZIP as a plugin. For an existing compatible OAuth installation, follow the separate portable instructions in the GitHub README.
- Run `node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs source-only-candidate.test.mjs test_studio_still_render_candidate.mjs test_scene_pass_candidate.mjs story-design.test.mjs private-export-host.test.mjs continue-film.test.mjs history-checkpoint.test.mjs` from this folder. FFmpeg must be installed for the synthetic full-media decode tests. The tests use synthetic identities. They do not register a Site or contact a provider.

## Set up a separate private installation

1. In ChatGPT Work or Codex, ask Sites to create a new owner-private Site with empty storage, R2 binding `BUCKET` and MCP capability. Keep the generated project ID in `.openai/hosting.json`. Use hosting.example.json only as a configuration guide. Never copy another person's project, account ID, storage or credentials.
2. Copy site-config.example.json to site-config.json. Set siteOrigin to the new Site's assigned HTTPS origin, without a trailing slash. Leave appId out for the first build.
3. Run `node build.mjs`. Publish the build privately using the Sites workflow. Verify the generated app belongs to this Site. Install or connect that app in your own account.
4. Enter the newly generated App ID in the appId field of site-config.json. Rebuild and publish privately again. The launcher must open the same new app.
5. Ask Plugin Creator to add the 51 skills from skills-overlay/skills to that Site's existing plugin. Keep the generated app binding, metadata and private audience. Do not replace its manifests with those from the portable ZIP.
6. Start a new ChatGPT conversation. Open the native Studio Home. Check all six cards and confirm Library is empty. Learn should show 116 lessons in 17 topics. Open lessons 103, 105, 109 and 116. Open Learn #97 and inspect the optional editorial attention guidance. A separate approved fictional story can review intentionally selected matching PPF/FDX files from Editor, explicitly accept source-only readiness and independently reopen the exact revision. No shots or timeline placements are implied until you explicitly import, review, lock and place the first PNG in Opening Still. For this opening proof, only B01/MB01/S01–S06, explicit supported frame lengths at 24 fps and unchanged original source are supported; no render. A wrong unlocked, unplaced original can be corrected only with the exact prior slot receipt and independently verified approved replacement SHA and bytes; old original and supersession audit are retained. Locked or placed originals may not be replaced. the original intake and legacy story must stay unchanged. Open Outline, Structure, Treatment, Screenplay and Reports with the fictional accepted source. Confirm exact scene links, 24 blocks and 12 source sequences, truthful unmapped notes, before/after local proposal only and unknown measured duration. Search the graph for eye trace or accessible film captions; the optional source should appear without applying edits. Open Overnight screenplay benchmarks and expand all seven dated reports; confirm 100 scored drafts and sixteen individual studies in the seventh batch. Check the new REEL and ONCE prompt previews mention relevant benchmark lenses. In a fictional Motion selection, confirm Revise clip (prompt only) opens lesson 105 and stages an unsent request, without calling a provider. Check that coaching drafts stay unsent until you choose to send them.

7. With fictional material, open Elara and choose Continue this conversation. Inspect and cancel the unsent prompt. Then open an existing screenplay with no pictures. Check one scene across planning slots. Preview a PNG named `B01-MB01-S01.png` on an action in B01 MB02. Confirm the image is visible, the conflict is explained and the destination stays blank. Enter the filename’s coordinates as a proposed shot and check that the picture remains unassigned. Remove the picture and check the proposal clears. Select Start a new REEL story separately and cancel. The active project and approvals must stay intact.

8. Using only fictional PPFs, register exact matching copies in both PlotPickle Space and My ChatGPT Space; confirm one card shows both locations, the same revision, and needs-import until separately approved. Verify rev000 remains zero, a different revision remains separate, and choosing a mismatched PPF is rejected. The exact PPF can be reviewed without changing the active saved project.

9. Explicitly save one original fictional source-only PPF. Confirm the previous story remains resumable. Register four original stills with exact creator-confirmed addresses and passages; approve/lock each separately as a Studio working copy, not a native PPF lock. Assemble the first two locked stills into a Block picture draft. Import exact globally numbered audio from a later Mini-Block, verify and lock it, attach it, then append two later independently locked stills. Confirm the original frames and audio placement are preserved and the previous render is stale. Confirm the original PPF source revision and SHA remain unchanged after switching away and resuming.

10. In the fictional saved Block, use the installed Editor Scene Pass guidance for an unsaved sound audition and one explicit creator decision covering exact additional Foley, Ambience or Music. Import, lock and attach only those reviewed candidates; verify the unchanged picture/voice, exact current render and safe resume without duplicate writes. The test audio is only a technical PCM signal.

11. In a fictional active story, navigate all visible loaded-story routes and confirm the active title/revisions persist. Save only explicitly approved Story/Lookbook fields and reopen; Pitch must reflect the same saved values. Verify matching shared asset bytes and keyboard Escape. Prepare and download the private package, checking CRC, source pin and member digests; reject stale source. List absent originals as missing. No public links or real project data.

12. In fictional Editor, confirm only an exact later image hash and duration; verify existing picture/audio, PPF, approvals and stale prior render. Preview and explicitly confirm an immutable private history checkpoint. Reopen exact archived entries and source revision; reject changed scope and unrelated picture undo. Plan short segments and verify frame boundaries; do not claim a native attachment or rendered result.

## Graph and navigation

Open Oversight > Graph. Confirm 1,506 shared nodes and 3,144 relationships; select a craft concept, inspect its linked sources and retrieve relevant evidence. Confirm there is no automatic write or send. Check compact one-line navigation and touch targets on desktop and mobile. Other Control destinations remain informational.

## Scoreboard and Control icon acceptance

Open Learn > Overnight screenplay benchmarks > Expanded screenplay scoreboard. Confirm 68 original PlotPickle craft scores, tie-aware ranks, filters, own-score chart and outbound evidence links. No third-party numeric dataset is bundled in this new surface. Open all four Control groups and confirm exactly one decorative icon on each of 17 destinations, preserving mobile tap targets.

## Record acceptance

Use only an original fictional test project. Check all 16 story views, account separation, deliberate Save, independent reopen, Lock and readback. Test an editor preview with authorized sample media. Report the versions, counts and pass/fail results without sharing credentials or story data. Stop if an account sees another person's material.

## Source and attribution

This preview uses the digest-pinned 3.0.14 clean-start runtime. It retains the dated screenplay benchmark archive and adds exact source-only PPF save/resume, source-linked working-copy stills, including continued registration and bounded append, separate creator lock, and bounded Block editing. Code is under AGPLv3-or-later. Educational materials are licensed CC BY-SA 4.0 unless otherwise noted. See LICENSE, LICENSES.md, NOTICE.md, the voice runtime and third-party notices. The original author’s private installer and current Site deployment are not present. Original public plugin source: https://github.com/BryanHarrisScripts/PlotPickle-Studio/tree/ff662dfcfa1e626ae8b4aa86013d3b6c13f409e3 . The changes in this preview comprise a clean-start wrapper, per-Site origin/launcher binding, removal of account migration and original app identity, and a minimal root landing page.

OpenAI hosting docs: https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites


## Film continuation and cloud export
Use source-linked batch manifests, separate creator decisions and verified segment readback. If native file selection or download is blocked by the host, use the existing ChatGPT conversation and authorized Space originals. Run `python3 test_join_film_segments.py` for the synthetic joined export regression.

## Storage and media lifecycle

Storage and media lifecycle: source-pinned read-only inventory, explicit immutable metadata checkpoint with exact PPF and selected registered picture/audio ranges, verified private Space relay, optional resumable desktop archive and restore preview. Native 10-minute cap is unchanged; isolated synthetic 30-minute 1080p segment export passed independent frame-order verification, not yet the signed-in 30-minute UI. No automatic move, deletion, new provider, or source/approval/timeline mutation. 51 skills, 116 lessons, 17 topics retained. Stable public remains 3.0.0; independent-account install is unverified.

In a fictional story, review Assets storage summary and a checkpoint. Select the exact originals and destination, then explicitly confirm the metadata receipt. Reopen it independently and verify exact ranges; a destination intent is not a completed archive. Use the installed storage-checkpoint guide for the existing authorized Space relay or optional local archive helper. Never overwrite, delete, relocate or expose originals automatically.


Resumable scene saves: verify exact originals in bounded steps, reopen the pending approval, resume and check exact readback without duplicate timeline clips. A stale write fence requires a separately reviewed exact recovery. Use synthetic fixture only for installation checks. Private signed-in 8:45 and 30-minute QA tests passed; direct desktop picker unverified, actual production cap remains 10 minutes. The 318-record GitHub inventory lists source metadata only and bundles no third-party screenplay PDFs.

## PicklePalette cinematic look practice

Open Learn #17 and review the thirteen original look recipes. Select a fictional saved source in Design > Style, choose one recipe, preview it, then use as editable draft; confirm no automatic save. Existing palette, lighting, camera notes and verified references remain intact when nonempty. Review and explicitly save the Lookbook, re-open the exact source and verify the recipe note, no screenplay/PPF/timeline/approval changes. Try a different recipe after reviewing the old note; never silently overwrite. Ask Elara for a source-linked alternative shot framing using the saved look. No generated images or private sources are included; acknowledge general creative inspiration to @anjmaxx.

## Library display and Workspace order
In the private fictional test, open Library and check the default PlotPickle Space filter immediately below Refresh stories, then All and My ChatGPT Stories. Manage display may store an alias, display group and hidden/archived status for the exact selected entry. Restore defaults reverses the metadata only. Confirm source-only readiness, original story, media and storage location do not change. Workspace order is standalone Storyboard, Create (Outline, Structure, Treatment, Screenplay), Design, Assets (Casting, Motion, Foley, Music, Posters), Edit, Control and Share (Bible, Pitch, Export). Studio does not duplicate the Storyboard rail entry. Library includes verified current Versions evidence; full rollback management is not available.

## Separate-story Workspace improvements

With fictional saved characters, open Characters, Wardrobe, Lookbook and World galleries; verify stable identities, source-linked placeholders and keyboard/back navigation. No actual cast portraits or wardrobe/world media are bundled. Assets > Casting uses an unsent, source-pinned role-specific handoff; Edit > Voices plays only approved saved auditions. Native stock catalogue search, official stock preview and direct provider invocation remain unavailable. Verify status dots and explicit reasons in Develop, and use Ask Elara to prepare an unsent proposal. No direct response-to-field insertion, automatic save or generation. The presentation portrait is the approved synthetic Elara brand asset, not a story cast asset.

## Character casting and Storyboard
Resume a saved fictional story and confirm Workspace Storyboard is the existing map, with shot planning available from that view and no duplicate Design navigation. Open Assets > Casting, select a saved role, review the editable brief and audition line, prepare an unsent native Sound request, and attach actual WAV plus compatible receipt. Explicitly approve after listening; a replacement retains the previous approved take until approval. Edit > Voices is approved-only playback from the same private record. Review actual audio in ChatGPT Sound when direct provider invocation is unavailable. No legacy TTS, silent recasting or automatic provider invocation.

## 3.1.56 navigation and casting verification
Use the owner-approved navigation in a fictional workspace. The Studio rail contains Home, Elara, Learn, Library, Plugins, Reports. Workspace contains Storyboard and Create, Design, Assets, Edit, Control, Share. Oversight contains Audit, Live Read, Graph, Production, Continuity, Delivery. Verify Library > Versions reads exact revision evidence; Live Read retains all sixteen simulated lenses, and Graph stays read-only. Quality Control surfaces retain their existing planned status; no mastering or readiness is invented. Use Casting to prepare, audition and explicitly approve private original WAV/receipt; valid single-source object or array receipt shapes retain original raw receipt and hash. Reopen Edit > Voices and confirm only approved sample playback, prior take preserved until explicit approval. Do not confuse creator receipt with provider identity authentication or fidelity/export certification. Do not use a real story for setup.

## 3.1.56 Outline and compiled production Bible
Create > Outline retains the saved Story record, source evidence and approvals. Its shared beat view reads existing Structure and Treatment records without inventing, duplicating or saving beats. Structure and Treatment remain their existing authoring surfaces. Share > Bible compiles the saved outline, actual structure/treatment, screenplay evidence, characters, wardrobe, world, style and historic authored Bible notes. Review missing/unapproved material explicitly; navigation and compilation do not write, regenerate, approve or change the original PPF. Historical Bible notes retain their guarded existing editing/approval workflow. Posters is now Assets; actual Export remains only under Share. Oversight Delivery shows Rights, Provenance, Captions, Credits; former control Export aliases resolve to Share Export. Verify these routes with fictional material only.

## 3.1.56 naming-only amendment (#337)
Top-level Oversight (previously Control) and Workspace Control (previously Quality Control) are display labels only. Existing routes, stable group identifiers, source, approvals, creative records, shared graph, voice assignments, planned capability boundaries and six Home cards remain unchanged. Verify both headings and their accessible breadcrumbs in a fictional browser view; no writes on navigation.

Optional reference: in Learn, use Learn in Action for behavioral design, dramatic choice or learning questions; use relevant graph evidence without treating the reference as a lesson or a mandatory checklist. Workspace Edit has Editor, Voices and Grade; Control has Shots and Camera. AudioMix is not a standalone menu.

For the separate source sound gate, in the selected picture Editor open Source sound. Use a fictional PCM WAV and matching actual FFmpeg decode receipt, no real story, then verify separate Save/reopen, explicit Lock, exact frame/source-in/gain placement in Ambience, Foley or Music, actual original-only playback and no mixed/render claim.

The 3.1.56 startup-only build preassembles the existing exact native panel at build time. The generated module is checked byte-for-byte against the ordinary source projection; the same original engine, source sound, Graph, authentication, routing, aliases and media protections remain. No new creative or rendering capability. The 3.1.52 preview passed private hosted native sound QA but failed production startup twice; 3.1.51 remains the last known live service until independent deployment.

For the selected verified picture, inspect the exact read-only Script excerpt, change selection, and use Open Script to enter the existing authoring route. Verify the original picture and sound/timeline revisions are unchanged. The selected motion timecode follows playback, not word-level alignment. No new writing surface or edit is created.
