# Caden cloud runner

Runs in private Linux cloud compute with Python 3.12, CPU PyTorch 2.8.0, FFmpeg and FFprobe (libx264 and AAC), and the pinned libraries in `../scripts/requirements.txt`. No hosting service or paid voice API is part of the package. In a fresh host, install only in an isolated cloud environment and do not attach creative sources until the dependency preflight succeeds.

Public dependencies, pinned to the approved VelvetVoice Small engine/settings:

- [Source archive, Apache 2.0](https://github.com/ysharma3501/VelvetVoice/archive/905dd332fc006fda2038a0de3d95ffe12a994f2d.tar.gz), SHA-256 `4538feef3f18eaa966fe8906077bbcd3eec5e389f40f4b89e1d867694749986a`. Verify before extracting into an isolated cache. From a verified cache, use the root containing the `velvet_tts` directory as `--engine`.
- [Small checkpoint, CC BY 4.0](https://huggingface.co/YatharthS/VelvetVoice/resolve/6f00ac82c9e6035f69c069e7031ad3013116f39a/velvet_small.pt), SHA-256 `3c78da91e0905255b636d37ebad48955c543c8d163fd673e9404294e344c209c`. Do not use substitute checkpoints.
- The neutral reference included beside the runner is synthesized from the stock Kyutai voice used for Caden. It replaces the audition reference containing a screenplay line. Do not bundle or fetch that private audition. Same engine and voice source does not mean identical takes.

Download only these public dependencies and the required packages; do not send private content with downloads. Keep inference offline. If the cloud host can't provision the pinned dependencies without fees, stop and report.

## Job

In a private job directory put the verified stills and a UTF-8 JSON file with `{"schema":"plotpickle.caden-job.v1","shots":[{"image":"shot01.png","sha256":"<hex SHA-256 of these original bytes>","text":"A short cue.","duration":3}]}`. List shots in storyboard order; 1–25 shots, relative PNG/JPEG/WebP paths with no symlinks, up to 220 characters per cue, duration 1–12 seconds in whole 24 fps frames. Empty narration makes an individual still silent, but at least one cue must be spoken. Shorten a cue or lengthen its shot if needed; never truncate narration. Keep individual file limits enforced by the runner.

`python /path/to/skill/scripts/render.py /private/job/job.json --engine /verified/source --bundle /verified/velvet_small.pt --out /private/job/caden-rough-cut.mp4`

The renderer verifies actual image hashes, reference and checkpoint digests, frame count and clean full decode. Check speech and order against the selected source before returning a private file. Do not claim project ownership merely from the image hashes.

Public-playback credits: Synthetic narration using [VelvetVoice by Yatharth Sharma](https://huggingface.co/YatharthS/VelvetVoice), with a synthetic reference adapted from [Alba MacKenna/Kyutai](https://huggingface.co/kyutai/tts-voices#alba-mackenna). The model weights and voice material are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No claim of personal performance or endorsement.
