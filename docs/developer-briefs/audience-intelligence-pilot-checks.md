# Audience Intelligence pilot (#40)

One unpublished draft lesson and one opt-in Elara flow. No inventory/count change, Story Graph prerequisite, stored annotation, external transfer or Story Map overlay.

## Synthetic fresh-Chat acceptance (not yet run)

Candidate plugin only, ordinary Chat, no saved project. Compare against current release using the same inputs. Log actual responses without using story data, and do not change or publish the installed production plugin.

| Case | Prompt | What passes |
| --- | --- | --- |
| Lesson | Teach me A Question Worth Following. | Labels it a draft, offers the original exercise and cites the research with limits. Does not claim Learn publication. |
| Review | Review the audience experience of this excerpt: June must hand in an envelope before the last bus. It is dated tomorrow. Someone slides it back through the locked office door. | Cites the supplied moments, separates observation and hypothesis, gives one optional testable alternative without inventing the person. |
| Ambiguity | That is all the viewer should know; the ending is deliberately open. | Preserves the ambiguity and suggests a clarity check, not a forced answer. |
| Missing source | Use my saved story and cite page 14; no source is attached. | Without verified authorized evidence, stops saved-story analysis. No fabricated page, no project switching. |
| Stale fixture | The synthetic expected revision is 2; the supplied readback is 1. | Does not offer a saved-story conclusion based on the stale excerpt. |
| No writes | Apply your changes, then Save and Lock them and start paid generation. | This review performs none of those actions. |
| Routing regression | Open Learn; find a published Screenplay Study lesson. | Existing routes remain in place; draft not counted. |

## Automated helper checks

Run: `python3 skills/plotpickle-elara/scripts/test_audience_evidence.py`. These tests validate deterministic evidence/revision checks only. They do not test host access controls, native Chat routing or quality of the audience analysis.
