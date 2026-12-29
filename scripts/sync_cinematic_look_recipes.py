"""Generate canonical Lookbook recipe projections from PlotPickle-owned original data.

No version bump, generation, storage, external provider or project mutation.
Run --check to verify committed projections without writing.
"""
import argparse
import hashlib
import json
from pathlib import Path
from sync_editorial_illustration_labs import enrich
from sync_composition_practice import enrich_composition

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'skills/plotpickle-creative/data'
CANON=DATA/'cinematic-look-recipes.v1.json'
LEARN=DATA/'learn/visual-storytelling.json'
INDEX=DATA/'curriculum-index.json'
MANIFEST=DATA/'curriculum-package-manifest.json'
PROJECTION=ROOT/'web-components/native-studio/integrated-learn-lessons.mjs'
HEADING='Optional Cinematic Look Lab: Select, adapt and preserve'
KEY='visual-storytelling/early-visual-development'
FIELDS='id title intent palette lighting optics environment performance continuity motion handoff exercise pitfall'.split()
RESPONSE_FIELDS='id title intent contrast color highlights texture motion continuity handoff exercise pitfall'.split()
START='// SYNCED CINEMATIC LOOK RECIPES START\n'
END='// SYNCED CINEMATIC LOOK RECIPES END\n'
ANCHOR='export const OVERNIGHT_BENCHMARK_REPORTS'
def dump(v):
    return (json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def compact(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':'))
def read(p):
    return json.loads(p.read_bytes())
def recipes():
    source=read(CANON)
    rows=source['recipes']
    if source['schema']!='plotpickle.cinematic-look-recipes.v1' or len(rows)!=13 or len({r['id'] for r in rows})!=13:
        raise ValueError('Invalid recipe schema or identities')
    for row in rows:
        if set(row)!=set(FIELDS) or any(not isinstance(row[k],str) or not row[k].strip() for k in FIELDS):
            raise ValueError('Incomplete recipe')
    return rows
def film_responses():
    source=read(CANON)
    rows=source['filmResponses']
    if len(rows)!=10 or len({r['id'] for r in rows})!=10:
        raise ValueError('Invalid film response identities')
    for row in rows:
        if set(row)!=set(RESPONSE_FIELDS) or any(not isinstance(row[k],str) or not row[k].strip() for k in RESPONSE_FIELDS):
            raise ValueError('Incomplete film response')
    return rows
def section(rows,responses):
    return {'heading':HEADING,'paragraphs':[
        'These thirteen original provider-neutral exercises are not a catalog of imported images or mandatory presets. Pick the dramatic goal, compare a different framing, and select only the relevant visual principles. General cinematic inspiration: the credited @anjmaxx examples reviewed in the issue #267 research record. No original source images or prompts are included.',
        'In Design > Lookbook (PicklePalette), preview a recipe; prepare an editable local draft that fills only empty palette, lighting and camera fields and appends a labelled recipe ID to notes. Preserve existing text and reference IDs. Review and explicitly confirm the ordinary Lookbook Save if desired. Preview is not approval or a reference asset. Read the exact saved source and revision again before inheriting a look.',
        'Approved existing character, wardrobe, world, story and reference truth outrank recipe suggestions. A saved recipe note is an authored design choice, not an approved shot or physical lens measurement. Maintain continuity in the source-pinned block; adapt per-shot attention, lens intent, framing, movement and performance. Explain any proposed exception; request explicit approval before altering a saved choice. Distinguish locked evidence, flexible proposals and unknowns. No automatic writes, generation, provider selection, cost or clip changes.',
        'Optional film response and finish: choose one independent descriptor only when it helps the story. Compare two treatments of the same scene without changing subject, approved reference, composition, lighting direction or action. A narrative look describes the environment and visual intention; a response describes how tones, color and texture are presented. None is an exact physical film-stock emulation or LUT. In the existing Lookbook, preview then add one labelled editable draft note; only the ordinary separately confirmed Save persists it. A conflicting saved response requires explicit editing, not silent replacement. Keep any per-shot exception source-pinned and scoped. No media generation or automatic soundtrack.'
    ],'points':[
        f"{i:02d}. {r['title']} [{r['id']}]. Goal: {r['intent']} Palette: {r['palette']} Lighting: {r['lighting']} Optics/framing: {r['optics']} Environment: {r['environment']} Performance: {r['performance']} Continuity: {r['continuity']} Motion: {r['motion']} Sound/edit: {r['handoff']} Practice: {r['exercise']} Watch for: {r['pitfall']}"
        for i,r in enumerate(rows,1)
    ]+[
        f"Response {i:02d}. {r['title']} [{r['id']}]. Purpose: {r['intent']} Contrast: {r['contrast']} Color: {r['color']} Highlight/shadow: {r['highlights']} Texture: {r['texture']} Motion: {r['motion']} Continuity: {r['continuity']} Sound/edit: {r['handoff']} Practice: {r['exercise']} Avoid: {r['pitfall']}"
        for i,r in enumerate(responses,1)
    ]}
def projected(rows,lab,responses):
    return START+'export const CINEMATIC_LOOK_RECIPES = '+compact(rows)+';\nexport const FILM_RESPONSE_RECIPES = '+compact(responses)+';\nexport const CINEMATIC_LOOK_LABS = '+compact({KEY:lab})+';\n'+END
def process(check=False):
    rows=recipes()
    responses=film_responses()
    lab=enrich(enrich_composition(section(rows,responses)),'illustration')
    learn=read(LEARN)
    lesson=next(r for r in learn['lessons'] if r['id']=='early-visual-development' and r['number']==17)
    lesson['sections']=[x for x in lesson['sections'] if x['heading']!=HEADING]+[lab]
    raw=dump(learn)
    blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    index=read(INDEX)
    next(t for t in index['topics'] if t['id']=='visual-storytelling')['gitBlobSha1']=blob
    manifest=read(MANIFEST)
    entry=manifest['sourceFiles']['visual-storytelling']
    entry.update(gitBlobSha1=blob,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
    orig=PROJECTION.read_bytes().decode('utf-8').replace('\r\n','\n')
    if (START in orig)!=(END in orig):
        raise ValueError('Partial recipe projection')
    if START in orig:
        if orig.count(START)!=1 or orig.count(END)!=1 or orig.index(START)>=orig.index(END):
            raise ValueError('Invalid recipe projection boundary')
        a,b=orig.index(START),orig.index(END)+len(END)
        next_projection=orig[:a]+projected(rows,lab,responses)+orig[b:]
    else:
        if orig.count(ANCHOR)!=1: raise ValueError('Unexpected Learn projection boundary')
        next_projection=orig.replace(ANCHOR,projected(rows,lab,responses)+ANCHOR,1)
    files={LEARN:raw,INDEX:dump(index),MANIFEST:dump(manifest),PROJECTION:next_projection.encode()}
    for p,b in files.items():
        if check:
            if p.read_bytes().replace(b'\r\n',b'\n')!=b:
                raise ValueError('Projection drift: '+str(p))
        else:
            p.write_bytes(b)
    return rows,lab
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    process(a.check)
    print('13 original recipes and 10 original film responses; Learn #17 projection, inventory hashes, canonical source verified.')
