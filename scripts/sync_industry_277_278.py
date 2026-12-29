"""Rebuild Industry lesson checksums and native supplement. Run on final combined candidate, not production."""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; DATA=ROOT/'skills/plotpickle-creative/data'; NATIVE=ROOT/'web-components/native-studio'
HEADING='Optional: Film Performance and Shooting Ratio and Coverage Labs'
KEY='industry/industry'
MARKER='// SYNCED INDUSTRY LABS'
def sync(check):
    lesson_file=DATA/'learn/industry.json'; raw=lesson_file.read_bytes(); topic=json.loads(raw)
    assert topic['lessonCount']==2
    lesson=next(x for x in topic['lessons'] if x['number']==13 and x['id']=='industry')
    sections=[x for x in lesson['sections'] if x['heading']==HEADING]
    assert len(sections)==1
    sha=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    index_file=DATA/'curriculum-index.json'; index=json.loads(index_file.read_bytes()); next(x for x in index['topics'] if x['id']=='industry')['gitBlobSha1']=sha
    manifest_file=DATA/'curriculum-package-manifest.json'; manifest=json.loads(manifest_file.read_bytes()); manifest['sourceFiles']['industry'].update(gitBlobSha1=sha,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
    out={index_file:(json.dumps(index,ensure_ascii=False,indent=2)+'\n').encode(),manifest_file:(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode()}
    projection=NATIVE/'integrated-learn-lessons.mjs'; text=projection.read_text()
    start=MARKER+' START\n'; end=MARKER+' END\n'
    entry=start+'export const INDUSTRY_LABS = '+json.dumps({KEY:sections[0]},ensure_ascii=False,separators=(',',':'))+';\n'+end
    if start in text or end in text:
        assert text.count(start)==text.count(end)==1
        text=text[:text.index(start)]+entry+text[text.index(end)+len(end):]
    else:
        anchor='export const OVERNIGHT_BENCHMARK_REPORTS'
        assert text.count(anchor)==1
        text=text.replace(anchor,entry+anchor,1)
    out[projection]=text.encode()
    overlay=NATIVE/'integrated-learn-overlay.mjs'; text=overlay.read_text()
    if ',INDUSTRY_LABS' not in text:
        old='DESIGN_REFINEMENT_LABS} from'; assert text.count(old)==1
        text=text.replace(old,'DESIGN_REFINEMENT_LABS,INDUSTRY_LABS} from',1)
    if '...INDUSTRY_LABS' not in text:
        old='...DESIGN_REFINEMENT_LABS}'; assert text.count(old)==2
        text=text.replace(old,'...DESIGN_REFINEMENT_LABS,...INDUSTRY_LABS}')
    assert text.count(',INDUSTRY_LABS')==1 and text.count('...INDUSTRY_LABS')==2,'industry map import/spread drift'
    out[overlay]=text.encode()
    for path,blob in out.items():
        if check:
            assert path.read_bytes()==blob,'projection mismatch: '+str(path)
        else:path.write_bytes(blob)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');a=p.parse_args();sync(a.check);print('Industry #13 hashes and native read-only supplement consistent.')
