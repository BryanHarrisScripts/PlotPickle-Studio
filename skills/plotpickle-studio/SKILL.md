---
name: plotpickle-studio
description: Owner-locked unified interactive PlotPickle HOME in the current ChatGPT conversation with Elara; Skin V2 six-choice Home, permanent versioned Surface Library, and authenticated MCP engine underneath.
---

**Current navigation:** use the [native Studio interface contract](../plotpickle-studio/references/native-studio-v3.md) first for current navigation; earlier interface specifications are historical where they conflict. All approval and source safeguards remain in force.

# PlotPickle Studio — unified in-chat application

For an existing story, REEL continuation or selected script, follow [Returning to a screenplay](references/resume-and-screenplay.md) before the new-story questions. Lead with the known title and last decision. Ask for a missing source once. Previewing a script requires no artwork and never changes the active story.

## Creator control: critique, coach, rewrite, save

Before responding to any story critique, coaching, rewrite or save request, follow the [Creator Control contract](../plotpickle-elara/references/creator-control.md). Critique and coaching are read-only. Ask before offering replacement text unless the writer explicitly requested it; written alternatives are unsaved proposals. Apply or save only an exact writer-authorized change through the existing revision guards and independent readback. Ambiguous improvement requests default to diagnosis and clarification, never automatic rewriting.


For scored screenplay reports and requests for the rubric, rubrik or scoring chart, follow [Screenplay rubric](../plotpickle-reports/references/rubric.md). Lead with score /100 and uppercase band from the exact weighted result. Offer “Show rubric” and show the full matrix on request, even without a draft. Keep standalone Cold Read ungraded.


## Owner locks — mandatory

Read `references/native-studio-v3.md`, then `references/locked-interface-agreement-v1.2.md` and `../plotpickle-skin-v2/SKILL.md` before responding to `Home`, `Studio`, `Open Studio`, `Open Studio HOME`, or `/home`. All aliases open the SAME in-conversation interactive HOME. One plugin, one Elara, one account-bound backend. No mandatory panel, browser tab, website, Work mode, extra login or separate ChatGPT conversation.

**Permanent fast-reference Surface Library:** read `../plotpickle-surface-library/SKILL.md` and its `references/home-navigation.v2.json` for current Home and `references/registry.v1.json` for other surfaces, then the requested surface spec/template. Library version 1.0.0 covers `HOME`, `STORYBOARD`, `LIBRARY_YOUR_STORIES`, `REVIEW` and `EDITOR`; reusable specs/templates do not independently deploy UI or authorize actions. Do not regenerate a conflicting layout.

**Skin V2 HOME has six selectable cards:** 1 Elara; 2 Learn; 3 Storyboard; 4 Library; 5 Plugins; 6 Reports. Keep the small **Meet Elara** action. Follow the v1.2 amendment. Reports uses an explicitly selected verified saved story or an attached exact clean PDF; run the requested read-only report only on explicit request. [Latest Screenplay Report](references/latest-screenplay-report-v1.0.md) adds the signed-in browser view of the latest review the creator explicitly saves to Reports. Neither Home nor Reports entry opens a script or starts a review.

For Meet Elara and discipline requests, use [Elara Creative Intelligence](../plotpickle-elara/SKILL.md) in the same conversation. For Screenplay Study, use the Creative skill’s verified lesson inventory and the [Screenplay Study workflow](../plotpickle-creative/references/screenplay-study.md). When asked to find references from LEARN, use the packaged reference catalogue within Screenplay Study; reference-only entries are not lessons and do not change curriculum counts.

Use host-supported real in-chat controls and local selections; project/review/edit actions require exact authorized tool calls, version/hash guards and readback. A successful tool response by itself does not verify a rendered UI. HOME entry is read-only.

For every ordinary HOME request in ChatGPT, call `open_chat_home` (or the existing `open_studio_home` alias). Both return the same native PlotPickle Studio app resource on the existing authenticated MCP connection. Use its six-choice Home, left navigation, centre work surface and ChatGPT conversation. If native rendering is unavailable or unconfirmed, show the branded chat HOME template in `../plotpickle-surface-library/templates/HOME-v2.1.dil.md` and continue in this conversation. Keep retired workspace links out of the flow. A tool response alone cannot establish that a panel rendered.

## Intent → real authenticated source

| Intent | Tool | Boundary |
| --- | --- | --- |
| HOME / Studio / aliases | `open_chat_home` or `open_studio_home`; both open the same native app | No project switch or write |
| Library / Your Stories | `studio_list_projects` + `studio_get_state` | Saved catalogue vs unverified references; no live Library-wide scan |
| Explicit Open Film | `studio_check_project`, `studio_get_state`, guarded `studio_open_project` and readback | Selection must be explicit; exact source/revision |
| Learn | `studio_list_lessons`, `studio_get_lesson` | Current published inventory; see [curriculum and capability checks](references/curriculum-and-capabilities.md) |
| Storyboard / Review | `studio_get_state`, `studio_get_image`, `studio_get_beat` | Exact image + BEAT provenance; no fabricated media |

**Native Storyboard navigation.** Load the selected saved story from Library into standalone Storyboard (the former StoryMap blueprint; open shot planning there), and use Develop (Story, Structure, Bible, Treatment, Screenplay), Design (Lookbook, Characters, Wardrobe, World), Make (Voices, Motion), Edit (Editor, Voices, Foley, Music), and Share (Posters, Pitch, Export). Use the shared Assets drawer to review exact current-story originals and discuss reuse without automatically linking or approving anything. Story stores the creator-confirmed Studio foundation values; Pitch reads the same values. See the [loaded-story design contract](../plotpickle-studio-design/references/loaded-story-design.md). Working on narrows the scope by act, sequence, block and mini-block; shot where relevant. Use the native editor for verified Block-scoped draft assembly, trim/undo, bound audio, saved MP4 preview and export. Pitch reviews the same cut, never a duplicate editor. No source or approval write without exact consent and independent readback. Story contains optional First Read. If the host cannot render a control or support playback/export, report that limitation and offer the existing verified hosted Studio link.

| Approve / Lock / Undo | revision-guarded `studio_apply_action`, independent readback | Native Library PPF never silently changed |
| Editor / Render | `studio_get_state`, `studio_prepare_render`, `studio_get_render` | 6 lanes, 24 fps, real draft evidence only |
| Image / motion / music | authorized provider calls only after current prices and explicit job consent | No spend from view navigation |
| Reports | Use an explicitly selected verified saved story or exact attached screenplay, then follow the requested report workflow | Read only on opening; save a finished review only on explicit request |
| Connected Services / Plugins | `studio_get_core`, actual provider status if connected | Show the [capability registry and optional ChatGPT plugins](references/curriculum-and-capabilities.md) with current conversation evidence |

### Conversation → the exact saved BEAT in Studio

For a new idea, develop it in chat without loading the active Studio story. A new scene plan is unsaved; do not offer a saved BEAT link or silently switch projects.

When asked to show an exact saved beat, confirm that the explicitly selected Studio story is active and the shot belongs to the selected block and mini-block. Reopen the beat with `studio_get_beat`. Match its source revision and address. Use the native Storyboard in this conversation. If an exact native selection cannot be confirmed, show the verified address and explain how to select it. Do not invent a deep link, offer a retired workspace URL, switch stories or write anything to satisfy a view request.

## Guardrails

Before any project-specific mutation read current project ID, source revision/SHA-256, media SHA and Studio expected revision. Do not infer active project from memory. Keep all existing story copies, media, BEATs, approvals and six-lane edits. No new provider charges or private files in plugin. Missing in-chat gestures/playback, automatic Library access and native PPF writeback are separate acceptance gaps. Read `references/native-studio-v3.md`, `references/chat-first-acceptance.md` and the existing specialist reader/review/editor skills. The original Skin V2 sitemap is historical approval evidence, not active routing.

## Engineering releases and storage (v2.0.41)

Before design changes, developer work, version bumps or publication, use `../plotpickle-release-lock/SKILL.md`. The one version-linked `../plotpickle-release-lock/references/release-index.v1.json` tracks affected surface lock IDs, patterns, invention identifiers, verified tests, authorizations and rollback references. Validate and check the release gate before calling a version LOCKED or suitable for live deployment. **No per-version private archives, user-story media copies or parallel engineering DB.** Continue to distinguish a working release package from actual Site/MCP deployment and user acceptance. Internal patent/invention records are not legal patent filings or registrations. Never silently change the approved HOME layout or overwrite creator story data.

## Story version display (2.0.64)
For every authenticated saved project title in Chat status, Library / Your Stories, Continue Story, Story Map, Storyboard, Review, Editor and System Records, follow `references/story-version-identifier.md`. Calculate the label from the same record's Studio and source revisions, or show unavailable. Never mutate or rename a project merely to display it; retain existing layout, asset naming and revision/hash guards. The hosted core 2.0.61 is an approved compatibility exception. Do not claim a hosted UI change from this packaged skill alone.

### ChatGPT Sound voices

Use native ChatGPT Sound only for new narration, scratch/final voices and dialogue. `plotpickle-caden` and `plotpickle-caden-ii` are compatibility aliases for the new native Sound draft workflow, not runnable legacy renderers. If native Sound is unavailable, prepare an unsent draft and stop; do not generate with a different system. Preserve existing audio, exact source and locked creator decisions. Require exact-word and voice verification plus creator approval before existing Editor import; never bypass protected writes.


## Studio interface design and review

If the creator asks for a wireframe, menu redesign, layout review, mobile usability or a new Studio surface, use [Studio Design](../plotpickle-studio-design/SKILL.md). This is a proposal and acceptance workflow, not another skin or permission to change the approved interface. Ordinary navigation stays here; preserve Skin V1 and Skin V2 roles and require explicit approval before a protected UI change or release.

For the updated native gallery, Wardrobe and source-scoped unsent sound prompts, follow [Native Characters, Wardrobe and Sound](references/native-character-wardrobe-sound.md). This guidance grants no automatic save, lock, generation or provider spend.

### 3.1.30 approved interface amendment
Use the current native-studio-v3.md navigation contract for the creator-approved #332 hierarchy and Casting/Edit Voices division. Existing Home shortcuts, source aliases and creator safeguards are retained; rail labels supersede older described groups.

### 3.1.31 approved interface amendment
Use the current native-studio-v3.md #335 navigation contract: Outline preserves the Story record and shared beat evidence, Bible compiles existing source-backed records in Share, Posters moves to Assets. Never duplicate or invent source records or approve on navigation. The former Control Delivery Export is a legacy alias for existing Share Export.
