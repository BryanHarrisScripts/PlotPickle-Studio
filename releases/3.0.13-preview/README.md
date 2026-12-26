# PlotPickle Studio 3.0.13 hosted Studio and developer preview

Learn > Overnight screenplay benchmarks includes the original teaching reports for 32 distinct studied screenplay drafts from December 25 and 26. These are familiar-reader craft observations, not commercial ratings, model training or a comparative model test. Elara's new-story workflow selects relevant lenses while preserving writer control; continuing an existing story does not restart the premise interview.

The previous 3.0.12 release stays unchanged. The two 3.0.13 ZIPs serve different purposes: the portable package connects to an existing compatible OAuth installation; the separate cloud kit requires a new personal Site and Plugin Creator setup. Independent-account installation is not verified; stable public 3.0.0 remains separate.

## Reproduce the developer preview

Download the four original 3.0.12 preview assets into a separate published-312 folder. Run:

```sh
python3 scripts/sync_overnight_benchmarks.py --check
python3 scripts/package_studio_download.py --tag v3.0.13
python3 scripts/build_cloud_preview_313.py --base published-312/PlotPickle-Studio-3.0.12-cloud-install-kit-preview.zip
python3 scripts/verify_preview_313.py --compare-published published-312
```

See [cloud setup](cloud-setup.md) and [release evidence](preview-evidence.json). No real project files or account bindings enter this preview.

Library adds exact PPF revision labels and grouped registered storage locations; a source-only card remains unimported until explicit creator approval.

3.0.13 adds creator-confirmed source-only PPF save/resume and continued registration of separately verified working-copy originals and safe Block append. Native PPF remains immutable; independent creator review and working-copy lock are needed for a bounded Block edit. The render plan can include locked verified audio. No claim of complete film render or independent-account install.

3.0.13 adds the installed Editor Scene Pass reference and offline validator, keeping the existing interface and backend behavior. Audition additional exact sound against the verified picture/voice, obtain one scoped creator decision, then safely resume the approved technical steps. The renderer verifies original PNGs, exact still holds, prior motion and audio; the audition is not the native render or final approval.
