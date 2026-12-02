import assert from "node:assert/strict";
import {stateFor,composeComment,parseComment,loadPublishedState,publishDaily} from "./publisher.mjs";
const date="2026-11-28",report="<!-- PLOTPICKLE-RADAR-DAY:2026-11-28 -->\n# Radar";
const selection={selected:{learn:[{id:"github:1",fingerprint:"a",sourceUrl:"https://github.com/example/repo"}],create:[],produce:[]},technology:[]};
assert.deepEqual(parseComment(composeComment(report,stateFor(selection,date))),stateFor(selection,date));
const issues=[],comments=[];let writes=0;
const bot={login:"github-actions[bot]"};
const api={pages:async p=>p.startsWith("/issues?")?issues:comments,request:async(p,m,b)=>{
 if(p==="/issues"&&m==="POST"){writes++;const row={...b,number:1,user:bot};issues.push(row);return row;}
 if(p==="/issues/1/comments"&&m==="POST"){writes++;const row={...b,id:2,user:bot};comments.push(row);return row;}
 if(p==="/issues/comments/2")return comments[0];
 throw Error("Unexpected fixture path");
}};
assert.equal((await publishDaily(api,{date,report,selection})).status,"published");
assert.equal((await publishDaily(api,{date,report,selection})).status,"already-published");
assert.equal(writes,2);
const state=await loadPublishedState(api,"2027-05-01");assert.equal(state.previous[0].id,"github:1");assert.equal(state.alreadyPublished,false);
const renamed={...selection,selected:{learn:[{...selection.selected.learn[0],fingerprint:"new",sourceUrl:"https://github.com/renamed/repo"}],create:[],produce:[]}};
await assert.rejects(()=>publishDaily(api,{date:"2027-05-01",report:"<!-- PLOTPICKLE-RADAR-DAY:2027-05-01 -->\n# Radar",selection:renamed}),/Previously published OSS/);
assert.equal(writes,2);
comments.push({body:"<!-- PLOTPICKLE-RADAR-DAY:2026-11-29 -->",user:bot});await assert.rejects(()=>loadPublishedState(api,"2026-11-29"),/missing identity state/);comments.pop();
const legacy={ids:new Set(["github:999"]),urls:new Set(["https://github.com/legacy/alias"])};
const migrated={...selection,selected:{learn:[{id:"github:999",fingerprint:"new",sourceUrl:"https://github.com/new/alias"}],create:[],produce:[]}};
await assert.rejects(()=>publishDaily(api,{date:"2027-05-01",report:"<!-- PLOTPICKLE-RADAR-DAY:2027-05-01 -->\n# Radar",selection:migrated,legacyHistory:legacy}),/Previously published OSS/);
comments.push({...comments[0],user:{login:"other"}});assert.equal((await loadPublishedState(api,date)).alreadyPublished,true);
comments.push(comments[0]);await assert.rejects(()=>loadPublishedState(api,date),/Duplicate published/);
console.log("Radar publisher fixtures passed: same-day idempotency, public state, readback, duplicate rejection.");
