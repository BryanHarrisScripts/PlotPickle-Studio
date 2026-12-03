# Story Knowledge Graph: read-only 2.0.72 prototype

Tracked in [#41](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/41).
This is a development module only. It adds no command, registered tool, hosted
endpoint, new database, provider dependency, plugin version or deployment.

## Contract

- Use an authenticated, server-owned project grant and resolver. Do not accept
  tenant identity, grants or approved review keys from a prompt. The module checks
  the project grant before requesting bytes and matches returned principal,
  embedded project ID, revision and byte SHA-256 before traversing any data.
  An actual Studio host adapter and independent live tenant check are future work.
- Scene nodes retain the source scene ID, number and evidence IDs. Character nodes
  represent exact screenplay cues, not reconciled people. Cue variants and
  off-screen speech can be different entries; a cue is not verified physical
  presence. Unplaced passages are counted but not assigned to a scene.
- Source-pinned sidecar annotations can link characters to each other or to a
  plot thread, and link a thread to a scene as setup, development or payoff.
  The prototype does not infer these annotations automatically. It validates
  their evidence references, not the semantic truth of their interpretation.
  A trusted review must match the exact claim and source. Accusations and
  speech-only evidence remain claims. Missing payoff evidence is not a plot hole.
- The graph contains references, not screenplay passage text. Lookups must retain
  the same pin, reject stale graphs, and report no match or ambiguity explicitly.
  The graph and annotations are ephemeral; no PPF, asset or approval mutation.

## Run the synthetic acceptance fixture

    node --test skills/read-plotpickle-project/scripts/test-story-knowledge-graph.mjs

The fixture covers two scenes, evidence links, an accusation, a payoff removed in
a later revision, exact-claim review binding, project/account denial before
lookup, wrong bytes, missing source, ambiguous labels, and invalid passage links.
Nothing from a saved private story belongs in this repository or its CI.
