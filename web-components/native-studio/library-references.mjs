const text=new TextEncoder();
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const kinds=new Set(['narration','opening','narrated-cut','silent-cut','motion']);
const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.slice().sort().join(',');
const key=(uid,pin)=>'studio-library/v1/'+encodeURIComponent(uid)+'/'+encodeURIComponent(pin.projectId)+'/'+pin.ppfSha256+'/references.json';
const range=(n,max)=>n===null||(Number.isInteger(n)&&n>=1&&n<=max);
export function validateMediaReferences(media){
 if(!Array.isArray(media)||media.length>100)throw Error('Invalid scoped media list');
 const seen=new Set();
 return media.map(m=>{
  if(!exact(m,['name','url','mime','bytes','kind','block','mini','shot','linked'])||typeof m.name!=='string'||!m.name||m.name.length>240||/[\\/\u0000-\u001f]/.test(m.name)||!kinds.has(m.kind)||!Number.isSafeInteger(m.bytes)||m.bytes<1||m.bytes>500000000||!range(m.block,24)||!range(m.mini,4)||!range(m.shot,25)||m.linked!==false)throw Error('Invalid detached reference');
  if(!['audio/mpeg','audio/wav','video/mp4'].includes(m.mime)||(m.kind==='narration'?!m.mime.startsWith('audio/'):m.mime!=='video/mp4'))throw Error('Invalid media type');
  if(m.kind==='motion'&&(!m.block||!m.mini||!m.shot))throw Error('Shot scope required');
  if(['silent-cut','narrated-cut'].includes(m.kind)&&(!m.block||!m.mini||m.shot!==null))throw Error('Mini-block scope required');
  const u=new URL(m.url);if(u.origin!=='https://chatgpt.com'||u.pathname!=='/library'||u.username||u.password||u.hash||u.searchParams.get('account_id')!=='personal'||!/^libfile_[a-z0-9]+$/.test(u.searchParams.get('file_id')||'')||[...u.searchParams.keys()].sort().join(',')!=='account_id,file_id')throw Error('Only native private Library links permitted');
  if(seen.has(u.href))throw Error('Duplicate reference');seen.add(u.href);
  return {...m,url:u.href,linked:false};
 });
}
export async function readLibraryReferences(bucket,uid,pin){
 if(!bucket||!uid||!hex(pin.ppfSha256))return [];
 const found=await bucket.get(key(uid,pin));if(!found)return [];
 const parsed=await found.json();
 if(parsed.projectId!==pin.projectId||parsed.ppfSha256!==pin.ppfSha256||parsed.sourceRevision!==pin.sourceRevision)throw Error('Reference source pin mismatch');
 return validateMediaReferences(parsed.media);
}
export async function libraryReferenceImport(request,env){
 const u=new URL(request.url),uid=request.headers.get('oai-authenticated-user-id');if(u.pathname!=='/studio/library-reference-import')return null;
 if(!uid||!env?.BUCKET)return json({error:'Sign-in required'},401);
 if(request.method==='GET')return new Response('<!doctype html><html><meta charset="utf-8"><title>PlotPickle detached Library reference import</title><h1>Import existing private Library references</h1><p>This stores detached review references only. No PPF, timeline, source or Library changes.</p><input id="source" type="file" accept="application/json,.json"><button id="start">Verify and import references</button><pre id="status"></pre><script type="module">const source=document.getElementById("source"),start=document.getElementById("start"),out=document.getElementById("status");start.onclick=async()=>{try{if(!source.files[0])throw Error("Choose the verified manifest");let r=await fetch(location.pathname,{method:"POST",headers:{"content-type":"application/json","x-plotpickle-action":"library-references-v1"},body:await source.files[0].text()});out.textContent=JSON.stringify(await r.json(),null,2)}catch(e){out.textContent=e.message}}</script></html>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"}});
 if(request.method!=='POST'||request.headers.get('origin')!==u.origin||request.headers.get('x-plotpickle-action')!=='library-references-v1')return json({error:'Same-origin authenticated import required'},403);
 try{
 const raw=await request.text();if(text.encode(raw).length>100000)throw Error('Manifest too large');
 const data=JSON.parse(raw);
 if(!exact(data,['projectId','ppfSha256','sourceRevision','expectedRevision','media'])||typeof data.projectId!=='string'||!hex(data.ppfSha256)||!Number.isInteger(data.sourceRevision)||!Number.isInteger(data.expectedRevision))throw Error('Exact source pin required');
 const stateObject=await env.BUCKET.get('studio/v1/'+encodeURIComponent(uid)+'/third-bell.json'),state=stateObject&&await stateObject.json();
 if(!state||state.revision!==data.expectedRevision||state.project?.id!==data.projectId||state.project?.ppfSha256!==data.ppfSha256||state.project?.sourceRevision!==data.sourceRevision)throw Error('Source revision changed; import stopped');
 const media=validateMediaReferences(data.media),{expectedRevision,...record}=data,stored={...record,media};
 const path=key(uid,data),value=JSON.stringify(stored);
 let old=await env.BUCKET.get(path);if(old&&await old.text()!==value)throw Error('Different reference manifest already exists; import stopped');
 if(!old){await env.BUCKET.put(path,value,{onlyIf:{etagDoesNotMatch:'*'}});}
 const reopened=await env.BUCKET.get(path);if(!reopened||await reopened.text()!==value)throw Error('Independent manifest readback failed');
 return json({verified:true,sourceRevision:data.sourceRevision,studioRevision:state.revision,references:media.length,bytes:media.reduce((n,m)=>n+m.bytes,0),nativePpfModified:false,linkedTimeline:false});
 }catch(e){return json({error:e.message},400)}
}
