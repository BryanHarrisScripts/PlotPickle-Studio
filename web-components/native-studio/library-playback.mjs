import {readLibraryReferences} from './library-references.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,ks)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===ks.slice().sort().join(',');
const json=(o,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
const path=(uid,pin)=>'studio-library/v1/'+encodeURIComponent(uid)+'/'+encodeURIComponent(pin.projectId)+'/'+pin.ppfSha256+'/playback/';
const pinKeys=['projectId','ppfSha256','sourceRevision','expectedRevision'];
const cleanPin=x=>{const p=Object.fromEntries(pinKeys.map(k=>[k,x[k]]));if(typeof p.projectId!=='string'||!p.projectId||!hex(p.ppfSha256)||!Number.isSafeInteger(p.sourceRevision)||!Number.isSafeInteger(p.expectedRevision))throw Error('Exact source pin required');return p};
const recordKeys=['name','mime','bytes','sha256','durationMs'];
const isRecord=m=>exact(m,recordKeys)&&typeof m.name==='string'&&m.name.length>0&&m.name.length<241&&!/[\\/\x00-\x1f]/.test(m.name)&&['audio/mpeg','audio/wav','video/mp4'].includes(m.mime)&&Number.isSafeInteger(m.bytes)&&m.bytes>0&&m.bytes<=16000000&&hex(m.sha256)&&Number.isSafeInteger(m.durationMs)&&m.durationMs>0&&m.durationMs<=3600000;
function matches(m,ref){return isRecord(m)&&ref&&m.name===ref.name&&m.mime===ref.mime&&m.bytes===ref.bytes}
async function current(bucket,uid,p){if(!uid||!bucket)throw Error('Private sign-in required');const o=await bucket.get('studio/v1/'+encodeURIComponent(uid)+'/third-bell.json'),s=o&&await o.json();if(!s||s.revision!==p.expectedRevision||s.project?.id!==p.projectId||s.project?.ppfSha256!==p.ppfSha256||s.project?.sourceRevision!==p.sourceRevision)throw Error('Current Studio source changed; reopen story');return s}
function canonical(m){return Object.fromEntries(recordKeys.map(k=>[k,m[k]]))}
function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b))}
async function assertImmutable(bucket,k,value){const old=await bucket.get(k);if(old){if(await old.text()!==value)throw Error('Conflicting existing playback record');return}await bucket.put(k,value,{onlyIf:{etagDoesNotMatch:'*'}});const read=await bucket.get(k);if(!read||await read.text()!==value)throw Error('Playback metadata readback mismatch')}
export async function importPlaybackFile(bucket,uid,pin,m,file){
 const p=cleanPin(pin);await current(bucket,uid,p);
 const refs=await readLibraryReferences(bucket,uid,p);if(!matches(m,refs.find(r=>r.name===m.name))||!file||file.name!==m.name||file.size!==m.bytes)throw Error('File does not match verified Library reference');
 const bytes=new Uint8Array(await file.arrayBuffer());if(bytes.length!==m.bytes||await sha(bytes)!==m.sha256)throw Error('Original file hash mismatch');
 if(m.mime==='video/mp4'&&String.fromCharCode(...bytes.slice(4,8))!=='ftyp')throw Error('Expected MP4 container');
 const root=path(uid,p),k=root+'bytes/'+m.sha256;
 if(!await bucket.head(k))await bucket.put(k,bytes,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:m.mime,cacheControl:'private,no-store'}});
 const obj=await bucket.get(k),fresh=obj&&new Uint8Array(await obj.arrayBuffer());if(!fresh||fresh.length!==m.bytes||await sha(fresh)!==m.sha256)throw Error('Independent original byte readback failed');
 await assertImmutable(bucket,root+'receipts/'+encodeURIComponent(m.name)+'.json',JSON.stringify(canonical(m)));
 return {verified:true,name:m.name,bytes:m.bytes,sha256:m.sha256};
}
export async function finalizePlayback(bucket,uid,manifest){
 const p=cleanPin(manifest);await current(bucket,uid,p);
 const refs=await readLibraryReferences(bucket,uid,p),items=manifest.media;
 if(!Array.isArray(items)||!items.length||items.length!==refs.length||items.length>50||new Set(items.map(m=>m.name)).size!==items.length||items.some(m=>!matches(m,refs.find(r=>r.name===m.name))))throw Error('Complete exact Library reference set required');
 const root=path(uid,p),ordered=items.map(canonical).sort((a,b)=>a.name.localeCompare(b.name));
 for(const m of ordered){const rec=await bucket.get(root+'receipts/'+encodeURIComponent(m.name)+'.json');if(!rec||!same(await rec.json(),m))throw Error('Copy not independently verified: '+m.name);if((await bucket.head(root+'bytes/'+m.sha256))?.size!==m.bytes)throw Error('Original bytes missing: '+m.name)}
 const {expectedRevision,...source}=p;await assertImmutable(bucket,root+'manifest.json',JSON.stringify({...source,media:ordered}));
 return {verified:true,count:ordered.length,bytes:ordered.reduce((n,m)=>n+m.bytes,0),sourceRevision:p.sourceRevision,studioRevision:p.expectedRevision,nativePpfModified:false,linkedTimeline:false};
}
export async function playbackInventory(bucket,uid,pin,refs){
 if(!bucket||!uid)return refs;const p=cleanPin(pin),obj=await bucket.get(path(uid,p)+'manifest.json');if(!obj)return refs;
 const d=await obj.json();if(d.projectId!==p.projectId||d.ppfSha256!==p.ppfSha256||d.sourceRevision!==p.sourceRevision||!Array.isArray(d.media))throw Error('Detached playback pin changed');
 return refs.map(ref=>{const m=d.media.find(m=>m.name===ref.name);return matches(m,ref)?{...ref,playback:canonical(m)}:ref});
}
export async function readPlaybackChunk(bucket,uid,args){
 if(!exact(args,[...pinKeys,'name','sha256','offset','length']))throw Error('Exact playback range required');
 const p=cleanPin(args);await current(bucket,uid,p);const refs=await readLibraryReferences(bucket,uid,p),items=await playbackInventory(bucket,uid,p,refs);
 const m=items.find(r=>r.name===args.name&&r.playback?.sha256===args.sha256)?.playback;
 if(!m||!Number.isSafeInteger(args.offset)||!Number.isSafeInteger(args.length)||args.offset<0||args.length<1||args.length>262144||args.offset+args.length>m.bytes)throw Error('Private media or bounded range unavailable');
 const o=await bucket.get(path(uid,p)+'bytes/'+m.sha256,{range:{offset:args.offset,length:args.length}}),bytes=o&&new Uint8Array(await o.arrayBuffer());if(!bytes||bytes.length!==args.length)throw Error('Original bounded range unavailable');
 return {...p,name:m.name,mime:m.mime,sha256:m.sha256,totalBytes:m.bytes,offset:args.offset,length:args.length,base64:b64(bytes)};
}
export async function playbackImportRoute(request,env){
 const url=new URL(request.url);if(url.pathname!=='/studio/library-playback-import')return null;
 const uid=request.headers.get('oai-authenticated-user-id');if(!uid||!env?.BUCKET)return json({error:'Private sign-in required'},401);
 if(request.method==='GET')return new Response('<!doctype html><meta charset="utf-8"><title>PlotPickle private playback import</title><h1>Private Library playback copies</h1><p>Import exact original files into this account only. Source, PPF, timeline, Library and approvals are unchanged.</p><label>Verified manifest <input id="manifest" type="file" accept=".json,application/json"></label><p><label>Original media files <input id="files" type="file" accept=".mp4,.mp3,.wav,video/mp4,audio/mpeg,audio/wav" multiple></label></p><button id="start">Verify and import playback copies</button><pre id="status" role="status"></pre><script type="module">const m=document.getElementById("manifest"),f=document.getElementById("files"),s=document.getElementById("status"),b=document.getElementById("start");async function post(payload){const r=await fetch(location.pathname,{method:"POST",headers:{"x-plotpickle-action":"library-playback-v1"},body:payload}),j=await r.json();if(!r.ok||!j.verified)throw Error(j.error||"Private import not verified");return j}b.onclick=async()=>{b.disabled=true;try{const manifest=JSON.parse(await m.files[0].text()),files=[...f.files],{media,...pin}=manifest;if(files.length!==media.length)throw Error("All original files required");let n=0;for(const item of media){const file=files.find(x=>x.name===item.name);if(!file)throw Error("Original file missing: "+item.name);const form=new FormData();form.append("pin",JSON.stringify(pin));form.append("record",JSON.stringify(item));form.append("file",file);s.textContent="Verifying "+(n+1)+" of "+media.length+": "+item.name;await post(form);n++;s.textContent="Verified "+n+" of "+media.length}const final=new FormData();final.append("finalize",JSON.stringify(manifest));s.textContent=JSON.stringify(await post(final),null,2)}catch(e){s.textContent="Stopped safely: "+e.message}finally{b.disabled=false}}</script>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'private,no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"}});
 if(request.method!=='POST'||request.headers.get('origin')!==url.origin||request.headers.get('x-plotpickle-action')!=='library-playback-v1')return json({error:'Same-origin authenticated import required'},403);
 try{if(Number(request.headers.get('content-length'))>17000000)throw Error('Oversized playback import');const form=await request.formData(),f=form.get('finalize');if(typeof f==='string'){if(f.length>100000)throw Error('Oversized manifest');return json(await finalizePlayback(env.BUCKET,uid,JSON.parse(f)))}const p=form.get('pin'),r=form.get('record'),file=form.get('file');if(typeof p!=='string'||typeof r!=='string'||p.length>2000||r.length>2000)throw Error('Invalid playback import');return json(await importPlaybackFile(env.BUCKET,uid,JSON.parse(p),JSON.parse(r),file))}catch(e){return json({error:e.message},400)}
}
