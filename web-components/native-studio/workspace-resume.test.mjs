import test from 'node:test';
import assert from 'node:assert/strict';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {sameActiveWorkspace} from './workspace-resume.mjs';
const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
const pin={projectId:'fictional-lantern',ppfSha256:'a'.repeat(64),sourceRevision:4,studioRevision:8};
const entry={projectId:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:4,catalogId:'f'.repeat(64),active:true};
const catalog=(change={})=>({schema:'plotpickle.project-catalog.v1',studioRevision:8,projects:[entry],...change});
test('fresh account-scoped revision, hash, exact selected catalogue entry, one active only',()=>{
 assert.equal(sameActiveWorkspace(pin,catalog(),entry.catalogId),true);
 for(const c of [
  catalog({studioRevision:9}),catalog({schema:'untrusted'}),catalog({projects:[]}),
  catalog({projects:[{...entry,active:false}]}),catalog({projects:[{...entry,projectId:'different'}]}),
  catalog({projects:[{...entry,sourceRevision:5}]}),catalog({projects:[{...entry,ppfSha256:'b'.repeat(64)}]}),
  catalog({projects:[entry,{...entry,catalogId:'e'.repeat(64)}]})
 ])assert.equal(sameActiveWorkspace(pin,c,entry.catalogId),false);
 assert.equal(sameActiveWorkspace(pin,catalog(),'wrong'),false);
 assert.equal(sameActiveWorkspace(null,catalog()),false);
});
function setup(refresh,page='Storyboard'){
 const start=html.indexOf('const __ppSameActiveWorkspace='),end=html.indexOf('function nc(e)',start);
 assert.ok(start>=0&&end>start);
 const status={textContent:''},dom={},scope={act:4,sequence:11,block:22,mini:4},shot={shot:25,scopeKey:'Act IV / Block 22 / Mini 4',draft:'keep'};
 const app=new Function('refresh','pin','page','status','dom','scope','shot',`
 let J={pin},Bt={...pin},Tt=pin,sc="Editor",G=shot,Qt={value:4},Ls=()=>{},ue=false,oe=false,Ms=1,Re=page;
 const Ae={refresh},Dh=[["Edit",["Editor","Voices"]]],views=[],renders=[],asks=[];
 const __ppNav={pendingRoute:()=>null,consume:f=>f,valid:v=>["StoryMap","Editor","Voices"].includes(v),sync(){},ask:(route,button,origin)=>asks.push({route,origin})};
 function F(s){return s==="#prodCatalogStatus"?status:(dom[s]??={classList:{remove(){}}});}
 const Ns=v=>views.push(v),br=v=>renders.push(v);
 ${html.slice(start,end)}
 return {resume:__ppResumeCached,state:()=>({J,Tt,G,oe,ue,sc,views,renders,asks}),navigate:p=>{Re=p;Ms++;oe=false}};
 `)(refresh,pin,page,status,dom,scope,shot);
 return {app,status,dom,scope,shot};
}
test('warm Home→Storyboard uses one light catalogue read, restores view and shot without a full workspace fetch',async()=>{
 let calls=0;const f=setup(async()=>{calls++;return catalog()});
 assert.equal(await f.app.resume(),true);
 assert.equal(calls,1);assert.deepEqual(f.app.state().views,['Editor']);
 assert.equal(f.app.state().G,f.shot);assert.equal(f.app.state().J.pin,pin);
 assert.equal(f.app.state().ue,true);assert.equal(f.dom['#page'].hidden,true);
 assert.match(f.status.textContent,/restoring your workspace/);
});
test('same-story Library resume and repeated clicks coalesce',async()=>{
 let resolve,calls=0;
 const f=setup(()=>{calls++;return new Promise(r=>resolve=r)},'Library');
 const first=f.app.resume(entry.catalogId),second=f.app.resume(entry.catalogId);
 assert.equal(calls,1);resolve(catalog());assert.equal(await first,true);assert.equal(await second,true);
 assert.deepEqual(f.app.state().views,['Editor']);
});
test('changed source or failed verification discards cached workspace and keeps selector',async()=>{
 for(const refresh of [async()=>catalog({studioRevision:9}),async()=>{throw Error('offline')}]){
  const f=setup(refresh);assert.equal(await f.app.resume(),false);assert.equal(f.app.state().J,null);
  assert.equal(f.app.state().oe,false);assert.deepEqual(f.app.state().views,[]);
  assert.match(f.status.textContent,/changed|Could not verify/);
 }
});
test('late response after leaving does not reopen or discard a different screen',async()=>{
 let resolve;const f=setup(()=>new Promise(r=>resolve=r));
 const job=f.app.resume();f.app.navigate('Home');resolve(catalog());
 assert.equal(await job,false);assert.deepEqual(f.app.state().views,[]);assert.equal(f.app.state().J.pin,pin);
});
test('automatic route retains guarded warm resume; explicit library resume checks exact source and starts StoryMap',()=>{
 assert.match(html,/e==="Storyboard"&&J&&Bt&&Ae&&!__ppIsolated.active\(\)\?__ppResumeCached\(\):Zg\(\)/);
 assert.match(html,/r==="resume"\|\|r==="resume-saved"\)\{await Ae.refresh\(\)/);
 assert.match(html,/String\(target.sourceRevision\)!==e.dataset.prodSourceRevision\|\|target.ppfSha256!==e.dataset.prodSourceSha/);
 assert.match(html,/await Ae.verify\(i\).*?r="open"/);
 assert.match(html,/Loading and verifying story workspace/);
 assert.match(html,/Ms!==ppResumeEpoch\|\|!\["Library","Storyboard"\].includes\(Re\)/);
 assert.match(html,/data-view="StoryMap"[^;]*eh\("StoryMap"\)/);
});

test('explicit warm workspace route from Learn coalesces and last requested destination wins',async()=>{
 let calls=0,resolve;const f=setup(()=>{calls++;return new Promise(r=>resolve=r)},'Learn');
 const first=f.app.resume(undefined,'Editor'),second=f.app.resume(undefined,'Voices');assert.equal(calls,1);resolve(catalog());
 assert.equal(await first,true);assert.equal(await second,true);assert.deepEqual(f.app.state().views,['Voices']);assert.equal(f.app.state().G,f.shot);
});
test('stale explicit warm route asks for selection, does not reopen and preserves original global view',async()=>{
 const f=setup(async()=>catalog({studioRevision:9}),'Home');assert.equal(await f.app.resume(undefined,'Editor'),false);
 assert.deepEqual(f.app.state().asks,[{route:'Editor',origin:'Home'}]);assert.deepEqual(f.app.state().views,[]);assert.equal(f.app.state().J,null);
});
