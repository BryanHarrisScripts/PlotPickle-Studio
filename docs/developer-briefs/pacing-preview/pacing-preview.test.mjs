import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createPacingPreview} from './pacing-preview.mjs';

const {estimate,check}=createPacingPreview();
const row=(id,type,text,sceneNumber=1,blockNumber=1,miniBlockNumber=1)=>({id,type,text,sceneNumber,blockNumber,miniBlockNumber});
const line=row('dialogue','dialogue','We can take the last ferry if you go now.');
const reveal=row('reveal','action','She opens the cabinet to reveal a second clock.');
const overlap=row('cross','action','While speaking, she crosses the room.');
const later=row('cross','action','Then she crosses the room.');
const shots=[{address:{block:1,miniBlock:1,shot:3},passageIds:['reveal']}];
const compare=rows=>estimate(rows,shots,9);
const fixture=(rows,sourceProps={})=>{
  const project={id:'fictional',sourceRevision:4};
  const sourceDocument=JSON.stringify({id:project.id,revision:project.sourceRevision,sourceEvidence:{screenplay:{passages:rows,...sourceProps}}});
  const sha=createHash('sha256').update(sourceDocument).digest('hex');
  const before={schema:'plotpickle.continue-checkpoint.v1',fingerprint:'a'.repeat(64),
    active:{projectId:project.id,sourceRevision:project.sourceRevision,ppfSha256:sha,studioRevision:7}};
  return {state:{project:{...project,ppfSha256:sha},revision:7,sourceDocument,shots},
    before,after:structuredClone(before),block:1,mini:1};
};
test('explicit sequential crossing takes longer than overlap in both estimates',()=>{
  const a=compare([line,overlap,reveal]), b=compare([line,later,reveal]);
  assert.ok(b.rangeSeconds.every((x,i)=>x>a.rangeSeconds[i]));
  assert.deepEqual(b.markers.map(({kind,passageId,shots})=>[kind,passageId,shots]),[['Reveal','reveal',[3]]]);
  assert.ok(b.markers[0].windowSeconds[0]>a.markers[0].windowSeconds[0]);
});
test('unclear adjacency widens the range, explicit boundaries prevent overlap',()=>{
  const a=compare([line,overlap]);
  const x=compare([line,row('cross','action','She crosses the room.')]);
  const y=compare([line,row('cut','transition','CUT TO:'),overlap]);
  assert.equal(x.unclearJoins,1); assert.equal(y.unclearJoins,0);
  assert.equal(a.rangeSeconds[0],x.rangeSeconds[0]); assert.ok(x.rangeSeconds[1]>a.rangeSeconds[1]);
  assert.ok(y.rangeSeconds[0]>a.rangeSeconds[0]);
});
test('speaker names and headings do not time or create false anchors',()=>{
  const x=compare([row('heading','scene-heading','INT. ROOM - DAY'),row('role','character','REVEAL')]);
  assert.equal(x.status,'unavailable'); assert.equal(x.rangeSeconds,null);assert.deepEqual(x.markers,[]);
});
test('the planning target compares but never rescales',()=>{
  assert.deepEqual(estimate([line,later],[],2).rangeSeconds,estimate([line,later],[],100).rangeSeconds);
  assert.equal(estimate([line,later],[],2).targetComparison,'likely over');
  assert.throws(()=>estimate([line],[],0),/positive/);
});
test('scope is one Mini-Block; exact saved hash and state are enforced',async()=>{
  const x=fixture([line,overlap,reveal,{...reveal,id:'outside',miniBlockNumber:2}]);
  const frozen=JSON.stringify(x);
  assert.deepEqual((await check(x)).markers.map(m=>m.passageId),['reveal']);
  assert.equal(JSON.stringify(x),frozen);
  for(const variant of [
    {...x,state:{...x.state,sourceDocument:x.state.sourceDocument+' '}},
    {...x,after:{...x.after,fingerprint:'b'.repeat(64)}},
    {...x,before:{...x.before,active:{...x.before.active,projectId:'another'}}},
  ]) await assert.rejects(check(variant));
});
test('missing or ambiguous coverage is partial without a target verdict',async()=>{
  const x=fixture([line,reveal,{...reveal,miniBlockNumber:2},row('unknown','unrecognized','Untimed item')]);
  const y=await check({...x,targetSeconds:25});
  assert.equal(y.status,'partial');assert.equal(y.targetComparison,null);assert.equal(y.unknownRows,1);assert.equal(y.markers.length,0);
  assert.ok(y.coverageWarning);
});
test('an explicitly concurrent reveal remains timed within its combined beat',()=>{
  const a=estimate([line,row('r','action','While speaking, she reveals a mark.')]);
  assert.equal(a.measuredBeats,1);
  assert.equal(a.markers[0].passageId,'r'); assert.equal(a.markers[0].windowSeconds[0],0);
  assert.ok(a.markers[0].windowSeconds[1]<=a.rangeSeconds[1]);
});
test('panel produces source-linked markers with only three read calls',async()=>{
  class Element {
    children=[]; style={}; events={}; textContent=''; value=''; isConnected=true; disabled=false;
    constructor(tag){this.tag=tag;}
    append(x){this.children.push(x);}
    setAttribute(){}
    replaceChildren(){this.children=[];}
    addEventListener(event,fn){this.events[event]=fn;}
    find(tag){return this.tag===tag?this:this.children.map(x=>x.find(tag)).find(Boolean);}
  }
  const original=globalThis.document;
  globalThis.document={createElement:tag=>new Element(tag)};
  try{
    const x=fixture([line,later,reveal]);const calls=[];
    const root=new Element('main');
    createPacingPreview().mount(root,x.state,1,1,async name=>{
      calls.push(name);return name==='studio_get_state'?x.state:x.before;
    },()=>x.state);
    await root.find('button').events.click();
    assert.deepEqual(calls,['studio_get_version_checkpoint','studio_get_state','studio_get_version_checkpoint']);
    assert.match(root.find('li').textContent,/Reveal.*reveal.*shot 3/);
    assert.equal(root.find('button').disabled,false);
  }finally{globalThis.document=original;}
});
test('workspace breadcrumb and preview can share the current shot address, not the saved opening',()=>{
  const address=createPacingPreview().workspaceAddress;
  const saved={block:1,miniBlock:1}, selected={block:1,miniBlock:3,shot:1};
  assert.equal(address(selected,saved),selected);
  assert.equal(address({block:6,miniBlock:2},selected).block,6);
  assert.equal(address({block:1,miniBlock:8},saved),saved);
  assert.equal(address(null,null),null);
});
