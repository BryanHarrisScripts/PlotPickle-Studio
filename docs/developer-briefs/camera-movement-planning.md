# Plan the Move: Camera movement planning pilot

**Status:** Proposed pilot, not implemented. **Tracking:** [#74](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/74), supporting [#43](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/43). No version assigned.

## Decision

Teach camera movement as a storytelling choice before treating it as a generation prompt. Prototype one original exercise, one pair of contrasting shot plans, one evidence-based review and one pitch page. Reuse Elara's existing Cinematographer and Review guidance, the current Storyboard coordinates, and the Pitch Deck workflow. Do not create a new provider, specialist agent or editor.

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

## Original test fixture

A station attendant lowers a desk lamp. A second, unopened ticket is partly hidden behind a pillar. The audience should discover it only at the end of the shot.

- **Static option:** Keep the camera fixed; the attendant's movement reveals the ticket.
- **Moving option:** Keep the attendant's action the same; time a lateral move so the pillar still hides the ticket midway, and the ticket is clearly readable at the final frame.
- Compare both plans at 0%, 50% and 100% of one selected duration. For the deliberate failure example, the ticket is visible at the midpoint. For the unknown example, the final frame is not available. No Blender, paid generation, live project, or source media is needed.

## Minimum information

Use an existing story/shot reference where one is available; for the pilot use a synthetic shot ID. Record the intended audience effect, motion or static choice, duration, three planned checkpoints, evidence reviewed at each checkpoint, verdict and creator decision. If used later with a real project, keep the working revision and candidate identity visible. Missing or stale evidence must stay unknown; notes never replace approval receipts or imply a locked asset.

## Acceptance

- [ ] A creator can complete all four stages with the synthetic example and no new tool, account or spend.
- [ ] The two plans hold story action and duration fixed; the marked failure is caught and the missing-frame case remains unknown.
- [ ] An independent human reviewer compares the ordinary brief and the checkpoint brief, records whether the latter made reveal timing easier to judge, and flags added effort or ambiguity.
- [ ] The pitch draft distinguishes plan, candidate and approval. No canon, PPF, saved files, shot locks or timeline state changes.
- [ ] Review the wording, provenance and original examples before curriculum publication. Decide whether the pilot is worth keeping before any UI work, integration, or release.
