import test from 'node:test';
import assert from 'node:assert/strict';
import {libraryReferenceImport,readLibraryReferences,validateMediaReferences} from './library-references.mjs';
const pin={projectId:'fixture',ppfSha256:'a'.repeat(64),sourceRevision:53,expectedRevision:97},media=[{name:'fixture.mp4',url:'https://chatgpt.com/library?file_id=libfile_fixture123&account_id=personal',mime:'video/mp4',bytes:92,kind:'motion',block:1,mini:1,shot:1,linked:false}];
const state={revision:97,project:{id:'fixture',ppfSha256:pin.ppfSha256,sourceRevision:53}};
const data=()=>{const cache=new Map([['studio/v1/owner/third-bell.json',JSON.stringify(state)]]);const BUCKET={get:async k=>cache.has(k)?{text:async()=>cache.get(k),json:async()=>JSON.parse(cache.get(k))}:null,put:async(k,v)=>{if(cache.has(k))throw Error('existing');cache.set(k,v)}};return {cache,env:{BUCKET}}};
const req=(payload,uid='owner',origin='https://studio.example')=>new Request('https://studio.example/studio/library-reference-import',{method:'POST',headers:{'content-type':'application/json','x-plotpickle-action':'library-references-v1',origin,...(uid?{'oai-authenticated-user-id':uid}:{})},body:JSON.stringify(payload)});
test('Detached references keep exact pin and independent readback; no saved project writes',async()=>{
 const {cache,env}=data(); const before=cache.get('studio/v1/owner/third-bell.json');const r=await libraryReferenceImport(req({...pin,media}),env);assert.equal(r.status,200);const receipt=await r.json();assert.equal(receipt.verified,true);assert.equal(receipt.references,1);assert.equal(receipt.nativePpfModified,false);assert.equal(cache.get('studio/v1/owner/third-bell.json'),before);
 assert.deepEqual(await readLibraryReferences(env.BUCKET,'owner',pin),media);assert.deepEqual(await readLibraryReferences(env.BUCKET,'other',pin),[]);assert.equal((await libraryReferenceImport(req({...pin,media}),env)).status,200);
 const conflict=await libraryReferenceImport(req({...pin,media:[{...media[0],bytes:93}]}),env);assert.equal(conflict.status,400);
});
test('Reject foreign links, spoofed scope, malformed media, wrong origin, cross-account and stale revision',async()=>{
 const {cache,env}=data();assert.throws(()=>validateMediaReferences([{...media[0],url:'https://evil.example/'}]));assert.throws(()=>validateMediaReferences([{...media[0],shot:0}]));assert.throws(()=>validateMediaReferences([{...media[0],linked:true}]));
 assert.equal((await libraryReferenceImport(req({...pin,media},'owner','https://evil.example'),env)).status,403);
 assert.equal((await libraryReferenceImport(req({...pin,media},''),env)).status,401);
 assert.equal((await libraryReferenceImport(req({...pin,media},'other'),env)).status,400);
 assert.equal((await libraryReferenceImport(req({...pin,expectedRevision:96,media}),env)).status,400);assert.equal(cache.size,1);
});
