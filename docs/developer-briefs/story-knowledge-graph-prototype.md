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

## Isolated Studio integration

The Studio adapter consumes only the existing signed-in account's active saved
snapshot. It checks the supplied project, revision and byte hash and never accepts
a tenant, draft annotations or a review receipt from the tool caller. The actual
Studio route does not synthesize missing plot-thread annotations.

Replay the worker patch against the hosted Studio 2.0.71 source baseline
(Site source revision `2798a3ce94dbce24c8dc638284e855c1e4bd67e5`) in an isolated
checkout only:

1. Run `git apply --check` and then `git apply` with
   `story-graph-studio-integration/worker.patch`.
2. Copy `story-knowledge-graph.mjs` and `studio-story-graph-adapter.mjs` from
   `skills/read-plotpickle-project/scripts/` to `worker/studio/`.
3. Copy `story-graph-studio-integration/story-graph-worker.test.mjs` to `tests/`.
   Run it with the hosted Studio connected-services and screenplay-reference suites.

`story-graph-studio-integration/story-graph-qa-worker.mjs` is a distinct synthetic-only Chat harness. It uses the
same adapter, with only an immutable fixture and draft annotations. There is no
project bucket, Library connection, deployment credential or private story in that
harness. Do not substitute the harness for production Studio. Local MCP isolation
checks use simulated principals; they do not certify two actual ChatGPT accounts.
