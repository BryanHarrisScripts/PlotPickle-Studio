#!/usr/bin/env bash
set -euo pipefail
version=$(python3 -c 'import json; print(json.load(open("plugin.json"))["version"])')
tag="v$version"
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  tag="$GITHUB_REF_NAME"
fi
if [[ "$version" == "3.1.60" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.60-preview.1" ]]; }; then
  bash scripts/verify_release_31160_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.59" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.59-preview.1" ]]; }; then
  bash scripts/verify_release_31159_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.58" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.58-preview.1" ]]; }; then
  bash scripts/verify_release_31158_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.57" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.57-preview.1" ]]; }; then
  bash scripts/verify_release_31157_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.56" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.56-preview.1" ]]; }; then
  bash scripts/verify_release_31156_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.55" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.55-preview.1" ]]; }; then
  bash scripts/verify_release_31155_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.54" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.54-preview.1" ]]; }; then
  bash scripts/verify_release_31154_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.53" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.53-preview.1" ]]; }; then
  bash scripts/verify_release_31153_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.52" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.52-preview.1" ]]; }; then
  bash scripts/verify_release_31152_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.51" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.51-preview.1" ]]; }; then
  bash scripts/verify_release_31151_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.50" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.50-preview.1" ]]; }; then
  bash scripts/verify_release_31150_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.49" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.49-preview.1" ]]; }; then
  bash scripts/verify_release_31149_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.48" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.48-preview.1" ]]; }; then
  bash scripts/verify_release_31148_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.47" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.47-preview.1" ]]; }; then
  bash scripts/verify_release_31147_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.46" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.46-preview.1" ]]; }; then
  bash scripts/verify_release_31146_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.45" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.45-preview.1" ]]; }; then
  bash scripts/verify_release_31145_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.44" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.44-preview.1" ]]; }; then
  bash scripts/verify_release_31144_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.43" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.43-preview.1" ]]; }; then
  bash scripts/verify_release_31143_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.42" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.42-preview.1" ]]; }; then
  bash scripts/verify_release_31142_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.41" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.41-preview.1" ]]; }; then
  bash scripts/verify_release_31141_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.40" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.40-preview.1" ]]; }; then
  bash scripts/verify_release_31140_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.39" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.39-preview.1" ]]; }; then
  bash scripts/verify_release_31139_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.38" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.38-preview.1" ]]; }; then
  bash scripts/verify_release_31138_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.37" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.37-preview.1" ]]; }; then
  bash scripts/verify_release_31137_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.36" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.36-preview.1" ]]; }; then
  bash scripts/verify_release_31136_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.35" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.35-preview.1" ]]; }; then
  bash scripts/verify_release_31135_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.34" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.34-preview.1" ]]; }; then
  bash scripts/verify_release_31134_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.33" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.33-preview.1" ]]; }; then
  bash scripts/verify_release_31133_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.32" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.32-preview.1" ]]; }; then
  bash scripts/verify_release_31132_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.31" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.31-preview.1" ]]; }; then
  bash scripts/verify_release_31131_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.30" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.30-preview.1" ]]; }; then
  bash scripts/verify_release_31130_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.29" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.29-preview.1" ]]; }; then
  bash scripts/verify_release_31129_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.28" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.28-preview.1" ]]; }; then
  bash scripts/verify_release_31128_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.27" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.27-preview.1" ]]; }; then
  bash scripts/verify_release_31127_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.26" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.26-preview.1" ]]; }; then
  bash scripts/verify_release_31126_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.25" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.25-preview.1" ]]; }; then
  bash scripts/verify_release_31125_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.24" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.24-preview.1" ]]; }; then
  bash scripts/verify_release_31124_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.23" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.23-preview.1" ]]; }; then
  bash scripts/verify_release_31123_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.22" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.22-preview.1" ]]; }; then
  bash scripts/verify_release_31122_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.21" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.21-preview.1" ]]; }; then
  bash scripts/verify_release_31121_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.20" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.20-preview.1" ]]; }; then
  bash scripts/verify_release_31120_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.19" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.19-preview.1" ]]; }; then
  bash scripts/verify_release_31119_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.18" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.18-preview.1" ]]; }; then
  bash scripts/verify_release_31118_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.17" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.17-preview.1" ]]; }; then
  bash scripts/verify_release_31117_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.16" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.16-preview.1" ]]; }; then
  bash scripts/verify_release_31116_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.15" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.15-preview.1" ]]; }; then
  bash scripts/verify_release_31115_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.14" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.14-preview.1" ]]; }; then
  bash scripts/verify_release_31114_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.13" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.13-preview.1" ]]; }; then
  bash scripts/verify_release_31113_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.12" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.12-preview.1" ]]; }; then
  bash scripts/verify_release_31112_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.11" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.11-preview.1" ]]; }; then
  bash scripts/verify_release_31111_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.10" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.10-preview.1" ]]; }; then
  bash scripts/verify_release_31100_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.9" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.9-preview.1" ]]; }; then
  bash scripts/verify_release_3190_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.8" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.8-preview.1" ]]; }; then
  bash scripts/verify_release_3180_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.7" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.7-preview.1" ]]; }; then
  bash scripts/verify_release_3170_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.6" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.6-preview.1" ]]; }; then
  bash scripts/verify_release_3160_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.5" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.5-preview.1" ]]; }; then
  bash scripts/verify_release_3150_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.4" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.4-preview.1" ]]; }; then
  bash scripts/verify_release_3140_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.3" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.3-preview.1" ]]; }; then
  bash scripts/verify_release_3130_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.2" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.2-preview.1" ]]; }; then
  bash scripts/verify_release_3120_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.1" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.1-preview.1" ]]; }; then
  bash scripts/verify_release_3110_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.1.0" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.1.0-preview.1" ]]; }; then
  bash scripts/verify_release_3100_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.0.18" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.18-preview.1" ]]; }; then
  bash scripts/verify_release_318_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.0.17" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.17-preview.1" ]]; }; then
  bash scripts/verify_release_317_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.0.16" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.16-preview.1" ]]; }; then
  bash scripts/verify_release_316_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.0.15" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.15-preview.1" ]]; }; then
  bash scripts/verify_release_315_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.0.14" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.14-preview.1" ]]; }; then
  bash scripts/verify_release_314_ci.sh "$EXPECTED_RELEASE_SHA"
elif [[ "$version" == "3.0.13" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.13-preview.1" ]]; }; then
  test "$(git rev-parse HEAD)" = "$EXPECTED_RELEASE_SHA"
  echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
  python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.13
  python3 scripts/sync_overnight_benchmarks.py --check
  python3 scripts/test_draft_audit.py
  python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
  python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
  python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
  python3 scripts/test_screenplay_bands.py
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs
  published="$RUNNER_TEMP/published-312"
  mkdir -p "$published"
  for asset in PlotPickle-Studio-3.0.12.zip PlotPickle-Studio-3.0.12-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.12-preview.1/$asset" -o "$published/$asset"
  done
  python3 scripts/package_studio_download.py --tag v3.0.13
  python3 scripts/build_cloud_preview_313.py --base "$published/PlotPickle-Studio-3.0.12-cloud-install-kit-preview.zip"
  python3 scripts/verify_preview_313.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.13-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs source-only-candidate.test.mjs test_studio_still_render_candidate.mjs test_scene_pass_candidate.mjs)
  git diff --exit-code
  echo "3.0.13 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.12" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.12-preview.1" ]]; }; then
  test "$(git rev-parse HEAD)" = "$EXPECTED_RELEASE_SHA"
  echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
  python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.12
  python3 scripts/sync_overnight_benchmarks.py --check
  python3 scripts/test_draft_audit.py
  python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
  python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
  python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
  python3 scripts/test_screenplay_bands.py
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs
  published="$RUNNER_TEMP/published-311"
  mkdir -p "$published"
  for asset in PlotPickle-Studio-3.0.11.zip PlotPickle-Studio-3.0.11-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.11-preview.1/$asset" -o "$published/$asset"
  done
  python3 scripts/package_studio_download.py --tag v3.0.12
  python3 scripts/build_cloud_preview_312.py --base "$published/PlotPickle-Studio-3.0.11-cloud-install-kit-preview.zip"
  python3 scripts/verify_preview_312.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.12-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs source-only-candidate.test.mjs)
  git diff --exit-code
  echo "3.0.12 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.11" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.11-preview.1" ]]; }; then
  test "$(git rev-parse HEAD)" = "$EXPECTED_RELEASE_SHA"
  echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
  python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.11
  python3 scripts/sync_overnight_benchmarks.py --check
  python3 scripts/test_draft_audit.py
  python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
  python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
  python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
  python3 scripts/test_screenplay_bands.py
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs
  published="$RUNNER_TEMP/published-310"
  mkdir -p "$published"
  for asset in PlotPickle-Studio-3.0.10.zip PlotPickle-Studio-3.0.10-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.10-preview.1/$asset" -o "$published/$asset"
  done
  python3 scripts/package_studio_download.py --tag v3.0.11
  python3 scripts/build_cloud_preview_311.py --base "$published/PlotPickle-Studio-3.0.10-cloud-install-kit-preview.zip"
  python3 scripts/verify_preview_311.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.11-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs source-only-candidate.test.mjs)
  git diff --exit-code
  echo "3.0.11 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.10" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.10-preview.1" ]]; }; then
  test "$(git rev-parse HEAD)" = "$EXPECTED_RELEASE_SHA"
  echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
  python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.10
  python3 scripts/sync_overnight_benchmarks.py --check
  python3 scripts/test_draft_audit.py
  python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
  python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
  python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
  python3 scripts/test_screenplay_bands.py
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs
  published="$RUNNER_TEMP/published-309"
  mkdir -p "$published"
  for asset in PlotPickle-Studio-3.0.9.zip PlotPickle-Studio-3.0.9-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.9-preview.1/$asset" -o "$published/$asset"
  done
  python3 scripts/package_studio_download.py --tag v3.0.10
  python3 scripts/build_cloud_preview_310.py --base "$published/PlotPickle-Studio-3.0.9-cloud-install-kit-preview.zip"
  python3 scripts/verify_preview_310.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.10-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs)
  git diff --exit-code
  echo "3.0.10 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.9" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.9-preview.1" ]]; }; then
  test "$(git rev-parse HEAD)" = "$EXPECTED_RELEASE_SHA"
  echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
  python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.9
  python3 scripts/sync_overnight_benchmarks.py --check
  python3 scripts/test_draft_audit.py
  python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
  python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
  python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
  python3 scripts/test_screenplay_bands.py
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs
  published="$RUNNER_TEMP/published-308"
  mkdir -p "$published"
  for asset in PlotPickle-Studio-3.0.8.zip PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.8-preview.1/$asset" -o "$published/$asset"
  done
  python3 scripts/package_studio_download.py --tag v3.0.9
  python3 scripts/build_cloud_preview_309.py --base "$published/PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip"
  python3 scripts/verify_preview_309.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.9-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs)
  git diff --exit-code
  echo "3.0.9 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.8" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.8-preview.1" ]]; }; then
  test "$(git rev-parse HEAD)" = "$EXPECTED_RELEASE_SHA"
  echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
  python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
  python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.0.8
  python3 scripts/test_preview_308.py
  python3 scripts/test_draft_audit.py
  python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
  python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
  python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
  python3 scripts/test_screenplay_bands.py
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs
  published="$RUNNER_TEMP/published-307"
  mkdir -p "$published"
  for asset in PlotPickle-Studio-3.0.7.zip PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.7-preview.1/$asset" -o "$published/$asset"
  done
  python3 scripts/package_studio_download.py --tag v3.0.8
  python3 scripts/build_cloud_preview_308.py --base "$published/PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip"
  python3 scripts/verify_preview_308.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.8-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs)
  git diff --exit-code
  echo "3.0.8 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.7" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.7-preview.1" ]]; }; then
  python3 scripts/package_studio_download.py --tag "v$version"
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/PlotPickle-Studio-3.0.1-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/clean-base.zip"
  python3 scripts/build_cloud_preview_307.py --base "$RUNNER_TEMP/clean-base.zip"
  if [[ "$GITHUB_EVENT_NAME" == pull_request ]]; then
    # Keep both distribution hashes immutable. PR builds include only
    # source maintenance and have their own independent byte pins.
    published="$RUNNER_TEMP/published-307"
    mkdir -p "$published"
    for asset in PlotPickle-Studio-3.0.7.zip PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
      curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.7-preview.1/$asset" -o "$published/$asset"
    done
    python3 scripts/verify_preview_307.py --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  else
    python3 scripts/verify_preview_307.py --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  fi
  node --test web-components/native-studio/*.test.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.7-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs)
  echo "Preview only. Independent-account installation and stable coordination remain unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.6" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.6-preview.1" ]]; }; then
  python3 scripts/package_studio_download.py --tag "v$version"
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/PlotPickle-Studio-3.0.1-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/clean-base.zip"
  python3 scripts/build_cloud_preview_306.py --base "$RUNNER_TEMP/clean-base.zip"
  python3 scripts/verify_preview_306.py --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  node --test web-components/native-studio/*.test.mjs
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.6-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs)
  echo "Preview only. Independent-account installation and stable coordination remain unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.5" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.5-preview.1" ]]; }; then
  python3 scripts/package_studio_download.py --tag "v$version"
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/PlotPickle-Studio-3.0.1-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/clean-base.zip"
  python3 scripts/build_cloud_preview.py --base "$RUNNER_TEMP/clean-base.zip"
  python3 scripts/verify_preview_305.py --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  node --test web-components/native-studio/*.test.mjs
  python3 -m zipfile -e dist/PlotPickle-Studio-3.0.5-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
  (cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs)
  echo "Preview only. Independent-account installation and stable coordination remain unverified." >> "$GITHUB_STEP_SUMMARY"
elif [[ "$version" == "3.0.1" ]] && { [[ "$GITHUB_EVENT_NAME" == pull_request ]] || [[ "$GITHUB_REF_TYPE" == tag && "$GITHUB_REF_NAME" == "v3.0.1-preview.1" ]]; } && [[ -f releases/3.0.1-preview/preview-evidence.json ]]; then
  python3 scripts/package_studio_download.py --tag "v$version"
  mkdir -p dist/preview
  for file in PlotPickle-Studio-3.0.1-cloud-install-kit-preview.zip SHA256SUMS-cloud-install-kit-preview.txt; do
    curl --fail --location --silent --show-error --retry 3 "https://raw.githubusercontent.com/BryanHarrisScripts/PlotPickle-Studio/388c34a7483b5ee62405969b09a47fc9b1a0e10d/releases/$file" -o "dist/preview/$file"
  done
  python3 scripts/verify_owner_preview.py --artifacts dist --cloud-artifacts dist/preview --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
  echo "Developer preview passed. Stable release is explicitly BLOCKED, not verified." >> "$GITHUB_STEP_SUMMARY"
else
  python3 scripts/package_studio_download.py --tag "$tag"
  python3 scripts/verify_release_sync.py --version "$version" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
fi
