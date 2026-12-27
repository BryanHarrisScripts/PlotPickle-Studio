// Local fault injection only. The private native Site uses the real signed-in worker and storage.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {inspect,prepareStep,placements} from './fixture-steps.mjs';
const need=name=>{if(!process.env[name])throw Error(name+' must identify the private synthetic fixture');return resolve(process.env[name])};
const moduleAt=name=>import(pathToFileURL(join(need('QA318_HOST'),'runtime',name)).href);
const {default:app}=await moduleAt('studio.mjs'),{createProductionNativeWorker}=await moduleAt('native/production-native-worker.mjs');
const {default:panel}=await moduleAt('native/native-panel.mjs');
const engine=createProductionNativeWorker(app,panel);
export const data=JSON.parse(readFileSync(need('QA318_MAP')));
export const storage=need('QA318_CACHE');
mkdirSync(storage,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const flags={};
export const owner='fictional-qa-318',stateKey='studio/v1/'+owner+'/third-bell.json',lockKey='studio-controls/v1/'+owner+'/write-lock.json';
export class Store{
 constructor(seed=[]){this.rows=new Map(seed);this.hooks={};this.log=[]}
 clone(){return new Store(this.rows)}
 report(op,key){this.log.push({op,key});this.hooks[op]?.(key,this)}
 val(k){const o=this.rows.get(k);return o?.blob?readFileSync(join(storage,o.blob),'utf8'):o?.text}
 json(k){const value=this.val(k);return value?JSON.parse(value):null}
 replace(k,body,version=crypto.randomUUID()){
  const text=typeof body==='string'?body:JSON.stringify(body),etag=hash(text),size=Buffer.byteLength(text);
  const meta={key:k,size,etag,version,uploaded:new Date()};
  if(size>1100000||k.includes('/media/')||k.includes('/audio/')){
   if(!existsSync(join(storage,etag)))writeFileSync(join(storage,etag),text);
   this.rows.set(k,{...meta,blob:etag});
  }else this.rows.set(k,{...meta,text});
  return meta;
 }
 async head(k){
  this.report('head',k);const o=this.rows.get(k);if(!o)return null;
  const {text,blob,...m}=o;return m;
 }
 async get(k){
  this.report('get',k);const m=await this.head(k);if(!m)return null;
  const text=this.val(k);
  return {...m,text:async()=>text,json:async()=>JSON.parse(text),arrayBuffer:async()=>new TextEncoder().encode(text).buffer};
 }
 async put(k,v,opts={}){
  this.report('beforePut',k);
  const old=this.rows.get(k),c=opts.onlyIf;
  if((c?.etagMatches&&c.etagMatches!==old?.etag)||(old&&c?.etagDoesNotMatch==='*'))return null;
  const meta=this.replace(k,v);this.report('afterPut',k);return meta;
 }
 async list({prefix='',limit=1000,cursor}={}){
  this.report('list',prefix);
  const all=Array.from(this.rows.keys()).filter(k=>k.startsWith(prefix)).sort(),start=Number(cursor??0);
  const objects=await Promise.all(all.slice(start,start+limit).map(k=>this.head(k)));
  return {objects,truncated:all.length>start+limit,cursor:String(start+limit)};
 }
 async delete(k){this.report('beforeDelete',k);this.rows.delete(k);this.report('afterDelete',k)}
}
export const snapshot=(store,name)=>writeFileSync(join(storage,name+'.json'),JSON.stringify([...store.rows]));
export const restore=name=>new Store(JSON.parse(readFileSync(join(storage,name+'.json'))));
export function rig(bucket=new Store(),uid=owner){
 const timings=[];
 async function call(name,args={},user=uid){
  const t=performance.now();
  const body=JSON.stringify({jsonrpc:'2.0',id:42,method:'tools/call',params:{name,arguments:args}});
  const headers={'content-type':'application/json'};
  if(user)headers['oai-authenticated-user-id']=user;
  const res=await engine.fetch(new Request('https://synthetic.invalid/mcp',{method:'POST',headers,body}),{BUCKET:bucket});
  const text=await res.text(),r=JSON.parse(text);
  const item={name,ms:Math.round(performance.now()-t),sent:Buffer.byteLength(body),received:Buffer.byteLength(text)};
  timings.push(item);
  if(!res.ok||!r.result?.structuredContent||r.result.isError)throw Error(name+': '+(r.result?.content?.[0]?.text||r.error?.message||text).slice(0,320));
  return r.result.structuredContent;
 }
 return {bucket,call,timings};
}
export async function seed(rig){
 const {call,bucket}=rig;
 let p={},last='';
 for(let i=0;i<180;i++){
  p=await prepareStep(call,data,{confirmed:true,batchId:p.batchId,next:p.next});
  if(last!==p.phase||p.next%20===0||p.prepared&&p.prepared%10===0){
   console.log('fixture',i,p.phase,p.revision,p.next??p.prepared??0);last=p.phase;
  }
  if(p.phase==='scene'){snapshot(bucket,'opening');return p;}
  if(p.phase==='sound'&&p.prepared===0)snapshot(bucket,'registered');
  if(p.phase==='opening'&&!p.locks)snapshot(bucket,'unlocked');
 }
 throw Error('Preparation took too many steps');
}
export async function approve(rig,to=113){
 const {call}=rig,payload=placements(data,await call('studio_get_state'),to);
 const preview=await call('studio_plan_scene_save',payload);
 const next=await call('studio_authorize_scene_save',{...payload,planId:preview.planId,confirmed:true});
 return {payload,preview,ref:preview.ref,next};
}
export async function advance(rig,ref){
 let p=await rig.call('studio_scene_save_status',ref);
 for(let i=0;i<155&&p.stage==='verifying';i++)p=await rig.call('studio_advance_scene_save',ref);
 if(p.stage!=='ready')throw Error('Expected ready, got '+p.stage);
 return p;
}
export const openSnapshot=(name='opening')=>rig(restore(name));
export function stats(timings){
 const rows={};for(const t of timings){const name=t.name.replace('studio_',''),r=rows[name]??={count:0,totalMs:0,maxMs:0,maxSent:0,maxReceived:0};
  r.count++;r.totalMs+=t.ms;r.maxMs=Math.max(r.maxMs,t.ms);r.maxSent=Math.max(r.maxSent,t.sent);r.maxReceived=Math.max(r.maxReceived,t.received);}
 return rows;
}
