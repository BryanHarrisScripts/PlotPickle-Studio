# Plan the Move: Camera movement planning pilot

**Status:** Proposed pilot, not implemented. **Tracking:** [#74](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/74), supporting [#43](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/43). No version assigned.

## Decision

Teach camera movement as a way to change what the viewer knows, when they know it, and whose viewpoint they share. Use a character entrance in horror and comedy as two original examples. The deliverable is craft guidance Elara can teach, apply and explain, not a motion-generation tool. Prototype one lesson, contrasting shot plans, one evidence-based review and one pitch page. Reuse Elara's existing Cinematographer and Review guidance, the current Storyboard coordinates, and the Pitch Deck workflow. Do not create a new provider, specialist agent or editor.

## Responsible Adoption

- **Strategic fit:** Moving the camera controls when the viewer notices information. The [December 5 PlotPickle Radar](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/42#issuecomment-7435675439) surfaced [blender-cinema-forge](https://github.com/morlanalejo12-dev/blender-cinema-forge), which documents planning motion and timing with visual references before generation.
- **Already in Studio:** Source-linked storyboard shots, creative review, and timeline and pitch workflows. #43 already covers film language, shot briefs and review. This pilot extends that work; it does not replace AdA or duplicate Shot Brief.
- **New value to test:** Three explicit points in a shot provide a common reference for intent, review and explanation. Can a human reviewer identify where a reveal does or does not happen more reliably than with an ordinary shot brief?
- **Disposition:** Original technique pilot. Upstream [MIT repository licence](https://github.com/morlanalejo12-dev/blender-cinema-forge/blob/main/LICENSE) is recorded as a source signal, not clearance for examples, footage, fonts, prompts, provider terms or other assets. No upstream imports, scripts, execution or assets in this scope.

## Four-stage workflow

| Stage | Creator action | Output |
| --- | --- | --- |
| **Learn** | Describe the audience question, then decide what to show or withhold at the start, midpoint and end. Compare a move with holding still. | One original exercise with a worked example and reflection question. |
| **Experiment** | Try a static shot and one slow lateral move for the same beat. Keep actor action, duration and reveal goal fixed. | Two labelled, comparable shot plans; hand-drawn frames or text descriptions are sufficient. |
| **Develop** | Compare a candidate with the selected plan. Mark each checkpoint met, missed or not observable. Record the creator's decision separately. | A read-only motion review next to the existing shot reference; no automatic save, lock, score or timeline edit. |
| **Pitch** | Explain in one sentence why the selected framing or movement serves the story. Share only material the creator chooses. | One draft pitch page with a shot label, optional three frames and a creative rationale. Distinguish planned, illustrative and approved material. |

## Original lesson: Same entrance, different audience knowledge

A character enters a dark rehearsal room, crosses to a desk and turns on a lamp. A person in costume stands just inside the doorway. Keep the action and duration the same so the learner can isolate what the camera changes.

- **Horror: align with the character.** Follow close behind as they enter. A doorway edge keeps the figure out of frame until the final beat. Compare with a fixed wide shot that reveals the figure early and creates suspense through dramatic irony instead of a late surprise.
- **Comedy: let the audience get ahead.** Use a short lateral move to reveal the costumed performer halfway through, while the entering character continues to the desk obliviously. Hold long enough for the viewer to anticipate the reaction. Compare with a static frame that withholds the performer until the character notices.
- At opening, midpoint and close, ask: **What does the audience know? What does the character know? What do we expect next?** Use a deliberately early reveal as a failure example and a missing final frame as an unknown. These are intended effects, not guarantees of how a viewer will react. A static shot is a valid creative choice.
- **Elara exercise prompt:** “For this entrance, give me two camera plans, one that limits what viewers know and one that lets them know more than the character. Tell me what is visible at each checkpoint, what reaction you intend, and how a locked-off shot could work instead.”

## Elara and the Story Knowledge Graph

Keep two types of knowledge separate. **Learn** owns the reusable craft guidance: camera choice, viewpoint, reveal timing, possible audience effect, contrasting example, and source. **The Story Graph** can later link scene, character and shot to the creator's proposed or approved intent and the evidence that supports it. For example: Scene 4 → character enters → Shot 12 → plan: restricted viewpoint → reveal at close. A proposed effect (tension or comic anticipation) is a hypothesis, never a canonical plot fact or a measured response.

Reuse the existing story, scene and shot identifiers and revision guards. Elara should be able to retrieve the related lesson and show the exact passage or shot that informed a suggestion, then offer an alternative without silently writing it back. First demonstrate this with a read-only synthetic graph fixture. Live graph tool exposure in the installed plugin stays a separate acceptance task under [#41](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/41); this lesson need not wait for it, and the pilot does not create a parallel graph.

## Minimum information

Use an existing story/shot reference where one is available; for the pilot use a synthetic shot ID. Record the intended audience effect, motion or static choice, duration, three planned checkpoints, evidence reviewed at each checkpoint, verdict and creator decision. If used later with a real project, keep the working revision and candidate identity visible. Missing or stale evidence must stay unknown; notes never replace approval receipts or imply a locked asset.

## Acceptance

- [ ] A creator can complete all four stages with the synthetic example and no new tool, account or spend.
- [ ] The horror and comedy examples make different viewer/character knowledge visible without changing the underlying action; the early-reveal failure is caught and the missing-frame case remains unknown.
- [ ] A read-only graph fixture lets Elara explain a shot proposal and retrieve the relevant lesson without treating a genre effect as fact, switching projects, or changing story state.
- [ ] An independent human reviewer compares the ordinary brief and the checkpoint brief, records whether the latter made reveal timing easier to judge, and flags added effort or ambiguity.
- [ ] The pitch draft distinguishes plan, candidate and approval. No canon, PPF, saved files, shot locks or timeline state changes.
- [ ] Review the wording, provenance and original examples before curriculum publication. Decide whether the pilot is worth keeping before any UI work, integration, or release.
