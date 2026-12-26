# PlotPickle Studio 3.0.8 hosted Studio and developer preview

**3.0.8** brings back the current story in Elara, opens existing screenplays without requiring art and keeps conflicting pictures unassigned. The [developer preview](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.8-preview.1) contains two ZIPs and their checksums. The public stable snapshot remains at 3.0.0.

## What to try

1. Open Elara with a fictional story already discussed. Confirm the title and last choice when available. A different active title stays intact. With an ambiguous title, ask for the matching revision. Ask for a missing file once. Only the explicit new REEL route should ask for a premise.
2. Open an existing screenplay with no art from Elara, Library or Storyboard. Review a scene that crosses source planning slots. Preview a PNG or WebP. Check the source heading and selected action separately. If the filename suggests a different shot, Studio should flag the mismatch and leave the picture unassigned. Test a blank destination, a proposed shot and Remove picture from preview. The preview must grant no import permission. Close it, check the active story again, and verify that saved data did not change.
3. Compare the prompts for a current story and a new one. Check the empty-composer safeguard, unsent draft and copy fallback. Opening, selecting and cancelling must not send a message.
4. Use Writing Craft Lab to review action, dialogue, exposition and long-form choices. Keep story changes optional. Check the portable integrity checkpoints with unknown dates and incomplete evidence. Examine a production handoff and a failed job without authorizing a retry. A technical draft audit still requires human playback and listening.

The [native resumption guide](../../skills/plotpickle-studio/references/resume-and-screenplay.md) defines the limits of a conversation hint and a selected file. The [cloud setup guide](cloud-setup.md) is for a future independent private installation. Signed-in native QA verified the resume, file picker and conflicting shot workflow on fictional data. The active test record stayed unchanged. Save, reopen, lock and identity separation passed in an isolated worker. Installation on a separate ChatGPT account remains unverified.

## Reproduce the preview

Run from a clean checkout with Python 3, Node 24 and Git. Use the four original [3.0.7 preview downloads](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.7-preview.1) in a separate `published-307` directory. None of those inputs may be overwritten.

```sh
python3 scripts/package_studio_download.py --tag v3.0.8
python3 scripts/build_cloud_preview_308.py --base published-307/PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip
python3 scripts/verify_preview_308.py --compare-published published-307 --report dist/release-sync.json
python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.8
python3 -m zipfile -e dist/PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip dist/trial
(cd dist/trial && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs)
```

The [release hashes](preview-evidence.json) cover the two ZIPs and two checksum files. The verifier compares every cloud entry with its internal manifest and every portable skill with the current source. It checks the exact 51 skill routes, 116 lessons, 17 topics and 162 curriculum references. It also requires the independent stable checks to reject the preview as a stable release. The workflow verifies the PR head and runs the native panel, calibration, checkpoint, recovery, scoring and simulated technical audit checks. No live project or media provider is needed.

## Downloads

Choose one ZIP and the matching SHA-256 file. The cloud kit requires a separate private Site.

| Destination under `BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.8-preview.1/` | Use |
| --- | --- |
| `PlotPickle-Studio-3.0.8.zip` | Portable plugin for an authorized OAuth connection |
| `SHA256SUMS.txt` | Portable ZIP digest |
| `PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip` | Separate private cloud setup kit |
| `SHA256SUMS-cloud-install-kit-preview.txt` | Cloud kit digest |

The compact release record locks the owner-approved source. Actual deployment and public download verification are recorded separately. Keep real projects out of new test installations until private access has been confirmed.
