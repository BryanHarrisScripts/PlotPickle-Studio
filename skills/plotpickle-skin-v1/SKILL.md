---
name: plotpickle-skin-v1
description: Preserve the original approved Skin V1 child-layout and transaction safeguards for Story Map, Mini-Block/25-shot grid, Image Review, mobile review and Save/Lock. Use the current native Studio contract and Skin V2 for Home/navigation; historical V1 Home is not current.
---

# PlotPickle Studio Skin V1 — published v0.8.38

**Current precedence:** read [native Studio 3.0.5](../plotpickle-studio/references/native-studio-v3.md) first and [Skin V2](../plotpickle-skin-v2/SKILL.md) for Home and Library. `references/skin-v1.json` is an immutable approval-era reference. Use its nonconflicting approved child layouts, visual tokens, 4-Act rail, 5×5 shot grid and evidence safeguards. Its HOME, older shell/navigation and old REEL entry describe historical designs, not the current native app. Read `references/save-lock-transaction.v1.json` for transaction *design*, not proof that writes work.

## Approved v0.8.38 child layouts

**REEL_WORKSPACE_ENTRY (historical approved child):** The earlier four-action REEL entry remains an approval reference, not current navigation. In native Studio, use Elara to start REEL or ONCE and Library to select an actual saved story, then Storyboard to resume. A named story in a previously observed Library is not proof that the latest one has been opened; recheck on use. No import/create from viewing a screen.

**MOBILE_STORYBOARD_REVIEW:** Use the owner-approved legacy mobile review as a *child-layout reference*. The current authenticated native app has its own supported three-column shell and collapsible Menu. On phone, stack header/breadcrumb, source-verified project summary, four Mini selectors, 5×5 touch-friendly shot grid, selected-shot image/evidence inspector, independently labelled statuses, and reserved action placements. No giant horizontal desktop sidebar, clipped cards or fabricated counts. On wide screens columns may be used. Local selection changes the view only; Approve/Regenerate/Lock/Unlock require an actual verified operation or remain disabled. See the fixed layout under `fixedSurfaceLayouts.MOBILE_STORYBOARD_REVIEW`. This is a child design of the previously approved grid and Image Review.

**Five-page graphic-novel reader:** Each Mini-Block retains 25 shot *positions*, mapped to **5 pages × 5 illustrated panels** in order (01–05, 06–10, 11–15, 16–20, 21–25), or 480 potential pages across the 96 Mini-Blocks. Distinguish planned positions, existing visual candidates, and finished pages. Show existing real approved/verified pages from the creator's private Library when available; generate or assemble new pages only on an explicit request and record output honestly. Graphic-novel sidecars must not rewrite PPF, claim Save/Lock, or imply the full film exists. Read `../plotpickle-graphic-novel/SKILL.md`. The Third Bell's five opening pages remain in the user's Library and are never shipped inside this plugin.

## Non-negotiable Skin V1 rules

1. Retain the nonconflicting branding, matte black/off-white/restrained-purple design, natural wrapping, compact spacing, source context and Back behavior. The current native shell and labels take precedence over historical shell placements.
2. HOME belongs to Skin V2 and the current native contract: **Elara, Learn, Storyboard, Library, Plugins, Reports**; Library fourth. Never render the historical V1 Home as current or turn REEL/ONCE into extra Home cards.
3. STORYBOARD resumes the explicitly selected saved story through the native Develop / Make / Edit / Share surfaces. Earlier REEL/ONCE cards and labels are historical navigation; both story types still use one shared PPF engine. Never invent a story list or falsely identify a Library folder as a ChatGPT Project.
4. STORY MAP always uses **I II III IV** selector in one line, three Sequence groups for selected Act, two Block cards per group (global Blocks 01–24), plus selected Block summary with four Mini entries. Use titles and statuses from exact current authorized PPF, never hard-coded The Third Bell examples. Underlying structural numbers are a scaffold, not proof of 2,400 generated shots.
5. MINI-BLOCK always uses four Mini selectors, compact evidence summary, a **5×5** grid of exactly 25 shot positions, legend, and selected-shot inspector with Script/Beat/Prompt/Image/Continuity/Save-Lock tabs, in that order. Empty planning slots are not authored shots. Image status never implies approval.
6. IMAGE REVIEW always shows the exact selected image if bytes are accessible, separate candidate variations and provenance, four independent statuses (Human Approved / PPF Saved / PPF Locked / Media Verified), and the Script/Prompt/Continuity/Audit tabs. If no image can be read, render a clearly labelled placeholder, not a generic Internet image or fabricated success state.
7. Save/Lock interaction *design* is approved, but real Save/Lock/Unlock/Regenerate actions require exact latest PPF/file version, verified media, guarded writes and independent readback using existing `read-plotpickle-project` workflows; do not change PPF or signal success by UI state alone. No writer, permissions, default batch actions or provider spending became authorized by publishing Skin V1. See `save-lock-transaction.v1.json`.
8. Production Handoff, Connected Services, Editor, Character/World builders, ONCE memory capture and other surfaces were not visually approved **by the original V1 approval**. This is historical scope, not a claim that later owner-approved native Studio destinations are unavailable. Use the current native contract; do not infer new approval from this skin.
9. The current native Studio application has an authenticated App entry and optional sidebar shortcut. Open its existing native tool by default; if rendering is unavailable, use the current six-choice conversation fallback, not V1 Home. A modifying button requires a real tool-backed turn or must be unavailable. No claim of pixel-identical rendering on every device.
10. Keep personal project IDs, titles, snapshots, PPF files, media and image hashes in authorized ChatGPT Projects/Library, never bundled in the plugin. Pin actual source ID/revision/hash, respect prior approvals and candidate distinctions. Never use design mockup states as current story facts.

## Reference order and routing

Use `../plotpickle-studio/SKILL.md` for entry, `../plotpickle-navigator/SKILL.md` for source-backed story drilldown, `../plotpickle-review/SKILL.md` for image review, `../read-plotpickle-project/SKILL.md` for actual verified operations. Skin V1 supplies the approved child-layout reference only. `scripts/render-surface.py` emits historical V1 records; never use its HOME or historical navigation for the current native or fallback Home. The helper is read-only and includes no story data or hosted UI runtime.


## Historical HOME project link — v0.8.48 owner-directed addition

The earlier quiet Library link was approved for the V1 layout. Current Studio uses Library as the fourth selectable Home card and verified Resume Storyboard; file intake follows the current authorized workflow. Preserve the distinction between navigation, source selection and verified open. This historical approval does not grant Library connector access or certify automatic selection/linked-media loading.
