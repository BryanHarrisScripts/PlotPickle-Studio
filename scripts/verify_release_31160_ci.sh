#!/usr/bin/env bash
set -euo pipefail
expected_sha="$1"
test "$(git rev-parse HEAD)" = "$expected_sha"
published="$RUNNER_TEMP/published-31159"
mkdir -p "$published"
for asset in PlotPickle-Studio-3.1.59.zip PlotPickle-Studio-3.1.59-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.59-preview.1/$asset" -o "$published/$asset"
done
phase=$(python3 -c 'import json; print(json.load(open("skills/plotpickle-release-lock/references/release-index.v1.json"))["releases"][-1]["state"])')
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  test "$phase" = LOCKED
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.1.60
else
  [[ "$phase" == TESTED || "$phase" == LOCKED ]]
  python3 skills/plotpickle-release-lock/scripts/release_lock.py validate
fi
python3 scripts/build_cloud_preview_31160.py --root "$PWD" --published "$published" --out "$RUNNER_TEMP/rebuilt-31160" --phase "$phase"
python3 scripts/verify_31160_assets.py --rebuild "$RUNNER_TEMP/rebuilt-31160" >> "$GITHUB_STEP_SUMMARY"
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  fresh="$RUNNER_TEMP/published-31160"; mkdir -p "$fresh"
  for asset in PlotPickle-Studio-3.1.60.zip PlotPickle-Studio-3.1.60-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.60-preview.1/$asset" -o "$fresh/$asset"
  done
  python3 scripts/verify_31160_assets.py "$fresh" >> "$GITHUB_STEP_SUMMARY"
fi
mkdir -p dist/trial
python3 -m zipfile -e "$RUNNER_TEMP/rebuilt-31160/PlotPickle-Studio-3.1.60-cloud-install-kit-preview.zip" dist/trial
cp "$RUNNER_TEMP/rebuilt-31160/private-build-report.json" dist/trial/private-stage-report.json
curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.8-preview.1/PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/baseline-318.zip"
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.44-preview.1/PlotPickle-Studio-3.1.44-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/historical-344.zip"
bash scripts/test_release_31160_offline.sh "$PWD" "$PWD/dist/trial" "$RUNNER_TEMP/baseline-318.zip" "$RUNNER_TEMP/historical-344.zip"
node scripts/screenplay-intelligence/build-pdf-inventory.mjs 1a21a338a9dd1c63c613cedc371da614a2ae8ecd skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json --check-current
git diff --exit-code
echo "3.1.60 private candidate rebuilt and verified; stable promotion and independent-account installation remain unverified." >> "$GITHUB_STEP_SUMMARY"
