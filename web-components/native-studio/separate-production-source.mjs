// Separate approved production-source adoption. Reuses the verified projection
// and original source-only engine, never its account-level unwrapped storage.
import {verifyApprovedFountainProjection} from './separate-production-fountain-qa.mjs';
import {canSaveSourceOnly} from './source-only-import.mjs';
import {readDraftPpf} from './screenplay-source.mjs';
const enc=new TextEncoder(),bytes=x=>enc.encode(x).length;
const sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...k].sort().join(',');
const identity=x=>typeof x==='string'&&x===x.trim()&&x.length>0&&x.length<=200&&!/[\x00-\x1f\x7f]/.test(x);
const int=x=>Number.isSafeInteger(x)&&x>=0,hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const pinKeys=['projectId','sourceRevision','ppfSha256'];
const pin=p=>exact(p,pinKeys)&&identity(p.projectId)&&int(p.sourceRevision)&&hex(p.ppfSha256);
const same=(a,b)=>a?.projectId===b?.projectId&&a?.sourceRevision===b?.sourceRevision&&a?.ppfSha256===b?.ppfSha256;
const stable=JSON.stringify, schema='plotpickle.separate-production-source.v1';
const pinSchema={type:'object',properties:{projectId:{type:'string',maxLength:200,minLength:1},sourceRevision:{type:'integer',minimum:0},ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'}},required:pinKeys,additionalProperties:false};
const scope={originalPin:pinSchema,expectedScreenplayRevision:{type:'integer',minimum:0},expectedScreenplaySha256:{type:'string',pattern:'^[a-f0-9]{64}$'}};
const pair={...scope,expectedWorkspaceRevision:{type:'integer',minimum:0},acceptedPin:pinSchema,acceptedSourceText:{type:'string',maxLength:2000000},acceptedFdxText:{type:'string',maxLength:2000000}};
const tool=(name,title,description,props,write=false)=>({name,title,description,inputSchema:{type:'object',properties:props,required:Object.keys(props),additionalProperties:false},annotations:{readOnlyHint:!write,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}});
export const separateProductionTools=[
 tool('studio_preview_separate_production_source','Review approved production source','Read-only verify creator-selected exact PPF and FDX against the current approved separate screenplay. No storage, switch, artwork, or timeline edits.',pair),
 tool('studio_accept_separate_production_source','Accept approved production source','Explicit creator-confirmed source-only separate production adoption. Exact PPF and FDX bytes, screenplay and workspace revisions, independently verified in a separate storage namespace. No legacy switch, shot lock, generation or render.',{...pair,confirmed:{type:'boolean',const:true}},true),
 tool('studio_read_separate_production_state','Reopen accepted production source','Read only the source-pinned accepted separate production state for this approved screenplay revision. No legacy fallback, writes or render.',scope)
];
export const separateProductionNames=new Set(separateProductionTools.map(t=>t.name));
export const PRODUCTION_PAIR_BYTES=2000000,PRODUCTION_REQUEST_BYTES=2500000;
const boundary={legacyProjectModified:false,legacyFenceModified:false,originalSourceModified:false,activeProjectSwitched:false,nativePpfModified:false,providerJobSubmitted:false,renderAttached:false};
export async function scopedProductionBucket(bucket,uid,prefix){
 const families=['studio/v1/','studio-controls/v1/'].map(x=>x+encodeURIComponent(uid)+'/');
 const key=k=>{if(typeof k!=='string'||!families.some(x=>k.startsWith(x))||/\.\.|\\|[\x00-\x1f]/.test(k))throw Error('Unexpected separate engine storage namespace');return prefix+k;};
 return Object.freeze({get:k=>bucket.get(key(k)),put:(k,v,o)=>bucket.put(key(k),v,o),delete:k=>bucket.delete(key(k)),async list(o){if(!o?.prefix)throw Error('Unscoped engine list forbidden');const r=await bucket.list({...o,prefix:key(o.prefix)});if(!Array.isArray(r?.objects)||r.objects.some(x=>!x.key.startsWith(prefix)))throw Error('Unexpected engine list result');return {...r,objects:r.objects.map(x=>({...x,key:x.key.slice(prefix.length)}))};}});
}
export async function handleSeparateProduction({name,args,uid,bucket,readOriginal,callScoped,requestBytes}){
 if(!separateProductionNames.has(name)||!identity(uid)||!bucket?.get||!bucket?.put||!bucket?.list||!bucket?.delete||typeof readOriginal!=='function'||typeof callScoped!=='function')throw Error('Signed-in separate production storage required');
 if(!int(requestBytes)||requestBytes>PRODUCTION_REQUEST_BYTES)throw Error('Separate production request exceeds 2.5 MB');
 const reader=name===separateProductionTools[2].name,write=name===separateProductionTools[1].name;
 if(!exact(args,Object.keys(reader?scope:write?{...pair,confirmed:true}:pair))||!pin(args.originalPin)||!int(args.expectedScreenplayRevision)||!hex(args.expectedScreenplaySha256)||write&&args.confirmed!==true)throw Error('Exact separate screenplay scope and creator confirmation required');
 const {originalPin,expectedScreenplayRevision,expectedScreenplaySha256}=args;
 const prefix='studio-separate-production/v1/'+encodeURIComponent(uid)+'/'+await sha(originalPin.projectId)+'/'+originalPin.sourceRevision+'-'+originalPin.ppfSha256+'/'+expectedScreenplayRevision+'-'+expectedScreenplaySha256+'/';
 const key=prefix+'binding.json';
 async function original(){const o=await readOriginal(originalPin),s=o.creative?.sections?.Screenplay;if(!o.readbackVerified||!same(o.story,originalPin)||s?.status!=='approved'||s.approved?.revision!==s.revision||s.approved?.contentSha256!==s.contentSha256||s.revision!==expectedScreenplayRevision||s.contentSha256!==expectedScreenplaySha256||typeof s.content?.text!=='string')throw Error('Exact approved screenplay changed; reopen separate story');return {o,s};}
 async function representation(b){const {s}=await original();const r=await verifyApprovedFountainProjection(s.content.text,JSON.parse(b.acceptedSourceText),b.acceptedFdxText);if(await sha(b.acceptedSourceText)!==b.acceptedPin.ppfSha256||await sha(b.acceptedFdxText)!==r.fdxSha256)throw Error('Exact accepted source fingerprint differs');return r;}
 async function opened(){const object=await bucket.get(key);if(!object)return null;if(!object.etag)throw Error('Production binding readback missing');const b=await object.json();if(!exact(b,['schema','state','uid','originalPin','workspaceRevision','screenplayRevision','screenplaySha256','acceptedPin','acceptedSourceText','acceptedFdxText','representation'])||b.schema!==schema||!['pending','ready'].includes(b.state)||b.uid!==uid||!same(b.originalPin,originalPin)||b.screenplayRevision!==expectedScreenplayRevision||b.screenplaySha256!==expectedScreenplaySha256||!pin(b.acceptedPin)||b.acceptedPin.projectId!==originalPin.projectId||b.acceptedPin.sourceRevision<=originalPin.sourceRevision||!int(b.workspaceRevision)||typeof b.acceptedSourceText!=='string'||typeof b.acceptedFdxText!=='string'||bytes(b.acceptedSourceText)+bytes(b.acceptedFdxText)>PRODUCTION_PAIR_BYTES||stable(await representation(b))!==stable(b.representation))throw Error('Separate production binding differs; no retry or legacy fallback');return {b,etag:object.etag};}
 async function scoped(b){return scopedProductionBucket(bucket,uid,prefix+'engine/'+b.acceptedPin.sourceRevision+'-'+b.acceptedPin.ppfSha256+'/');}
 async function verifyState(b){await original();const state=await callScoped(await scoped(b),'studio_get_state',{});if(!same({projectId:state.project?.id,sourceRevision:state.project?.sourceRevision,ppfSha256:state.project?.ppfSha256},b.acceptedPin)||state.sourceDocument!==b.acceptedSourceText||state.timeline?.fps!==24||!Array.isArray(state.shots)||state.shots.length!==0||!exact(state.timeline.tracks,['video','dialogue','action','foley','ambience','music'])||Object.values(state.timeline.tracks).some(x=>!Array.isArray(x)||x.length!==0)||state.timeline.render)throw Error('Exact empty separate production state not independently reopened');return state;}
 const receipt=(b,s,alreadyAccepted)=>({...boundary,readbackVerified:true,originalPin:b.originalPin,acceptedPin:b.acceptedPin,screenplayRevision:b.screenplayRevision,screenplaySha256:b.screenplaySha256,acceptedWorkspaceRevision:b.workspaceRevision,representation:b.representation,engineRevision:s.revision,fps:24,verifiedClips:0,alreadyAccepted,initialEditorReady:true});
 if(reader){await original();const checked=await opened();if(!checked)return {...boundary,readbackVerified:true,initialEditorReady:false,status:'NOT_ACCEPTED'};if(checked.b.state!=='ready')throw Error('Production acceptance is pending; no auto-retry');const state=await verifyState(checked.b),fresh=await opened();if(fresh?.etag!==checked.etag)throw Error('Production binding changed during reopen');return receipt(checked.b,state,true);}
 const {acceptedPin,acceptedSourceText,acceptedFdxText,expectedWorkspaceRevision}=args;
 if(!pin(acceptedPin)||acceptedPin.projectId!==originalPin.projectId||acceptedPin.sourceRevision<=originalPin.sourceRevision||!int(expectedWorkspaceRevision)||typeof acceptedSourceText!=='string'||typeof acceptedFdxText!=='string'||!acceptedSourceText||!acceptedFdxText||acceptedSourceText.startsWith('\uFEFF')||acceptedFdxText.startsWith('\uFEFF')||bytes(acceptedSourceText)+bytes(acceptedFdxText)>PRODUCTION_PAIR_BYTES)throw Error('Exact UTF-8 source pair must be within 2 MB');
 const doc=JSON.parse(acceptedSourceText);readDraftPpf(doc);if(!canSaveSourceOnly(doc)||!identity(doc.title)||doc.id!==acceptedPin.projectId||doc.revision!==acceptedPin.sourceRevision||await sha(acceptedSourceText)!==acceptedPin.ppfSha256)throw Error('Accepted PPF identity or fingerprint differs');
 const {o}=await original();if(o.creative.revision!==expectedWorkspaceRevision)throw Error('Separate workspace revision changed; review again');
 const b={schema,state:'pending',uid,originalPin,workspaceRevision:expectedWorkspaceRevision,screenplayRevision:expectedScreenplayRevision,screenplaySha256:expectedScreenplaySha256,acceptedPin,acceptedSourceText,acceptedFdxText,representation:null};b.representation=await representation(b);
 const current=await opened();if(current){if(current.b.state!=='ready')throw Error('Production acceptance is pending; no auto-retry');if(stable({...current.b,state:'pending',workspaceRevision:expectedWorkspaceRevision})!==stable(b))throw Error('Different accepted source exists for this screenplay; no overwrite');const state=await verifyState(current.b);return receipt(current.b,state,true);}
 if(!write)return {...boundary,readOnly:true,readbackVerified:true,originalPin,acceptedPin,screenplayRevision:expectedScreenplayRevision,screenplaySha256:expectedScreenplaySha256,acceptedWorkspaceRevision:expectedWorkspaceRevision,representation:b.representation,rawBytes:bytes(acceptedSourceText)+bytes(acceptedFdxText),requestBytes,initialEditorReady:false};
 const metadata={contentType:'application/json',cacheControl:'private, no-store'};
 if(!await bucket.put(key,stable(b),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:metadata}))throw Error('Concurrent production acceptance; reopen');
 const pending=await opened();if(!pending||stable(pending.b)!==stable(b))throw Error('Pending production source readback differs');
 const isolated=await scoped(b),initial=await callScoped(isolated,'studio_get_state',{});if(initial.project||initial.revision!==0)throw Error('Separate production namespace is not empty');
 await original();await callScoped(isolated,'studio_save_source_only_project',{...acceptedPin,expectedRevision:0,sourceText:acceptedSourceText,confirmed:true});
 const state=await verifyState(b),ready={...b,state:'ready'};
 if(!await bucket.put(key,stable(ready),{onlyIf:{etagMatches:pending.etag},httpMetadata:metadata}))throw Error('Production acceptance finalization changed; no auto-retry');
 const final=await opened();if(!final||stable(final.b)!==stable(ready))throw Error('Production source readback differs');await verifyState(ready);return receipt(ready,state,false);
}
