# Cold Read release candidate

Add a reader-reaction pass to PlotPickle Studio, separate from the structural score. The signed-in Workspace link lives in Reports. The same installed Creative skill guides Elara in the author's existing chat. Use an explicitly selected clean draft; no automatic project selection or writes.

Workspace has two copy actions (first-reader questions and Elara prompt) and a local page-note checker. The checker never sends the screenplay to the server, does not read Studio storage and does not imply the author has attached a PDF in Chat. It parses explicitly numbered text and checks a short quote against that page. Missing, duplicate, skipped, and wrong pages fail closed. The author may copy checked notes, not apply edits. The UI calls a match text verification, not PDF certification or creative quality. HOME, story data, approvals, curriculum and Structural Score remain unchanged.

## Reproduce the checks

- Hosted companion patch: apply to the confirmed deployed source baseline for 2.1.2, `330c74f3ccc0e425809624264ca4f8168bc85358`. The included focused worker tests cover sign-in redirection, privacy headers, zero project state reads, denied writes, exact quote and page verification, duplicate/missing pages, and serving the two packaged scripts.
- In the hosted checkout, run `node --test worker/studio/cold-read.test.mjs tests/hosted-studio-navigation.test.mjs worker/studio/learn-capstone.test.mjs worker/studio/voice/workspace-voice-stage.test.mjs`. Build through the existing public site + Studio integration scripts and verify both modules are in the asset bundle.
- A browser pass against a synthetic fixture rendered by the actual candidate Worker verified a wrong-page rejection, a correct-page note, copying that note and removing it. Use real signed-in staging after packaging to verify the Reports entry and test on mobile. The normal local Chromium regression is included; this executor's Chromium launcher had no binary, so the equivalent interaction was run in the supported cloud browser.
- In this checkout run `node --test skills/plotpickle-creative/scripts/test-verify-cold-read.mjs skills/plotpickle-creative/scripts/test-studio-structural-score.mjs`. The unchanged locked curriculum passes its package check. Never include any creator screenplay or feedback in a public fixture or build.

## Release gate

24 hosted focused tests, the hosted build, 12 plugin and structural-score tests, and the cloud-browser fixture passed. The full legacy focused UAT contract run remains red: the same 18 failures reproduced on the unmodified hosted baseline and on this candidate. Do not change unrelated desktop, Community or Learning tests in this feature. No version has been reserved, locked, or deployed. Before publication, resolve release-gate scope, verify the exact tested signed-in staging and mobile path, synchronize the version, and preserve 2.1.2 / Sites revision 97 as rollback. No migration.
