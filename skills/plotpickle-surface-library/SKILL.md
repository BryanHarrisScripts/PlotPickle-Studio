---
name: plotpickle-surface-library
description: Reuse versioned in-chat PlotPickle Studio surfaces (HOME, Storyboard, Library / Your Stories, Review, Editor) with locked Skin V2 navigation, verified tool data, and safe interactive controls.
---

**Current release 3.0.5:** use the [native Studio interface contract](../plotpickle-studio/references/native-studio-v3.md) first for current navigation; earlier interface specifications are historical where they conflict. All approval and source safeguards remain in force.

# PlotPickle Studio — Surface Library v1.0.0 (plugin 2.0.40)

**Purpose:** Permanent, versioned, portable source-of-truth package for in-conversation surface assembly. This is **not a hosted website, browser panel, new MCP server, or a compiled UI runtime**. It is a reusable spec and set of host-supported interaction templates; ChatGPT still renders them per turn. Loading this skill alone is not proof of host acceptance.

## Fast reference (always use this route)

1. For current navigation follow the native Studio contract first. Read `references/home-navigation.v2.json` for six-card order. `references/registry.v1.json` preserves historical templates and child approvals, not current native navigation.
2. Read only the requested `references/surfaces/<ID>.md`, then `templates/<ID>.dil.md`; do not reinvent layout/order.
3. Before presenting private story contents, query real authenticated PlotPickle Studio tools as documented. Never render invented project names, counts, images, source hashes, locks, video or waveform data.
4. Show responsive in-conversation controls where supported. **Local selection** changes only the card preview; actions requiring storage must issue a **normal explicit user-intent turn** for version-guarded tools and independent readback. A click is not proof of a saved change.
5. For HOME (`Home`, `Studio`, `Open Studio`, `Open Studio HOME`, `/home`) always show the **same six-card Skin V2 HOME**: Elara, Learn, Storyboard, Library, Plugins, Reports. For HOME use the authenticated native Home tool by default; use `templates/HOME-v2.1.dil.md` as a fallback only. Do not use the historical five-card HOME template. Never split aliases into chat-vs-panel modes or open Work, a tab, or second login by default.

## Status and scope

- HOME / Library: **creator-locked Skin V2**; original approval remains in history; the current Home order follows `PP-SKIN-V2-HOME-LOCK-2026-12-11-02`.
- Storyboard / Review: **inherited previously approved Skin V1**. Preserve 4 Acts / 12 sequences / 24 blocks / 96 mini-blocks, 25 *positions* per mini-block, 5×5 grid and four independent review statuses; these are plans, not proof of media.
- Editor: the old Surface Library template remains a **historical registered draft view**. The current native editor follows the native Studio contract. Its underlying six-lane 24 fps engine and safeguards remain preserved.
- Existing `plotpickle-skin-v2`, `plotpickle-skin-v1`, `plotpickle-interactive-storyboard`, `plotpickle-review`, `plotpickle-editor`, `read-plotpickle-project` remain canonical for their specialist behavior. Both skills stay active with distinct roles: Skin V2 for current HOME/Library, Skin V1 for nonconflicting approved child layouts; the current native contract supersedes older routes.
- Store **no user PPF, project ID, screenplay, WebP/MP4/MP3, private session data, tokens or credentials** in this library. The logo stays at its existing approved locked asset path and is not duplicated.

## Safety gates

Opening Home, Storyboard, Library, Review, or Editor is read-only. Use actual project ID, source revision/raw SHA, selected asset hash, and Studio expected revision before mutations. Selection is not approval. Studio sidecar edits do not write native Library PPF. Review image provenance independently; display `Unknown` when unavailable. Request-generation never means credit spend. Renderer-dependent gestures, audio/video playback, or per-device UI support require independent tests.

`python3 scripts/resolve_surface.py HOME` produces a deterministic *public layout skeleton* for inspection, not a private-state render. `python3 scripts/test_surface_library.py` checks structure, routing, immutability, approvals and template coverage. See `references/interaction-contract.md` and `references/CHANGELOG.md`.
