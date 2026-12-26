# PlotPickle Studio 3.0.10 hosted Studio and developer preview

Learn > Overnight screenplay benchmarks includes the original teaching reports for 32 distinct studied screenplay drafts from December 25 and 26. These are familiar-reader craft observations, not commercial ratings, model training or a comparative model test. Elara's new-story workflow selects relevant lenses while preserving writer control; continuing an existing story does not restart the premise interview.

The previous 3.0.9 release stays unchanged. The two 3.0.10 ZIPs serve different purposes: the portable package connects to an existing compatible OAuth installation; the separate cloud kit requires a new personal Site and Plugin Creator setup. Independent-account installation is not verified; stable public 3.0.0 remains separate.

## Reproduce the developer preview

Download the four original 3.0.9 preview assets into a separate published-309 folder. Run:

```sh
python3 scripts/sync_overnight_benchmarks.py --check
python3 scripts/package_studio_download.py --tag v3.0.10
python3 scripts/build_cloud_preview_310.py --base published-309/PlotPickle-Studio-3.0.9-cloud-install-kit-preview.zip
python3 scripts/verify_preview_310.py --compare-published published-309
```

See [cloud setup](cloud-setup.md) and [release evidence](preview-evidence.json). No real project files or account bindings enter this preview.

Library adds exact PPF revision labels and grouped registered storage locations; a source-only card remains unimported until explicit creator approval.
