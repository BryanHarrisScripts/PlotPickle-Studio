#!/usr/bin/env bash
set -euo pipefail
expected_sha="$1"
test "$(git rev-parse HEAD)" = "$expected_sha"
tested="$(python3 -c 'import json; print(json.load(open("releases/3.1.51-preview/preview-evidence.json"))["testedSource"])')"
published="$RUNNER_TEMP/published-31150"
mkdir -p "$published"
for asset in PlotPickle-Studio-3.1.50.zip PlotPickle-Studio-3.1.50-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.50-preview.1/$asset" -o "$published/$asset"
done
python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.1.51
args=(--root "$PWD" --published "$published" --approved releases/3.1.51-preview/private-input-digests.json --tested-source "$tested" --stage-report releases/3.1.51-preview/private-stage-report.json)
python3 scripts/build_cloud_preview_31151.py "${args[@]}" --build "$RUNNER_TEMP/rebuilt-31151"
python3 scripts/build_cloud_preview_31151.py "${args[@]}" --verify "$RUNNER_TEMP/rebuilt-31151" --preview-record releases/3.1.51-preview/preview-evidence.json --rebuild >> "$GITHUB_STEP_SUMMARY"
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  fresh="$RUNNER_TEMP/published-31151"; mkdir -p "$fresh"
  for asset in PlotPickle-Studio-3.1.51.zip PlotPickle-Studio-3.1.51-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.51-preview.1/$asset" -o "$fresh/$asset"
  done
  python3 scripts/build_cloud_preview_31151.py "${args[@]}" --verify "$fresh" --preview-record releases/3.1.51-preview/preview-evidence.json >> "$GITHUB_STEP_SUMMARY"
fi
mkdir -p dist/trial
python3 -m zipfile -e "$RUNNER_TEMP/rebuilt-31151/PlotPickle-Studio-3.1.51-cloud-install-kit-preview.zip" dist/trial
cp releases/3.1.51-preview/private-stage-report.json dist/trial/private-stage-report.json
curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.8-preview.1/PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/baseline-318.zip"
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.44-preview.1/PlotPickle-Studio-3.1.44-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/historical-344.zip"
bash scripts/test_release_31151_offline.sh "$PWD" "$PWD/dist/trial" "$RUNNER_TEMP/baseline-318.zip" "$RUNNER_TEMP/historical-344.zip"
node scripts/screenplay-intelligence/build-pdf-inventory.mjs 1a21a338a9dd1c63c613cedc371da614a2ae8ecd skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json --check-current
git diff --exit-code
echo "3.1.51 preview verified. Stable promotion and independent-account installation remain unverified." >> "$GITHUB_STEP_SUMMARY"
