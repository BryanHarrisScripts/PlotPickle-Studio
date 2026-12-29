"""Idempotent #283 optional composition enrichment for the existing #17 section."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'skills/plotpickle-creative/data/composition-practice.v1.json'
PREFIX='PickleLens composition practice — '
def enrich_composition(section):
    rows=json.loads(SOURCE.read_bytes())
    if (rows['schema'],rows['lesson'],rows['lessonId'])!=('plotpickle.composition-practice.v1',17,'early-visual-development'):raise ValueError('Unexpected composition source')
    paragraphs=rows['paragraphs']
    if len(paragraphs)!=5 or any(not p.startswith(PREFIX) for p in paragraphs):raise ValueError('Unexpected composition paragraph inventory')
    return {**section,'paragraphs':[p for p in section['paragraphs'] if not p.startswith(PREFIX)]+paragraphs}
if __name__=='__main__':
    # Existing source generator updates both canonical lesson, inventory hashes and native projection.
    from sync_cinematic_look_recipes import process
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');a=p.parse_args();process(a.check)
    print('Existing Learn #17 composition practice and canonical native projection verified.')
