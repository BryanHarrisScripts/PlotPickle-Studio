"""Stage private exact 3.1.49 base + reviewed separate capacity slice. No release or host push."""
import argparse,hashlib,importlib.util,zipfile,pathlib,json
P=pathlib.Path
BASE='46017a29a1e6170cab65a7c08474a05c6ff475ed9203ea1ba2e21bc857a4f68b'
NATIVE=('separate-production-opening.mjs','separate-production-source.mjs','separate-production-capacity.mjs','production-native-worker.mjs','editor-timeline.mjs')
def stage(root,base,out):
    assert hashlib.sha256(base.read_bytes()).hexdigest()==BASE and not out.exists()
    with zipfile.ZipFile(base) as z:z.extractall(out)
    runtime=out/'runtime';p=root/'scripts/fixtures/separate-production-251/patch-capacity-engine.py';spec=importlib.util.spec_from_file_location('patch',p);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);engine=runtime/'studio.mjs';engine.write_bytes(module.patch(engine.read_bytes()))
    for name in NATIVE:
        src=(root/'web-components/native-studio'/name).read_bytes().replace(b'\r\n',b'\n')
        if name=='production-native-worker.mjs':
            a=b"import {playbackImportRoute,playbackInventory,readPlaybackChunk} from './library-playback.mjs';";assert src.count(a)==1;src=src.replace(a,b"import {playbackInventory,readPlaybackChunk} from '../library-playback.mjs';")
            a=b"import {readLibraryReferences,libraryReferenceImport} from './library-references.mjs';";assert src.count(a)==1;src=src.replace(a,b"import {readLibraryReferences} from '../library-references.mjs';")
            a=b"  if(url.pathname==='/studio/library-playback-import')return playbackImportRoute(request,env);if(url.pathname==='/studio/library-reference-import')return libraryReferenceImport(request,env);\n";assert src.count(a)==1;src=src.replace(a,b'')
        (runtime/'native'/name).write_bytes(src)
    skill='skills/plotpickle-editor/scripts/join_film_segments_317.py';(out/'skills-overlay'/skill).write_bytes((root/skill).read_bytes().replace(b'\r\n',b'\n'))
    filehash=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
    manifest={x.relative_to(out).as_posix():filehash(x) for x in sorted(out.rglob('*')) if x.is_file() and x.name!='FILE-SHA256.json'}
    (out/'FILE-SHA256.json').write_bytes((json.dumps(manifest,sort_keys=True,indent=2)+'\n').encode())
    print('Private stage base',BASE,'files',len(manifest),'engine',filehash(engine),'runtime fingerprint',hashlib.sha256(json.dumps({k:v for k,v in manifest.items() if k.startswith('runtime/')},sort_keys=True).encode()).hexdigest())
    return runtime
if __name__=='__main__':
    q=argparse.ArgumentParser();q.add_argument('root',type=P);q.add_argument('base',type=P);q.add_argument('out',type=P);a=q.parse_args();print(stage(a.root,a.base,a.out))
