# Screenplay Study: find and open (#47)

**Scope:** Improve the existing Learn search, not add another reader or upload flow. Search the existing pinned metadata by complete or partial title, or browse all titles 20 at a time. Open the existing source in the browser. Keep the curated publisher links and craft exercises separate. Do not fetch, import, cache, or return PDF bytes. No new connector, account permission, or saved project mutation.

## Development preview

Apply to a disposable copy of the Studio worker directory, never the live Site checkout. The overlay checks its expected source anchors before changing the worker and is not a deploy command.

From this folder:

```sh
node apply-reader.mjs /path/to/disposable/worker/studio
PLOTPICKLE_CANDIDATE_WORKER=/path/to/disposable/worker/studio node --test reader.test.mjs
```

Development checks: ten pages covered all 200 pinned paths exactly once; all 200 path/blob pairs still matched the current GitHub tree. Exact and partial title search, separate publisher results, empty results, bad inputs, authenticated scope, and the Learn browse/pagination controls passed against a local copy of the worker. No PDF was read in testing. A production/browser rollout is separate.

## Later: ask Elara about a screenplay

Start with one public-domain, explicitly licensed, or directly authorized exemplar before expanding. The learner deliberately selects the exact draft for a private read-only study session. Use the text the learner is permitted to provide. Return observations about structure, scene turns, dialogue, or pacing with verified page or scene locators; distinguish what the text shows from interpretation, and say when evidence is absent. Keep the reference separate from project canon. No bulk ingestion, shared index of script text, training, saved writes, or persistent storage by default. A public link supports human reading, not automatic approval for import or analysis.
