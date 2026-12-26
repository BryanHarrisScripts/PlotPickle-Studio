# PlotPickle Studio 3.0.8 candidate

**Unpublished.** The current service and downloadable preview remain at 3.0.7. The public stable snapshot remains at 3.0.0. No tag, marketplace listing, new provider or automatic upgrade is part of this draft.

## What to try

1. Open Elara with a fictional story already discussed. Confirm the title and last choice when available. A different active title stays intact. With an ambiguous title, ask for the matching revision. Ask for a missing file once. Only the explicit new REEL route should ask for a premise.
2. Open an existing screenplay with no art from Elara, Library or Storyboard. Review a scene that crosses source planning slots. Preview a PNG or WebP. Check the source heading and selected action separately. If the filename suggests a different shot, Studio should flag the mismatch and leave the picture unassigned. Test a blank destination, a proposed shot and Remove picture from preview. The preview must grant no import permission. Close it, check the active story again, and verify that saved data did not change.
3. Compare the prompts for a current story and a new one. Check the empty-composer safeguard, unsent draft and copy fallback. Opening, selecting and cancelling must not send a message.
4. Use Writing Craft Lab to review action, dialogue, exposition and long-form choices. Keep story changes optional. Check the portable integrity checkpoints with unknown dates and incomplete evidence. Examine a production handoff and a failed job without authorizing a retry. A technical draft audit still requires human playback and listening.

The [native resumption guide](../../skills/plotpickle-studio/references/resume-and-screenplay.md) defines the limits of a conversation hint and a selected file. The [cloud setup guide](cloud-setup.md) is for a future independent private installation. The compact ledger records only local checks. Its integration and preservation flags remain open.

## Reproduce the draft

Run from a clean checkout with Python 3, Node 24 and Git. Use the four original [3.0.7 preview downloads](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.7-preview.1) in a separate `published-307` directory. None of those inputs may be overwritten.

```sh
python3 scripts/package_studio_download.py --tag v3.0.8
python3 scripts/build_cloud_preview_308.py --base published-307/PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip
python3 scripts/verify_preview_308.py --compare-published published-307 --report dist/release-sync.json
python3 scripts/verify_release_candidate.py --version 3.0.8 --report dist/unpublished-candidate.json
python3 -m zipfile -e dist/PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip dist/trial
(cd dist/trial && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs)
```

The [draft pins](preview-evidence.json) cover the two ZIPs and two checksum files. The verifier compares every cloud entry with its internal manifest and every portable skill with the current source. It checks the exact 51 skill routes, 116 lessons, 17 topics and 162 curriculum references. It also requires the independent stable checks to reject the draft. The workflow verifies the PR head and runs the native panel, calibration, checkpoint, recovery, scoring and simulated technical audit checks. No live project or media provider is needed.

## Proposed destinations

These are reserved paths for review only. Keep the existing public links active until the corresponding release, private build and website have been approved and verified together.

| Destination under `BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.8-preview.1/` | Use |
| --- | --- |
| `PlotPickle-Studio-3.0.8.zip` | Portable plugin for an authorized OAuth connection |
| `SHA256SUMS.txt` | Portable ZIP digest |
| `PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip` | Separate private cloud setup kit |
| `SHA256SUMS-cloud-install-kit-preview.txt` | Cloud kit digest |

Release review still requires a private hosted candidate, native ChatGPT acceptance with fictional data, independent-account setup and isolation, an explicit owner decision, and separate verification of each published surface. A passing candidate check cannot authorize release.
