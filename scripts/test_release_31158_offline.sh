#!/usr/bin/env bash
# Private, offline candidate test suite. Does not install, publish or mutate projects.
# Usage: verify_release_31158_ci.sh REPO_ROOT STAGED_KIT VERIFIED_318_BASELINE_ZIP
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$1" && pwd)"; trial="$(cd "$2" && pwd)"; legacy="$3"; openingbase="$4"
cd "$root"
export PYTHONDONTWRITEBYTECODE=1
test -f "$trial/private-stage-report.json"
test -f "$legacy"
printf '%s  %s\n' 'ba77c7ad82ae480fba5c3530ff4e7b8ff3f2c9982f3d10b26733c1243130993a' "$legacy" | sha256sum -c -
test "$trial" = "$root/dist/trial" # existing source fixtures expect this path
test ! -e "$root/dist/baseline"
python3 -m zipfile -e "$legacy" "$root/dist/baseline"
python3 skills/plotpickle-release-lock/scripts/test_release_lock.py
python3 scripts/sync_overnight_benchmarks.py --check
python3 scripts/sync_cinematic_look_recipes.py --check
python3 scripts/sync_design_refinement_262.py --check
python3 scripts/sync_evening_benchmark_learning.py --check
python3 scripts/sync_overnight_benchmark_68_learning.py --check
python3 scripts/sync_long_monologue_287.py --check
node --test scripts/test_long_monologue_287.mjs scripts/test_overnight_benchmark_68_learning.mjs scripts/test_overnight_benchmark_20261229.mjs scripts/test_overnight_benchmark_20261230.mjs scripts/test_character_dynamics_282.mjs scripts/test_second_viewing_286.mjs
python scripts/sync_character_dynamics_282.py --check
python scripts/sync_second_viewing_286.py --check
python scripts/sync_composition_practice.py --check
python skills/plotpickle-creative/scripts/test-second-viewing-check.py
python3 scripts/sync_industry_277_278.py --check
python3 scripts/sync_editorial_illustration_labs.py --check
python3 scripts/test_industry_277_278.py
python3 skills/plotpickle-story-flow/scripts/test-short-form-preflight.py
python3 skills/plotpickle-story-flow/scripts/test-story-flow.py
python3 skills/plotpickle-creative/scripts/test-embedded-curriculum.py
python3 scripts/test_draft_audit.py
python3 skills/read-plotpickle-project/scripts/test-integrity-checkpoints.py
python3 skills/plotpickle-fal-production/scripts/test-recovery-advice.py
python3 scripts/test_screenplay_bands.py
node --test web-components/native-studio/*.test.mjs scripts/test_first_ten_pages_candidate.mjs scripts/test_pitch_readiness_candidate.mjs scripts/test_cinematic_craft_candidate.mjs scripts/test_motion_revision_candidate.mjs scripts/test_screenplay_craft_calibration.mjs scripts/test_craft_245_246_249.mjs scripts/test_sound_252_candidate.mjs
( cd "$trial"; PLOTPICKLE_SCENE_PASS_KIT="$trial" node --test clean-worker.test.mjs learn.test.mjs intake.test.mjs library-catalog.test.mjs source-only-candidate.test.mjs test_studio_still_render_candidate.mjs test_scene_pass_candidate.mjs story-design.test.mjs private-export-host.test.mjs continue-film.test.mjs history-checkpoint.test.mjs; python3 test_join_film_segments.py )
PLOTPICKLE_STORAGE_KIT="$trial" node --test scripts/fixtures/storage-317/storage-host.test.mjs
python3 scripts/fixtures/storage-317/test_archive_checkpoint.py
node --test scripts/screenplay-intelligence/*.test.mjs
node --test scripts/test_production_craft_264.mjs scripts/test_cinematic_look_267.mjs scripts/test_design_refinement_262.mjs scripts/test_audience_discovery_261.mjs scripts/test_combined_253_261_262.mjs scripts/test_film_response_271.mjs scripts/test_evening_benchmark_273.mjs
PLOTPICKLE_QA_31158="$trial" node --test "$HERE/test_host_31158.mjs"
node --test scripts/fixtures/separate-production-251/durable-batch-ci.test.mjs
node "$HERE/test_library_display_host_31117.mjs" "$trial"
echo "Offline candidate tests complete; separate signed-in/native device acceptance and production deployment remains unverified."

PP252_RUNTIME="$trial/runtime" node --test "$HERE/test_sound_252_host.mjs"

PLOTPICKLE_QA_ROOT="$trial" node --test "$HERE/test_new_story_intake_host.mjs"
python3 scripts/sync_dramatic_inference_317.py --check
python3 scripts/sync_dramatic_inference_graph_317.py --check

python3 scripts/sync_optical_editorial_308309.py --check
python3 scripts/sync_optical_editorial_graph_308309.py --check

# Separate original fictional approved source; no fixture content packaged as production.
mkdir -p "$root/dist/qa251-proof"
ln -s "$trial/runtime" "$root/dist/qa251-proof/engine335"
node scripts/fixtures/separate-production-251/build-qa251-fixture.mjs "$root/dist/qa251-proof/qa251-fixture.mjs"
printf '%s  %s\n' 'b9474ed06448f96a21f396d88c3c08297fa1d2db8fc65fe6be9720b75075533a' "$openingbase" | sha256sum -c -
test ! -e "$root/dist/qa251-baseline"
python3 -m zipfile -e "$openingbase" "$root/dist/qa251-baseline"
ln -s "$root/dist/qa251-baseline/runtime" "$root/dist/qa251-baseline/engine335"
PP347_SYNTHETIC_RUNTIME="$root/dist/qa251-proof" PP251_BASELINE_RUNTIME="$root/dist/qa251-baseline" node --test scripts/fixtures/separate-production-251/production-source.test.mjs
PLOTPICKLE_251_ENGINE="$trial/runtime/studio.mjs" node --test scripts/fixtures/separate-production-251/adapter.test.mjs scripts/fixtures/separate-production-251/qa-host.test.mjs

python3 scripts/fixtures/separate-production-251/test_capacity_join_pts.py
ln -s "$trial/runtime" "$root/dist/qa251-proof/runtime"
PP350_CAPACITY_RUNTIME="$root/dist/qa251-proof" PP350_CAPACITY_REPO="$root" PP350_CAPACITY_OUTPUT="$root/dist/qa251-capacity" node scripts/fixtures/separate-production-251/separate-capacity.test.mjs

# Original fictional testsrc (not a creator picture), exact 24fps video and segment-boundary audio.
ffmpeg -v error -f lavfi -i 'testsrc2=size=960x540:rate=24' -frames:v 120 -c:v libx264 -crf 18 -pix_fmt yuv420p -an -movflags +faststart -threads 1 "$root/dist/qa251-proof/fictional-motion.mp4"
ffmpeg -v error -f lavfi -i 'testsrc2=size=640x360:rate=24' -frames:v 384 -c:v libx264 -crf 18 -pix_fmt yuv420p -an -movflags +faststart -threads 1 "$root/dist/qa251-proof/fictional-motion-straddle.mp4"
PP351_MOTION_RUNTIME="$root/dist/qa251-proof" PP351_MOTION_SNAPSHOT="$root/dist/qa251-capacity/private-audio-master-state.json" PP351_MOTION_FILE="$root/dist/qa251-proof/fictional-motion.mp4" PP351_MOTION_STRADDLE="$root/dist/qa251-proof/fictional-motion-straddle.mp4" PP351_STRADDLE_PLAN="$root/dist/qa251-proof/fictional-short-straddle-plan.json" node --test scripts/fixtures/separate-production-251/separate-motion-candidate.test.mjs
PP351_MOTION_RUNTIME="$root/dist/qa251-proof" PP351_MOTION_REPO="$root" PP351_FICTIONAL_ORIGINALS="$root/dist/qa251-capacity" python3 scripts/fixtures/separate-production-251/render-motion-straddle.py
PP351_MOTION_RUNTIME="$root/dist/qa251-proof" PP351_MOTION_RENDER_PROOF="$root/dist/qa251-proof" node --test scripts/fixtures/separate-production-251/motion-segment-attach.test.mjs

PP350_CAPACITY_RUNTIME="$root/dist/qa251-proof" PP350_CAPACITY_REPO="$root" PP350_CAPACITY_OUTPUT="$root/dist/qa251-audio" node scripts/fixtures/separate-production-251/build-audio-fixture.mjs
PP352_RUNTIME="$root/dist/qa251-proof" PP352_SNAPSHOT="$root/dist/qa251-audio/small-baseline.json" node --test scripts/fixtures/separate-production-251/separate-audio-scope.test.mjs
