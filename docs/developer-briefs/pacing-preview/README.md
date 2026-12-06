# Storyboard Pacing Preview (draft)

See #107. A read-only runtime range for **one** Story Map Mini-Block, with automatically placed source-linked cues in a separate Storyboard or Editor Timeline panel. The panel does not change the signed-in user's screenplay, storyboard, approvals, cut, or release. It does not open an external service, generate media, or use the Structural Score. The 120-page benchmark is unchanged; two hours is a rough planning reference, not an estimate forced onto any project.

## Model

- A simple range combines delivery rate, action-clause density, and explicit pauses. These are **untuned heuristic bounds**, not statistical confidence limits. Explicit overlap uses the longer span; explicit sequence adds spans. Unclear adjacency spans both possibilities. A scene or cut boundary prevents joining. Only conservative explicit reveal and pause cues are marked in this slice; a clue is not proof of audience reaction or a semantic turning point.
- Automatically show a timing window and the saved passage/scene ID. Add relevant shot numbers only from existing in-scope saved links. No manual pin control.
- Unavailable evidence is never presented as a zero runtime. Partial evidence suppresses target comparison. A user-entered planning target does not change estimated duration. No whole-film estimate or fit-to-target.
- Pin checkpoint, exact PPF bytes, source revision and Studio revision. No saves or media requests by this preview. Browser only; native Chat and existing MCP tools are unchanged.

## Run

```sh
node --test docs/developer-briefs/pacing-preview/pacing-preview.test.mjs
node docs/developer-briefs/pacing-preview/apply-studio-preview.mjs /path/to/disposable-sites-checkout
```

The installer checks expected anchors against the 2.0.88 hosted source. It wires both surfaces and includes the module in the Sites build. It makes no network calls and does not deploy. Test only on an isolated copy. No private fixtures or screenplay text belong in this repository.

The isolated browser replay passed on both panels. Before release, confirm the same control path in an authenticated hosted preview and verify isolation and stale-source behavior. Calibrate the range against a performed or edited reference; do not fit to the 120-page benchmark. Confirm Storyboard, saved cut, locks and Structural Score regressions are unchanged.
