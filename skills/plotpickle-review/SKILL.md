---
name: plotpickle-review
metadata:
  version: "0.8.38"
description: "Review exact source-backed PlotPickle storyboard image candidates in the approved Skin V1 Image Review presentation, with honest guarded Save/Lock/Unlock support."
---
## Live Review / Editor — v0.8.48

For the current review/editor interface, follow [native Studio](../plotpickle-studio/references/native-studio-v3.md) first. The earlier `../plotpickle-review/references/live-review-editor.md` is a historical implementation reference, not the current app identity or navigation. Preserve server-persisted Studio working-copy evidence separate from native Library PPF writes. Opening does not approve anything. If host tools or rendering are unavailable, report that separately and offer the existing authorized fallback.


## Before review: Script-to-board change check

When a creator wants to review an existing board against a newer screenplay, use this read-only preflight before opening individual shot reviews. It does not replace the Truth Gate or establish that any still is accurate.

1. Reopen and pin both authorized screenplay sources: the actual draft the board was made against and the target draft. Reopen the saved board's shot-to-passage map. Match beats by scene, visible action, and linked evidence, not printed page number. A matching scene heading alone is not proof. If either source or a shot mapping is missing, mark the affected scope **Unverified** rather than reconstructing it from a synopsis or numbering.
2. Separate **Locator only** (same beat on another page), **Timing or order** (the beat still needs the same visual information, but its position or hold may change), and **Visual evidence** (a new, removed or altered action, prop state, character fact or clue). Log the exact old and new passage or verified printed pages and the reason. A wording change need not invalidate a still; check whether it changes what viewers need to see or when they need to see it.
3. List only verified mapped shot addresses for each affected beat. Include the prior and next shot as handoff checks if a pose, prop state, eyeline, screen direction, action, or audience clue must carry across that cut. For a new beat with no map, put **Coverage unverified** rather than inventing a shot number or calling it a redo.
4. Return a short queue: **Old → new locator | Change type | Linked shots or unknown | What to check next**. Keep locator-only changes out of the redo queue. Leave other mapped beats out of the priority queue without calling their images reviewed. Use the existing Image Review and Truth Gate to inspect actual stills before any Keep, Reorder, or Redo decision. Never alter the screenplay, shot order, images, or Save/Lock state in this pass.

Original example: The exact same coat-handoff beat moves one page later: **Locator only**, no redo implied. A revision makes a locker key appear under a cup: **Visual evidence**; queue any verified insert and its handoff. If the new beat has no linked insert, mark coverage unverified and look for an existing still first.

Research inspiration only: [Inkadra's storyboard revision workflow](https://github.com/inkadra/inkadra) and [CozyClay's shot-boundary reference exports](https://github.com/HaD0Yun/CozyClay). No third-party material, dependency, or service is added.

# Image Review — published Skin V1

**Presentation:** follow [current native Studio](../plotpickle-studio/references/native-studio-v3.md) navigation; retain the nonconflicting approved child-layout evidence and status rows from `../plotpickle-skin-v1/references/skin-v1.json` → `fixedSurfaceLayouts.IMAGE_REVIEW`. Reuse the approved shared matte-black PLOTPICKLE STUDIO header, breadcrumb, pinned source bar, real selected shot image/candidate distinctions, separate Human Approved / PPF Saved / PPF Locked / Media Verified rows, Script/Prompt/Continuity/Audit tabs and clear read-only/operation footer. The approved Save/Lock transaction *design* is in `../plotpickle-skin-v1/references/save-lock-transaction.v1.json`. No other unauthorised operation buttons or invented persistent layout.

**Source evidence:** open the latest authorized actual saved PPF in ChatGPT Project/Library and matching portable media. Pin project ID, revision, SHA-256, exact candidate/shot, screenplay passages. Use canonical inspector and independently verify actual image bytes, SHA-256, dimensions and decoded content. Source concept art, later generated variations and finally selected candidates remain different assets. If bytes unavailable or project state uncertain, show `Unknown` / `Not Verified`; never fabricate an image or infer Lock from a filename.

**Actions:** a read-only shot selector may change only its local view. Approve requires specific human choice of exact variation, anchored passage IDs and media hash; it is not Save. A mutation must invoke the real available source workflow with source identity and guarded current version, write a new snapshot, independently reopen and report observed results. Save only after media validation; Lock only after verified Save readback and on the same exact image; Unlock requires original saved+locked candidate and a reason and retains history. Regenerate requires creator direction, Unlock first if locked, and preservation of prior candidates. The owner's existing initial-image default Save→Lock workflow remains a distinct runtime capability subject to its own readback, not new permission from this design approval. If secure persistent write is unavailable, say `REVIEW_DRAFT_NOT_PPF_COMMITTED`; never show an altered success badge. A batch needs per-shot receipts, and no blanket author aesthetic approval can be inferred.

Provider credit-consuming actions require per-job explicit approval and current cost and source verification. When Save/Lock truly succeeds, show new revision, PPF SHA, selected image SHA and authorized storage location only after readback. Preserve existing workflows, do not introduce a hosted sidebar, fake storage or Windows dependency. The production handoff layout is not approved Skin V1 yet.

## Mobile layout (approved v0.8.38)

For phone-sized response, render `../plotpickle-skin-v1/references/skin-v1.json` -> `fixedSurfaceLayouts.MOBILE_STORYBOARD_REVIEW`: a single vertical, touch-friendly presentation retaining the 5×5 25-slot grid, four Mini selectors, selected shot's actual source image, source inspector, 4 independent status rows and action placements. Horizontal/swipe tabs must remain legible. The older sidebar screenshot is appearance guidance, never a current hosted session or verified source. Unavailable backend writes mean disabled controls or conversational steps, not fake success. When actual five-page graphic-novel output exists in the authorized story Library, present a separate read-only reader link without mislabeling the panels as PPF-locked shot images.


## Sequential review

Offer Previous / Next, Approve and Lock, Flag for Change and Unlock using the existing layout and four independent statuses. Follow `../plotpickle-approval/SKILL.md` for actual actions, then refresh the asset handoff report via `../plotpickle-assets/references/asset-handoff.md`. Conversation navigation does not imply a permanent live UI; only a verified guarded writer can change Save/Lock.


## HOME and conversational intake (v0.8.48)

Open existing projects through HOME → ChatGPT Library, using the current selection and real linked bytes. Do not request manual PPF/WebP uploads in the review/editor surface. A PPF or screenplay dropped directly into chat goes to Elara for inspection and the existing source-backed development workflow. Review offers Approve and Lock, Unlock and Resubmit to Elara. Resubmit is a saved source-pinned revision request, never proof of paid generation. See `../plotpickle-review/references/live-review-editor.md` for host bridge limits.
