import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {prepareFixtureStep,fixtureStatus,verifyFixturePlan} from './longfilm-fixture-controller.mjs';
const root=process.env.PLOTPICKLE_LONGFILM_KIT, file=process.env.PLOTPICKLE_LONGFILM_FIXTURE;
assert.ok(root&&file,'Use staged isolated release kit and verified fixture manifest.');
const f=JSON.parse(readFileSync(file,'utf8'));
const {default:app}=await import(pathToFileURL(resolve(root,'runtime/studio.mjs')).href);
function bucket(){let seq=1;const rows=new Map();let quota=false;return {rows,fail:v=>quota=v,BUCKET:{async get(k){const v=rows.get(k);return v&&{etag:v.etag,json:async()=>JSON.parse(v.text),text:async()=>v.text}},async head(k){return rows.get(k)&&{etag:rows.get(k).etag}},async list({prefix}){return {objects:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async put(k,text,opt={}){if(quota&&k.includes('/receipts/'))throw Error('Fictional quota stop');const old=rows.get(k),guard=opt.onlyIf;if(guard?.etagDoesNotMatch==='*'&&old||guard?.etagMatches&&old?.etag!==guard.etagMatches)return null;const etag='etag-'+seq++;rows.set(k,{text,etag});return {etag}},async delete(k){rows.delete(k)}}}}
test('bounded single-action fictional setup, interruption and exact existing parent/segment identities',async()=>{
 const b=bucket(),env={BUCKET:b.BUCKET};
 const forUser=uid=>async(name,args={})=>{
  const response=await app.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':uid},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env);
  const out=(await response.json()).result;assert.ok(!out.isError&&out.structuredContent,JSON.stringify(out).slice(0,600));return out.structuredContent;
 };
 const call=forUser('isolated-30min-owner');await assert.rejects(prepareFixtureStep(call,f,false),/approval/);
 assert.equal((await fixtureStatus(call,f)).phase,'empty');
 await prepareFixtureStep(call,f,true);
 b.fail(true);await assert.rejects(prepareFixtureStep(call,f,true),/quota/);b.fail(false);
 assert.equal((await fixtureStatus(call,f)).registered,0);
 let s;for(let i=0;i<100;i++){s=await prepareFixtureStep(call,f,true);if(s.phase!=='staging')console.log(JSON.stringify(s));if(s.done)break;}
 assert.ok(s.done);assert.equal(s.frames,43200);assert.equal(s.placed,387);assert.equal(s.registered,388);
 const original=await call('studio_get_state'),p=await verifyFixturePlan(call,f);
 assert.equal(p.plan.segments.length,24);assert.equal(p.plan.source.fingerprint,f.parentFingerprint);
 assert.deepEqual(await call('studio_get_state'),original);
 assert.equal((await fixtureStatus(forUser('isolated-other'),f)).phase,'empty');
});
