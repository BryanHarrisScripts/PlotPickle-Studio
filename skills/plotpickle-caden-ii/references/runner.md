# Caden II runner

Use an isolated Python 3.12 virtual environment with a writable temporary cache. Install tested dependencies from public repositories (no creative input or user files):
```sh
uv venv .venv
. .venv/bin/activate
uv pip install --no-deps kittenml==0.9.9
uv pip install numpy==2.5.5 soundfile==0.14.0 onnxruntime==1.32.0 huggingface_hub==0.36.2 misaki==0.9.4 num2words regex socksio 'spacy>=3.8,<3.9' transformers==4.56.2 'https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl'
uv pip install --index https://download.pytorch.org/whl/cpu 'torch==2.7.1+cpu'
export HF_HOME="$PWD/hf"
MODEL_DIR="$(HF_HUB_DISABLE_XET=1 python -c 'from huggingface_hub import snapshot_download as s; print(s("KittenML/kitten-tts-2-mini",revision="8e89ae2a718ee4bb893c67d67657e520e6112faf",allow_patterns=["config.json","vocab.json","g2p/**","kitten_tts_2_mini.onnx","voices_en.npz"]))')"
HF_HUB_OFFLINE=1 python -c 'import sys; from kittenml import KittenTTS2Tiny as K; k=K(sys.argv[1],device="cpu",threads=2,weights="int8"); k.generate("This is a public model readiness check.",voice="Iris",language="en")' "$MODEL_DIR"
python scripts/render.py references/synthetic-scene.json --model "$MODEL_DIR" --out Caden-II-test.wav
ffmpeg -nostdin -v error -i Caden-II-test.wav -f null -
```

The actual renderer sets model access offline. Before providing story text, use the warm-up above to fetch the English voice pack, ONNX model and language assets. If any file is missing, warm up again with only synthetic text. Do not run this in a public demo or use private text to provision a model. The process requires cloud execution; a plugin install alone is not a rendering service.

The job is UTF-8 JSON with schema `plotpickle.caden-ii.v1`, a `cast` object mapping roles to distinct English stock voice names, and ordered `cues` with `speaker` and `text`. See [fictional fixture](synthetic-scene.json). Up to 60 cues, totaling up to 6,800 characters. Output is new mono 24-kHz PCM WAV with a third-second pause between cues; a cue receipt reports ranges and voices without echoing private text. Keep model cache and creative job separate; never publish it or the resulting WAV without separate permission.

Engine and model: [KittenTTS](https://github.com/KittenML/KittenTTS), [KittenTTS 2 Mini](https://huggingface.co/KittenML/kitten-tts-2-mini), model and stock voice packs Apache-2.0. No model weights or proprietary voice samples are bundled.
