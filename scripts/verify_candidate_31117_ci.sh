#!/usr/bin/env bash
set -euo pipefail
expected_sha="$1"
test "$(git rev-parse HEAD)" = "$expected_sha"
published="$RUNNER_TEMP/published-31115"
mkdir -p "$published"
for asset in PlotPickle-Studio-3.1.15.zip PlotPickle-Studio-3.1.15-cloud-install-kit-preview.zip SHA256SUMS.txt SHA256SUMS-cloud-install-kit-preview.txt; do
  curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.15-preview.1/$asset" -o "$published/$asset"
done
python3 skills/plotpickle-release-lock/scripts/release_lock.py validate
git diff --exit-code 735a1791f178fe8df803b2a3be47b6180215aecb HEAD -- releases/3.1.16-preview skills/plotpickle-release-lock/references/release-index.v1.json scripts/build_cloud_preview_31116.py web-components/native-studio/knowledge-data.mjs web-components/native-studio/knowledge-retrieval.mjs
python3 scripts/build_cloud_preview_31117.py --root "$PWD" --published "$published" --approved releases/3.1.17-preview/approved-inputs.json --stage dist/trial
python3 - <<'PY'
import json
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
expected=json.loads(Path('releases/3.1.17-preview/stage-evidence.json').read_bytes())
observed=json.loads(Path('dist/trial/private-stage-report.json').read_bytes())
# Exact file hashes are portable across compression library versions.
assert expected.pop('candidateAssets').keys()==observed.pop('candidateAssets').keys()
assert expected==observed and observed['candidateOnly']
for p in Path('dist/trial-candidate').glob('*.zip'):
    with ZipFile(p) as z:
        assert z.testzip() is None
        digest=sha256(''.join(sha256(z.read(n)).hexdigest()+'  '+n+'\n' for n in sorted(z.namelist())).encode()).hexdigest()
        assert digest==json.loads(Path('releases/3.1.17-preview/candidate-members.json').read_bytes())[p.name]
PY
curl --fail --location --silent --show-error --retry 3 "https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.1.8-preview.1/PlotPickle-Studio-3.1.8-cloud-install-kit-preview.zip" -o "$RUNNER_TEMP/baseline-318.zip"
if ! command -v ffmpeg >/dev/null; then sudo apt-get update -qq && sudo apt-get install -y --no-install-recommends ffmpeg; fi
bash scripts/test_release_31117_offline.sh "$PWD" "$PWD/dist/trial" "$RUNNER_TEMP/baseline-318.zip"
node scripts/screenplay-intelligence/build-pdf-inventory.mjs 1a21a338a9dd1c63c613cedc371da614a2ae8ecd skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json --check-current
git diff --exit-code
echo '3.1.17 candidate checks only. Release blocked pending approval.' >> "$GITHUB_STEP_SUMMARY"
