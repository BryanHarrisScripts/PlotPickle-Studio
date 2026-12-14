"""Render source-pinned stills and Caden cues into a local MP4."""
import argparse, hashlib, io, json, math, os, pathlib, re, subprocess, sys, tempfile, types
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1')
ROOT=pathlib.Path(__file__).resolve().parent
SHA='3c78da91e0905255b636d37ebad48955c543c8d163fd673e9404294e344c209c'
def check(path):
    if path.stat().st_size>65536: raise ValueError('Job exceeds 64 KiB')
    job=json.loads(path.read_text())
    if set(job)!={'schema','shots'} or job['schema']!='plotpickle.caden-job.v1': raise ValueError('Invalid schema')
    shots=job['shots']
    if not isinstance(shots,list) or not 1<=len(shots)<=25: raise ValueError('Expected 1–25 shots')
    result=[]
    from PIL import Image
    for shot in shots:
        if not isinstance(shot,dict) or not {'image','sha256','text'}<=shot.keys() or shot.keys()-{'image','sha256','text','duration'}: raise ValueError('Invalid shot')
        rel=shot['image']
        if not isinstance(rel,str) or not re.fullmatch(r'[\w./-]{1,180}',rel,re.ASCII): raise ValueError('Invalid image path')
        parts=pathlib.PurePosixPath(rel)
        if parts.is_absolute() or '..' in parts.parts: raise ValueError('Invalid image path')
        p=path.parent
        for part in parts.parts:
            p=p/part
            if p.is_symlink(): raise ValueError('Symlink prohibited')
        if not p.is_file() or p.stat().st_size>8*1024*1024: raise ValueError('Image missing or exceeds 8 MiB')
        data=p.read_bytes()
        if hashlib.sha256(data).hexdigest()!=shot['sha256']: raise ValueError('Stale image digest')
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in ('PNG','JPEG','WEBP') or im.width*im.height>8_500_000 or getattr(im,'n_frames',1)!=1: raise ValueError('Unsupported still')
            im.verify()
        txt=shot['text']
        if not isinstance(txt,str) or len(txt)>220 or any(ord(c)<32 for c in txt): raise ValueError('Invalid narration cue')
        duration=shot.get('duration',3)
        if type(duration) not in (int,float) or not math.isfinite(duration) or not 1<=duration<=12 or duration*24%1: raise ValueError('Duration must be 1–12 seconds in whole frames')
        result.append((data,txt.strip(),int(duration*24)))
    if not any(t for _,t,_ in result): raise ValueError('No narration supplied')
    return result
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('job',type=pathlib.Path);cli.add_argument('--out',required=True,type=pathlib.Path)
    cli.add_argument('--bundle',required=True,type=pathlib.Path);cli.add_argument('--engine',required=True,type=pathlib.Path)
    a=cli.parse_args()
    if a.out.exists(): raise ValueError('Output already exists')
    shots=check(a.job.resolve())
    with a.bundle.open('rb') as stream:
        if hashlib.file_digest(stream,'sha256').hexdigest()!=SHA: raise ValueError('Wrong VelvetVoice Small bundle')
    ref=ROOT/'neutral-reference.wav'
    if hashlib.sha256(ref.read_bytes()).hexdigest()!='8cbe2e77b548367b67d1e2736a628653e59e2f9e00ad779722443b4eae39073f': raise ValueError('Wrong Caden reference')
    mod=types.ModuleType('velvet_tts');mod.__path__=[str(a.engine.resolve()/'velvet_tts')];sys.modules['velvet_tts']=mod
    from velvet_tts.engine import VelvetTTS
    from PIL import Image, ImageOps
    import numpy as np
    from scipy.io import wavfile
    engine=VelvetTTS(device='cpu',voice=ref,codec='24k',bundle=a.bundle.resolve(),cpu_threads=4,flow_gain=1.1)
    generated=engine.generate([t for _,t,_ in shots if t],seed=101)
    sr=generated.sample_rate
    if sr!=24000: raise ValueError('Unexpected sample rate')
    waves=iter(generated.waveforms)
    with tempfile.TemporaryDirectory(prefix='caden-',dir=a.out.resolve().parent) as tmp:
        temp=pathlib.Path(tmp); descriptors=[]; audio=[]
        for i,(still,txt,frames) in enumerate(shots):
            name=f'{i:03}.png'
            with Image.open(io.BytesIO(still)) as im: ImageOps.pad(im.convert('RGB'),(1280,720),color='black').save(temp/name)
            descriptors.extend([f"file '{name}'", 'option framerate 24',f'duration {frames/24:.9f}'])
            track=np.zeros(frames*1000,dtype=np.float32)
            if txt:
                v=next(waves).detach().cpu().numpy()
                idx=np.flatnonzero(np.abs(v)>0.0025)
                if not idx.size or not np.isfinite(v).all(): raise ValueError(f'Shot {i+1} did not synthesize speech')
                v=v[max(0,idx[0]-720):idx[-1]+1800]
                if len(v)+4800>len(track): raise ValueError(f'Shot {i+1}: narration too long; increase duration or shorten cue')
                track[2400:2400+len(v)]=v
            audio.append(track)
        descriptors.extend([f"file '{name}'","option framerate 24"])
        (temp/'edit.txt').write_text('ffconcat version 1.0\n'+'\n'.join(descriptors)+'\n')
        wavfile.write(temp/'audio.wav',sr,(np.clip(np.concatenate(audio),-1,1)*32767).astype(np.int16))
        count=sum(r[2] for r in shots)
        subprocess.run(['ffmpeg','-nostdin','-v','error','-f','concat','-safe','0','-i','edit.txt','-i','audio.wav','-vf','fps=24,format=yuv420p','-frames:v',str(count),'-c:v','libx264','-threads:v','4','-c:a','aac','-ar','48000','-t',f'{count/24:.9f}','-movflags','+faststart','-metadata','comment=Caden synthetic narration. VelvetVoice; Alba MacKenna/Kyutai (CC BY 4.0).','result.mp4'],cwd=temp,check=True)
        info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(temp/'result.mp4')]))
        video,aud=info['streams']
        if int(video['nb_frames'])!=count or video['r_frame_rate']!='24/1' or aud['codec_name']!='aac': raise ValueError('Export verification failed')
        subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(temp/'result.mp4'),'-f','null','-'],check=True)
        os.link(temp/'result.mp4',a.out)
        print(json.dumps(dict(status='READY',frames=count,seconds=count/24,sha256=hashlib.sha256(a.out.read_bytes()).hexdigest())))
if __name__=='__main__':
    try: main()
    except (OSError,ValueError,TypeError,KeyError,subprocess.CalledProcessError) as error: sys.exit(str(error))
