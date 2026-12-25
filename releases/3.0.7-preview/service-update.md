# PlotPickle Studio 3.0.7 service update

On December 24, 2026 (Toronto), the public browser workspace, connected service and authorized native Studio returned 3.0.7. Both installations listed 116 lessons in 17 topics. The plugin contains 51 skills. The [homepage](https://plotpickle.com/) and [Meet Elara](https://plotpickle.com/elara/) link to the [3.0.7 developer preview](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.7-preview.1) and the two matching SHA-256 files.

## Check an installation

Open Home in a fresh conversation. Compare the version in the header with the signed-in service using **/systemhealth**. Older panels and listing descriptions can retain a previous label. If the service and header disagree, reopen the app and check which connection is selected before editing a project.

## Release boundaries

The public Site was upgraded at hosting revision 200. The owner installation was updated independently. Project storage, identities and authorization boundaries remain separate. The published preview still has its original bytes, including its original historical links. GitHub Latest tracks the separate stable portable release. Independent-account installation and isolation still require acceptance.

The maintenance branch updates the current source for navigation, Home version readback and download links. These changes do not replace either published ZIP. The original asset hashes remain in [preview evidence](preview-evidence.json). For source-only validation, build both packages as in CI, then pass the directory containing all four downloaded assets to `python3 scripts/verify_preview_307.py --compare-published PATH`. This checks the original ZIPs and checksum files separately from the reproducible maintenance builds. The strict tag and stable release gates remain separate.
