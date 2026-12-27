#!/usr/bin/env python3
"""Private, source-pinned editorial MP4 join. No provider, no app or PPF writes.
Use only original media downloaded and verified from the exact current join plan.
Records actual output SHA, full decoded frame equality and exact audio sample plan.
"""
import argparse, hashlib, json, pathlib, subprocess, tempfile, sys
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
    return h.hexdigest()
def run(args, capture=True):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE if capture else None, stderr=subprocess.PIPE).stdout
def probe(p):
    return json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(p)]))['streams']
def frame_hashes(p):
    result=run(['ffmpeg','-v','error','-i',str(p),'-map','0:v:0','-f','framemd5','-']).decode()
    return [row.rsplit(',',1)[1].strip() for row in result.splitlines() if row and not row.startswith('#')]
def assert_audio(p,frames,raw):
    run(['ffmpeg','-v','error','-y','-i',str(p),'-map','0:a:0','-ac','2','-ar','48000','-f','s16le',str(raw)])
    expected=frames*2000*4; actual=raw.stat().st_size
    if actual<expected or actual-expected>2048*4: raise ValueError('Decoded audio length differs from exact planned 48 kHz sample count')
    with raw.open('r+b') as f: f.truncate(expected)
    return {'exactSamples':expected//4,'rawDecodedSamples':actual//4,'trimmedPaddingSamples':(actual-expected)//4}
def verify_clock(path, frames, audio):
    """Counts alone miss a concat offset caused by leading AAC priming packets."""
    from fractions import Fraction
    streams = probe(path)
    video = [s for s in streams if s['codec_type'] == 'video']
    sound = [s for s in streams if s['codec_type'] == 'audio']
    if len(video) != 1 or len(sound) != int(audio):
        raise ValueError('Unexpected output tracks')
    for stream in video + sound:
        if int(stream['start_pts']) != 0:
            raise ValueError('Picture and sound must both start at the timeline origin')
        if int(stream['duration_ts']) * Fraction(stream['time_base']) != Fraction(frames, 24):
            raise ValueError('Stream extent differs from the exact cut')
    packets = json.loads(run(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
                              'packet=pts','-of','json',str(path)]))['packets']
    ticks = Fraction(video[0]['time_base'])
    points = sorted(int(p['pts']) for p in packets)
    if len(points) != frames or any(t * ticks * 24 != i for i, t in enumerate(points)):
        raise ValueError('Missing, duplicate, shifted or uneven video timestamps')


def join(plan, directory, output):
    if plan.get('schema')!='plotpickle.film-join-plan.v1' or plan.get('fps')!=24: raise ValueError('Exact current 24 fps join plan required')
    rows=plan['segments'];total=plan['totalFrames'];pos=0
    if not rows or total<1 or total>14400: raise ValueError('Invalid bounded film extent')
    audio=plan.get('audio')=='verified-audio-mix-48k'
    if output.exists(): raise ValueError('Output exists; preserve previous export')
    with tempfile.TemporaryDirectory(prefix='plotpickle-join-') as temp:
        work=pathlib.Path(temp);files=[];hashes=[];pcm=work/'audio.pcm';pcm.touch()
        for i,r in enumerate(rows,1):
            if r['index']!=i or r['startFrame']!=pos or r['endFrameExclusive']!=pos+r['frames']:raise ValueError('Segment order or frame extent changed')
            pos+=r['frames'];f=directory/f'segment-{i:03d}.mp4'
            if f.stat().st_size!=r['bytes'] or sha(f)!=r['sha256']:raise ValueError(f'Segment {i} original SHA or size differs')
            streams=probe(f);v=[s for s in streams if s['codec_type']=='video'];a=[s for s in streams if s['codec_type']=='audio']
            if len(v)!=1 or v[0]['codec_name']!='h264' or v[0]['width']!=plan['width'] or v[0]['height']!=plan['height'] or v[0]['r_frame_rate']!='24/1':raise ValueError('Original segment format differs')
            h=frame_hashes(f)
            if len(h)!=r['frames']:raise ValueError('Actual segment frame count differs')
            hashes.extend(h)
            if audio:
                if len(a)!=1 or a[0]['sample_rate']!='48000' or a[0]['channels']!=2:raise ValueError('Expected exact 48 kHz stereo segment mix')
                raw=work/'segment.pcm';assert_audio(f,r['frames'],raw)
                with pcm.open('ab') as w,raw.open('rb') as rd:
                    for b in iter(lambda:rd.read(1024*1024),b''):w.write(b)
            elif a:raise ValueError('Silent plan unexpectedly has audio')
            files.append(f.resolve())
        if pos!=total:raise ValueError('Joined extent differs from plan')
        # quote each absolute filename for ffmpeg concat demuxer
        listing=work/'concat.txt';listing.write_text(''.join("file '"+str(f).replace("'","'\\''")+"'\n" for f in files))
        draft=work/'joined.mp4'
        cmd=['ffmpeg','-v','error','-y','-copyts','-f','concat','-safe','0','-i',str(listing)]
        if audio:cmd+=['-f','s16le','-ar','48000','-ac','2','-i',str(pcm),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k']
        else:cmd+=['-map','0:v:0','-c:v','copy','-an']
        cmd+=['-movflags','+faststart',str(draft)];run(cmd)
        verify_clock(draft,total,audio)
        got=frame_hashes(draft)
        if got!=hashes:raise ValueError('Joined decoded picture is not frame-identical to exact source segments')
        run(['ffmpeg','-v','error','-i',str(draft),'-f','null','-'])
        samples=0; audio_evidence=None
        if audio:
            if pcm.stat().st_size!=total*2000*4:raise ValueError('Exact PCM continuity extent differs')
            audio_evidence=assert_audio(draft,total,work/'joined.pcm');samples=audio_evidence['exactSamples']
        output.parent.mkdir(parents=True,exist_ok=True)
        # exclusive-create copy so even a race cannot replace a prior export
        with output.open('xb') as w,draft.open('rb') as q:
            for b in iter(lambda:q.read(1024*1024),b''):w.write(b)
        if sha(output)!=sha(draft):raise ValueError('Output readback differs')
        return {'schema':'plotpickle.film-join-receipt.v1','source':plan['source'],'segments':[{'index':r['index'],'sha256':r['sha256'],'frames':r['frames']} for r in rows],'frames':total,'fps':24,'pictureFramesIdentical':True,'presentationTimestampsVerified':True,'fullDecode':True,'decoder':'ffmpeg','audioSampleCountPerChannel':samples,'audioDecodeEvidence':audio_evidence,'audioMethod':'decoded exact segment PCM concatenated; AAC encode once' if audio else 'silent','width':plan['width'],'height':plan['height'],'sha256':sha(output),'bytes':output.stat().st_size,'editorialDraftOnly':True,'nativePpfModified':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('plan',type=pathlib.Path);p.add_argument('segments',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
    try:print(json.dumps(join(json.loads(a.plan.read_text()),a.segments,a.output),indent=2))
    except Exception as e:print(str(e),file=sys.stderr);sys.exit(1)
