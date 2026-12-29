#!/usr/bin/env bash
set -euo pipefail
expected_sha="$1"
test "$(git rev-parse HEAD)" = "$expected_sha"
echo "Testing exact preview commit $(git rev-parse HEAD)" >> "$GITHUB_STEP_SUMMARY"
python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
python3 skills/plotpickle-release-lock/scripts/release_lock.py check --version 3.1.10
python3 scripts/sync_overnight_benchmarks.py --check
python3 scripts/sync_cinematic_look_recipes.py --check
python3 scripts/sync_design_refinement_262.py --check
python3 scripts/sync_evening_benchmark_learning.py --check
python3 scripts/test_draft_audit.py
python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
python3 scripts/test_screenplay_bands.py
node --test web-components/native-studio/*.test.mjs scripts/test_first_ten_pages_candidate.mjs scripts/test_pitch_readiness_candidate.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs scripts/test_craft_245_246_249.mjs scripts/test_sound_252_candidate.mjs
published="$RUNNER_TEMP/published-3190"
mkdir -p "$published"
for asset in PlotPickle-Studio-3.1.9.zip PlotPickle-Studio-3.1.9-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.9-preview.1/$asset" -o "$published/$asset"
done
python3 scripts/build_cloud_preview_31100.py --published "$published"
python3 scripts/verify_preview_31100.py --rebuild --compare-published "$published" --report dist/release-sync.json >> "$GITHUB_STEP_SUMMARY"
python3 -m zipfile -e dist/PlotPickle-Studio-3.1.10-cloud-install-kit-preview.zip "$RUNNER_TEMP/trial"
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
(cd "$RUNNER_TEMP/trial" && node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs source-only-candidate.test.mjs test_studio_still_render_candidate.mjs test_scene_pass_candidate.mjs story-design.test.mjs private-export-host.test.mjs continue-film.test.mjs history-checkpoint.test.mjs && python3 test_join_film_segments.py)
node --test scripts/screenplay-intelligence/*.test.mjs
node scripts/screenplay-intelligence/build-pdf-inventory.mjs 1a21a338a9dd1c63c613cedc371da614a2ae8ecd skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json --check-current
(cd "$RUNNER_TEMP/trial" && node --input-type=module -e "import i from \"./runtime/educational-screenplay-inventory.mjs\";if(i.count!==340||i.files.length!==340)throw Error(\"invalid catalogue\")")
PLOTPICKLE_STORAGE_KIT="$RUNNER_TEMP/trial" node --test scripts/fixtures/storage-317/storage-host.test.mjs
python3 scripts/fixtures/storage-317/test_archive_checkpoint.py
mkdir -p dist/trial
cp -R "$RUNNER_TEMP/trial/." dist/trial/
node scripts/test_study_31100.mjs
# Design-refinement regression specifically compares against the pre-#262 3.1.8 baseline.
curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.8-preview.1/PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/baseline-318.zip"
echo "ba77c7ad82ae480fba5c3530ff4e7b8ff3f2c9982f3d10b26733c1243130993a  $RUNNER_TEMP/baseline-318.zip" | sha256sum -c -
python3 -m zipfile -e "$RUNNER_TEMP/baseline-318.zip" dist/baseline
node --test scripts/test_production_craft_264.mjs scripts/test_cinematic_look_267.mjs scripts/test_design_refinement_262.mjs scripts/test_audience_discovery_261.mjs scripts/test_combined_253_261_262.mjs scripts/test_film_response_271.mjs scripts/test_evening_benchmark_273.mjs
git diff --exit-code
echo "3.1.10 preview verified. Stable promotion and independent-account installation are unverified." >> "$GITHUB_STEP_SUMMARY"
