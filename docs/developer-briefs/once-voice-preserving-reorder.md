# Developer brief: Voice-preserving reorder for ONCE and REEL

**Status:** Both examples approved. ONCE's fictional exercise passed in fresh Windows Studio Chat. The REEL sample and shared Learn entry are in development; fresh REEL Chat and production acceptance remain separate.

## Why this belongs in ONCE and REEL

Help a storyteller see what changes when the same material is reordered without handing over authorship. ONCE compares personal memories; REEL compares screenplay excerpts and reveal timing. ONCE already helps develop personal stories; Story Map already supports previewing alternate Block order without changing a saved script. This pilot adds a Learn exercise at the level of the storyteller's own words, not another editor or story data model.

## Pilot scope and invocation

- One 10-minute original Learn exercise, [Same Words, Different Story](once-same-words-different-story.md); no new menu item, skill, service, provider, storage or runtime tool.
- Choose the ONCE or REEL example. Start from the exercise's fictional excerpts or manually supplied text in the active conversation. Elara acts only on an explicit request. If the text lacks excerpt boundaries, agree on the split first.
- Return the original order and one contrasting order with stable excerpt IDs and exact excerpt text. Each version must use each excerpt exactly once. Explain what might change for the listener and where a reference or chronology might become unclear. Don't infer a missing fact or silently fix it.
- Any proposed bridge goes outside both versions, clearly labelled as new text. No saved-story access or changes, no audio/upload requirement and no external transcription. The storyteller chooses the order.

## Progress and acceptance

- [x] Original lesson, fictional ferry-postcard transcript and copyable Elara prompt drafted in [PR #98](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/98).
- [x] Nine local fixture assertions passed: two exact, distinct arrangements; missing and duplicate excerpts, altered wording and invented excerpts rejected; transitions kept outside both versions. This is fixture evidence, not installed-plugin behavior.
- [x] ONCE passed in fresh Windows Studio Chat with the installed production plugin selected and only fictional excerpts supplied.
- [ ] Run the REEL sample separately in a fresh Studio Chat with only the fictional screenplay excerpts. Compare both outputs against the original IDs, characters and punctuation. Check that no project opens and no saved action or provider is invoked.
- [ ] Validate the single shared entry in the embedded and hosted catalogue builds. Coordinate publication separately after REEL acceptance.

## Responsible adoption

The teaching principle came from [franndeli/writing-coach](https://github.com/franndeli/writing-coach) via the [December 6 Radar](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/42#issuecomment-7455130455). No upstream code, prompts, examples or assets were reused. The [upstream MIT licence](https://github.com/franndeli/writing-coach/blob/main/LICENSE) does not cover a user's transcript or recording.
