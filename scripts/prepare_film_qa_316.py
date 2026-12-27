"""Materialize an isolated, test-only Studio candidate from the immutable 3.0.15 kit.

No deployment, release metadata change or external services. Pass an explicit
new scratch directory outside a checkout. Test with node --test *.test.mjs there.
"""
import argparse
import hashlib
from pathlib import Path
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / 'scripts/fixtures/film-316'
COMPONENTS = ROOT / 'web-components/native-studio'
KIT = '84eeb6a65fa873c04f88a39866568672c6735cbe273ca554d69ada1170183461'
ENGINE = '36e090508babae95eb16f63548fe7fe81855ccc7a7470194c8b83542bd6bea3d'
ENGINE_PATCHED = 'e58719f1a07fb061e4622d3df1cafe83711ebca8d291e8c3658da314bc7d131a'
OVERLAYS = ('first-image-draft.mjs', 'continue-film-overlay.mjs',
            'studio-design-overlay.mjs', 'integrated-learn-overlay.mjs')


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def stage(kit, output):
    if sha(kit) != KIT:
        raise ValueError('Use the original 3.0.15 preview kit with the verified checksum')
    if output.exists() or any((p / '.git').exists() for p in output.resolve().parents):
        raise ValueError('Use a fresh isolated output directory outside any repository')
    output.mkdir(parents=True)
    with ZipFile(kit) as archive:
        archive.extractall(output)
    engine = output / 'runtime/studio.mjs'
    if sha(engine) != ENGINE:
        raise ValueError('Studio engine differs from tested input')
    patch = FIXTURES / 'studio-engine.patch'
    subprocess.run(['git', '-c', 'core.autocrlf=false', 'apply', '--whitespace=nowarn', str(patch)], cwd=output, check=True)
    engine.write_bytes(engine.read_bytes().replace(b'\r\n', b'\n'))
    if sha(engine) != ENGINE_PATCHED:
        raise ValueError('Patched engine differs from the reviewed fixture')
    for name in OVERLAYS:
        data = (COMPONENTS / name).read_text(encoding='utf-8')
        if name == 'integrated-learn-overlay.mjs':
            data = data.replace("from './integrated-learn-lessons.mjs'", "from '../integrated-learn-lessons.mjs'")
        (output / 'runtime/native' / name).write_bytes(data.encode('utf-8'))
    for path in ('continue-film.test.mjs', 'test_join_film_segments.py', 'join_film_segments.py'):
        (output / path).write_bytes((FIXTURES / path).read_bytes().replace(b'\r\n', b'\n'))
    # This test tree differs from the released ZIP. Do not offer it as an install kit.
    (output / 'FILE-SHA256.json').rename(output / 'BASE-KIT-FILE-SHA256.json')
    print('Local 3.0.16 QA engine', sha(engine))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kit', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    stage(args.kit.resolve(), args.output.resolve())
