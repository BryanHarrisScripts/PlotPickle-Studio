"""Project reviewed original Long Monologue case research into existing #69/#107.
No new topics, sources, lesson IDs, menu, score, deployment or provider.
Optionally patch a supplied isolated host runtime using exact reviewed anchors.
"""
import argparse,hashlib,json
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'skills/plotpickle-creative/data'
REF=ROOT/'skills/plotpickle-creative/references/long-monologue-lab.md'
NATIVE=ROOT/'web-components/native-studio/integrated-learn-lessons.mjs'
OVERLAY=NATIVE.with_name('integrated-learn-overlay.mjs')
PREFIX='export const INTEGRATED_LEARN_TOPICS = '
START='// SYNCED LONG MONOLOGUE LAB START\n'
END='// SYNCED LONG MONOLOGUE LAB END\n'
KEY='dialogue/dialogue-speech-silence-action'
HEADING='Optional Long Monologue Lab — an argument in motion'
HOST_IMPORT=b'OVERNI' + b'GHT_BENCHMARK_68_LABS } from'
HOST_CLAUSE=b"?? OVERNIGHT_BENCHMARK_68_LABS[topic.topic.id + '/' + lesson.id];"
HOSTS={'groveatlantic.com','www.criterionchannel.com','www.criterion.com','search.worldcat.org','www.filmlinc.org','www.youtube.com','www.universalpicturesathome.com','www.nationalww2museum.org','www.miramax.com','www.swank.com','www.gauntletpress.com','www.oscars.org','www.faber.co.uk'}
CASES=['my-dinner-with-andre','jaws','good-will-hunting','shawshank-redemption','pulp-fiction']
def read(p):return json.loads(p.read_bytes())
def dump(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def need(value,message):
    if not value:raise ValueError(message)
def replace(text,old,new,what):
    if text.count(new)==1:return text
    need(text.count(old)==1,'Unexpected '+what+' anchor')
    return text.replace(old,new,1)
def reference(src):
    part=['# Long Monologue Lab — argument, listener and rhythm (#287)','',
          'Original optional PlotPickle practice in existing Learn #69 and #107; not an additional skill, rubric or required format.',
          '',src['timingRule'],'','## Review the original before opening analysis','',
          'Authorized access varies by region and edition; no source material is copied, embedded, downloaded or reproduced. The references identify actual scenes and lawful learner access routes, not measured full-passage playback.',
          '']
    for c in src['cases']:
        part+=['### '+c['title'],'',c['credit'],'']
        for r in c['reviewSources']:part+=['- ['+r['label']+']('+r['url']+') — '+r['access']]
        part+=['', '**Find the scene:** '+c['location'],'','**Evidence and timing status:** '+c['evidence'],
               '', '**PlotPickle original craft breakdown (after reviewing):**','']
        part+=['- '+m for m in c['mechanism']]
        part+=['','**Performance and editing review:** '+c['performance'],'',
               '**Original fictional exercise:** '+c['exercise'],'']
    part+=['## '+src['practice']['heading'],'',*src['practice']['paragraphs'],'',*['- '+p for p in src['practice']['points']],'','[Future PlotPickle book framework (#239)](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/239): Dialogue, Subtext, Performance and Editing. This existing learning practice is not a published book or mandatory workflow.','',
           'No transcript, source images, copyrighted dialogue or protected musical material. Preserve source, scope and Creator Control. No new paid services or generation. No claim of actual audience reaction; independently authorize and measure any performance study.','']
    return '\n'.join(part).encode()
# Pure HTML renderer embedded in the actual existing Learn route; no script, embed, form,
# fetch or automatic action inside these optional cards.
RENDERER="""export function renderLongMonologueLab(lesson,cases,escape){
 if(!lesson||!['dialogue-speech-silence-action','dialogue-breath-test-lab'].includes(lesson.id)||!Array.isArray(cases))return '';
 const esc=v=>escape(String(v??''));
 const attr=v=>esc(v).replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const safe=url=>typeof url==='string'&&/^https:\\/\\/(?:groveatlantic\\.com|www\\.criterionchannel\\.com|www\\.criterion\\.com|search\\.worldcat\\.org|www\\.filmlinc\\.org|www\\.youtube\\.com|www\\.universalpicturesathome\\.com|www\\.nationalww2museum\\.org|www\\.miramax\\.com|www\\.swank\\.com|www\\.gauntletpress\\.com|www\\.oscars\\.org|www\\.faber\\.co\\.uk)\\/[^\\s"'<>\\\\]+$/.test(url);
 const p=v=>'<p>'+esc(v)+'</p>';
 const item=c=>'<article class="card" data-monologue-case="'+attr(c.id)+'"><h3>'+esc(c.title)+'</h3>'+p(c.credit)+'<h4>Review the original</h4><ul>'+
 (c.reviewSources??[]).filter(s=>safe(s.url)).map(s=>'<li><a href="'+attr(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a> — '+esc(s.access)+'</li>').join('')+'</ul>'+
 '<h4>Find the scene</h4>'+p(c.location)+p(c.evidence)+'<p><strong>Exact speech timing:</strong> Not independently measured. Clip duration and speaking time are distinct.</p>'+
 '<details data-monologue-breakdown><summary>Open PlotPickle’s original craft breakdown and fictional exercise</summary><h4>What makes the speech work</h4><ul>'+
 (c.mechanism??[]).map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul><h4>Performance and editing</h4>'+p(c.performance)+'<h4>Original fictional exercise</h4>'+p(c.exercise)+'</details></article>';
 return '<section class="card" data-long-monologue-lab aria-label="Long Monologue Lab original film review"><h2>Long Monologue Lab — original case studies</h2><p>Review an authorized original before opening PlotPickle’s craft breakdown. Links may require rental, purchase, subscription or library access. No film, dialogue or performance is reproduced here.</p><p>Five optional case studies; the original source is separate from interpretive craft analysis. Read-only; no project changes.</p>'+cases.map(item).join('')+'</section>';
}
"""
def sync(check=False):
    src=read(DATA/'long-monologue-lab.v1.json')
    need(src['schema']=='plotpickle.long-monologue-lab.v1' and src['issue']==287 and src['reviewFirst'] is True,'Wrong lab identity')
    cases=src['cases'];need([x['id'] for x in cases]==CASES,'Case order drift')
    for c in cases:
        need(c['timing'] is None and c['reviewSources'] and c['reviewSources'][0]['label'].startswith('Review the original'),'Missing review-first or invented timing')
        need(c['title'] and c['credit'] and c['location'] and c['evidence'] and c['mechanism'] and c['performance'] and c['exercise'],'Incomplete case')
        for s in c['reviewSources']:
            u=urlsplit(s['url']);need(u.scheme=='https' and u.netloc in HOSTS and not u.username and not u.password and s['label'] and s['access'],'Invalid reviewed source link')
    practice=src['practice'];need(practice['heading']==HEADING,'Heading drift')
    # Complete original case details are linked in the native lesson card and the
    # shared reference. The canonical lesson section also offers original-access
    # locations and cautious discussion for text-only exports.
    section=dict(practice)
    section['paragraphs']=list(practice['paragraphs'])+['Review the original — '+c['title']+'; '+c['credit']+' '+c['reviewSources'][0]['url']+' ('+c['reviewSources'][0]['access']+') '+c['location']+' '+c['evidence'] for c in cases]
    section['points']=list(practice['points'])
    index_file=DATA/'curriculum-index.json';index=read(index_file)
    manifest_file=DATA/'curriculum-package-manifest.json';manifest=read(manifest_file)
    need((index['lessonCount'],index['topicCount'],index['sourceCount'])==(116,17,162),'Curriculum counts changed')
    files={}
    for topic,num,lid in [('dialogue',69,'dialogue-speech-silence-action'),('writing-craft-lab',107,'dialogue-breath-test-lab')]:
        p=DATA/'learn'/f'{topic}.json';obj=read(p)
        l=next(x for x in obj['lessons'] if x['number']==num and x['id']==lid)
        hits=[x for x in l['sections'] if x['heading']==HEADING]
        if hits:need(hits==[section],'Duplicate/unreviewed Monologue section')
        else:l['sections'].append(section)
        raw=dump(obj);blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
        next(x for x in index['topics'] if x['id']==topic)['gitBlobSha1']=blob
        manifest['sourceFiles'][topic].update(gitBlobSha1=blob,sha256=hashlib.sha256(raw).hexdigest(),sizeBytes=len(raw))
        files[p]=raw
        if topic=='writing-craft-lab':embedded_topic=obj
    files[index_file]=dump(index);files[manifest_file]=dump(manifest)
    files[REF]=reference(src)
    native=NATIVE.read_text(encoding='utf8');need(native.startswith(PREFIX),'Native Learn boundary')
    embedded,pos=json.JSONDecoder().raw_decode(native[len(PREFIX):])
    need(sum(t['topic']['id']=='writing-craft-lab' for t in embedded)==1 and not any(t['topic']['id']=='dialogue' for t in embedded),'Native lesson membership changed')
    # Prevent collisions with any existing supplemental key.
    for name in ['PRODUCTION_CRAFT_LABS','CINEMATIC_LOOK_LABS','DESIGN_REFINEMENT_LABS','INDUSTRY_LABS','OVERNIGHT_BENCHMARK_68_LABS']:
        token='export const '+name+' = ';need(native.count(token)==1,'Missing supplemental map '+name)
        record,_=json.JSONDecoder().raw_decode(native[native.index(token)+len(token):]);need(KEY not in record,'Supplemental map collision '+name)
    native=PREFIX+json.dumps([embedded_topic if t['topic']['id']=='writing-craft-lab' else t for t in embedded],ensure_ascii=False,indent=2)+native[len(PREFIX)+pos:]
    block=START+'export const LONG_MONOLOGUE_LABS = '+json.dumps({KEY:section},ensure_ascii=False,separators=(',',':'))+';\n'+        'export const LONG_MONOLOGUE_CASES = '+json.dumps(cases,ensure_ascii=False,separators=(',',':'))+';\n'+END
    if START in native or END in native:
        need(native.count(START)==native.count(END)==1,'Duplicate Monologue markers')
        native=native[:native.index(START)]+block+native[native.index(END)+len(END):]
    else:native=replace(native,'export const OVERNIGHT_BENCHMARK_REPORTS = ',block+'export const OVERNIGHT_BENCHMARK_REPORTS = ','archive export')
    files[NATIVE]=native.encode()
    overlay=OVERLAY.read_text(encoding='utf8')
    overlay=replace(overlay,'OVERNIGHT_BENCHMARK_68_LABS} from','OVERNIGHT_BENCHMARK_68_LABS,LONG_MONOLOGUE_LABS,LONG_MONOLOGUE_CASES} from','map imports')
    old='...OVERNIGHT_BENCHMARK_68_LABS}'
    new='...OVERNIGHT_BENCHMARK_68_LABS,...LONG_MONOLOGUE_LABS}'
    if new not in overlay:
        need(overlay.count(old)==2,'Existing native map spreads changed')
        overlay=overlay.replace(old,new)
    need(overlay.count(new)==2,'Long Monologue spread drift')
    if RENDERER not in overlay:
        overlay=replace(overlay,'export function augmentIntegratedLearnPanel(html){',RENDERER+'\nexport function augmentIntegratedLearnPanel(html){','native renderer')
    # Preserve all existing compiled wrappers; render the optional link-first cards
    # only on the two existing lesson IDs, after the normal lesson body.
    old=" replace('nc(\"Home\");if(window.parent',injection+'nc(\"Home\");if(window.parent');"
    new=""" const monoData=JSON.stringify(LONG_MONOLOGUE_CASES).replace(/<\\/script/gi,'<\\\\/script');
 const monoInjection='const __ppLongMonologueCases='+monoData+';const __ppLongMonologueRenderer=('+renderLongMonologueLab.toString()+');const __ppBeforeMonologueRender=mP;mP=function(l){return __ppBeforeMonologueRender(l)+__ppLongMonologueRenderer(l,__ppLongMonologueCases,he)};';
 replace('nc("Home");if(window.parent',injection+monoInjection+'nc("Home");if(window.parent');"""
    overlay=replace(overlay,old,new,'existing reader injection')
    declaration=" const longMonologue=lesson.number===107?' If the learner chooses optional Long Monologue practice, review the authorized original film or published screenplay through the source links in Learn #69/#107 before opening analysis. Use long-monologue-lab.md, distinguish known passage from proposed performance, and never infer speech length, pauses, shots or audience reaction. Compare the effective original with one optional fictional shorter version. No transcript, scoring or automatic source change.':'';\n"
    boundary=' const boundary=';tail="+' Ask one question at a time. Critique or coach read-only."
    if declaration not in overlay:
        need(overlay.count(boundary)==1 and overlay.count(tail)==1,'Coach opt-in anchor')
        overlay=overlay.replace(boundary,declaration+boundary,1).replace(tail,'+longMonologue'+tail,1)
    need(overlay.count(declaration)==overlay.count('+longMonologue+')==1,'Monologue prompt route drift')
    files[OVERLAY]=overlay.encode()
    for path,b in files.items():
        if check:need(path.read_bytes()==b,'Projection drift: '+str(path.relative_to(ROOT)))
        else:path.write_bytes(b)
def patch_host(raw):
    return replace(replace(raw,HOST_IMPORT,b'OVERNIGHT_BENCHMARK_68_LABS, LONG_MONOLOGUE_LABS } from','host map import'),
                   HOST_CLAUSE,b"?? OVERNIGHT_BENCHMARK_68_LABS[topic.topic.id + '/' + lesson.id] ?? LONG_MONOLOGUE_LABS[topic.topic.id + '/' + lesson.id];",'host section map')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');p.add_argument('--worker',type=Path);a=p.parse_args()
    sync(a.check or bool(a.worker))
    if a.worker:
        raw=a.worker.read_bytes();a.worker.write_bytes(patch_host(raw))
    print('Long Monologue Lab #69/#107 original case, references and native review-first cards synchronized; counts unchanged.')
