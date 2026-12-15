# Private Vela cloud runner

Use private Linux x86_64 with Python 3.11+, FFmpeg/FFprobe, Poppler and about 9 GB free disk on a fresh host. Network use is for retrieving public pinned engine dependencies only. Inference runs inside the private executor, not in a website, remote inference service or the plugin itself.

```shell
python scripts/bootstrap.py --cache /private/vela-cache
python scripts/render.py /private/job/job.json --verify-only
python scripts/render.py /private/job/job.json --cache /private/vela-cache --out-dir /private/output
```

Use a different take number via `--version` for an additional take. The renderer never overwrites the original or an existing output. The 384×224, 24 fps delivered preview comes from 49 locally generated frames at 16 fps; this is for editing/review, not a final quality promise.

Job format: schema `plotpickle.vela-job.v1`; `project` uppercase slug; `revision`; `address` containing `block`, `miniBlock`, `shot`; exact `scene` and `beat` strings from the pinned PDF; `page` is the 1-based PDF index including cover; `screenplay` and `still` file objects with `file` and exact `sha256`; `neighbors` and `references` arrays of the same file objects; `mustShow`, `mustNotShow`, `prompt`, integer `seed`. All inputs sit directly beside the job file. For projects with a PPF, also record project/source identity and native status in the private Truth Card; never infer those from byte hashes. If no required proof is available, stop.

The component URLs and SHA-256 values are in `scripts/deps.json`. The open runtime is [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp). The diffusion preview uses [FastWan2.2](https://huggingface.co/FastVideo/FastWan2.2-TI2V-5B-FullAttn-Diffusers) via the pinned GGUF conversion, [Wan2.2](https://github.com/Wan-Video/Wan2.2) components, and the [TAEW2.2 preview autoencoder](https://github.com/madebyollin/taehv). No model weights, software binaries, or project media are bundled.
