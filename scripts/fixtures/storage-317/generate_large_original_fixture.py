"""Deterministic, entirely fictional QA media. Never use in a real project.

Writes only to a new caller-selected scratch directory; the files are not release
assets. 113 different 1280x720 valid RGB PNGs (~2.64 MiB each), 38 different PCM
WAVs, one source-only PPF and exact 24-fps placement plan. No provider or spend.
"""
import argparse
import hashlib
import json
import random
import struct
import wave
import zlib
from pathlib import Path


def sha(data):
    return hashlib.sha256(data).hexdigest()


def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)


def png_fixture(index, width=1280, height=720):
    rng = random.Random(318000 + index)
    pixels = b''.join(b'\0' + rng.randbytes(width * 3) for _ in range(height))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(pixels, 1)) + chunk(b'IEND', b''))


def wave_fixture(path, index, frames):
    samples = frames * 2000  # 48000 Hz / 24 fps
    # A low-amplitude QA impulse distinguishes bytes; this is not creative sound.
    pcm = bytearray(samples * 2)
    struct.pack_into('<h', pcm, min(index * 2, len(pcm) - 2), 1 + index)
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(48000)
        f.writeframes(pcm)
    with wave.open(str(path), 'rb') as f:
        assert f.getnframes() == samples and f.readframes(samples) == pcm
    return path.read_bytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    args = parser.parse_args()
    out = args.directory.resolve()
    out.mkdir(parents=True, exist_ok=False)
    passages = [{'id': f'qa-p-{b}-{m}', 'type': 'action', 'text': 'A fictional QA signal changes.',
                 'blockNumber': b, 'miniBlockNumber': m}
                for b in range(1, 3) for m in range(1, 5)]
    source = json.dumps({'id': 'fictional-large-original-318', 'title': 'Fictional Large Originals QA',
                         'revision': 0, 'assetRegistry': {'assets': [], 'extensions': {}},
                         'sourceEvidence': {'screenplay': {'passages': passages}}}, separators=(',', ':')).encode()
    (out / 'source.ppf').write_bytes(source)
    images, audio = [], []
    position = 0
    for i in range(113):
        block, mini, shot = i // 100 + 1, (i % 100) // 25 + 1, i % 25 + 1
        frames = 112 if i < 57 else 111
        data = png_fixture(i + 1)
        file = f'qa-{i+1:03}.png'
        (out / file).write_bytes(data)
        images.append({'file': file, 'engineShot': i+1, 'startFrame': position, 'durationFrames': frames,
            'row': {'block': block, 'miniBlock': mini, 'shot': shot,
                    'passageIds': [f'qa-p-{block}-{mini}'], 'sha256': sha(data), 'bytes': len(data),
                    'mime': 'image/png', 'label': f'Fictional QA shot {i+1}'}})
        position += frames
    for i in range(38):
        anchor = images[min(i * 3, len(images)-1)]
        lane = 'dialogue' if i < 25 else 'ambience' if i < 35 else 'foley'
        frames = min(anchor['durationFrames'], 72 + i % 25)
        file = f'qa-audio-{i+1:03}.wav'
        data = wave_fixture(out / file, i+1, frames)
        audio.append({'file': file, 'engineShot': anchor['engineShot'], 'lane': lane,
                      'startFrame': anchor['startFrame'], 'durationFrames': frames,
                      'sha256': sha(data), 'bytes': len(data), 'mime': 'audio/wav'})
    assert position == 12600 and len({x['row']['sha256'] for x in images}) == 113
    assert min(x['row']['bytes'] for x in images) > 2 * 1024 * 1024
    assert len({x['sha256'] for x in audio}) == 38
    plan = {'syntheticOnly': True, 'fps': 24, 'sampleRate': 48000, 'totalFrames': position,
            'pin': {'projectId': 'fictional-large-original-318', 'sourceRevision': 0, 'ppfSha256': sha(source)},
            'images': images, 'audio': audio}
    (out / 'plan.json').write_text(json.dumps(plan, indent=2) + '\n', encoding='utf8')
    print(json.dumps({'directory': str(out), 'distinctImages': len(images), 'distinctAudio': len(audio),
                      'pictureBytes': sum(x['row']['bytes'] for x in images), 'totalFrames': position,
                      'planSha256': sha((out / 'plan.json').read_bytes())}))


if __name__ == '__main__':
    main()
