# Plan the Move development pilot (#74)

The [original lesson](../../../skills/plotpickle-cinematographer/references/plan-the-move.md) is available to the Cinematographer skill in the 2.0.78 candidate and indexed under Visual Storytelling. Production deployment is tracked separately. The exercises use the same synthetic entrance to distinguish anticipation, surprise, and dramatic irony without asserting that a move always has a specific effect.

The prototype reads the current graph contract and adds a temporary, evidence-linked camera proposal. It does not add graph facts, change the MCP tool schema, or write story data. Only links in the exact scene and passage support a shot proposal. Creator approval is outside this prototype. The fixture uses synthetic story bytes and no provider, paid generation, external dependency, or project.

Run: `node --test docs/developer-briefs/camera-movement-pilot/camera-guidance.test.mjs skills/read-plotpickle-project/scripts/test-story-knowledge-graph.mjs`.

Next: review the lesson, compare a baseline shot brief with the three-checkpoint approach, and test both prompts in a separate isolated plugin install. Live Story Graph exposure remains in #41.
