# Optional plugin handoff: #31 / #39 acceptance

The synthetic host runs the existing neutral handoff checks without loading a
project, connecting a provider, or writing project state. It distinguishes an
exposed capability from an authorized connection, binds consent to a user and
conversation, sends only the synthetic prompt and correlation, and accepts a
valid return only as a pending candidate. The mock has no durable duplicate
store and the PNG fixture verifies the existing signature/digest guard, not
real media decoding, authorization, rights or production account isolation.

Run the executable fixture:

```sh
python3 skills/plotpickle-assets/scripts/test-neutral-handoff.py
python3 scripts/test-synthetic-plugin-host.py
```

## First independent ChatGPT proof (still pending)

1. Open ordinary ChatGPT with the existing PlotPickle Studio plugin. Do not open
   or switch to any story. With no optional plugin selected, ask for a copyable
   brief based on a fictional scene. Confirm Studio can respond without
   claiming it connected to an external provider.
2. Ask the owner to choose a compatible optional plugin and confirm the exact
   read-only/no-cost operation when the tool is identified. Review the exact
   outgoing synthetic brief. Do not use actual project names, file IDs, media,
   or personal details. Do not infer permissions from a listed plugin.
3. In that same conversation, use the exact host-exposed authorized tool only
   if the host makes it available. Record tool, permission outcome and actual
   response. If absent, record the fallback and stop. Do not use a website,
   paid endpoint or unselected provider as a substitute.
4. Treat any return as unapproved material, not an imported or locked asset.
   Test verified bytes, durable replay protection and distinct-account
   isolation separately before claiming live asset transfer.

Current evidence: signed-in Studio LEARN returned 85 lessons across 14 topics
without calling an optional plugin. That is a live core-service smoke check,
not an ordinary installed Chat handoff. No compatible authorized synthetic
receiver was selected for this run; local synthetic results do not substitute.
