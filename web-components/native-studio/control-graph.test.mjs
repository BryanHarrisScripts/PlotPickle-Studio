import {test} from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import graph from './knowledge-data.mjs';
import {selectKnowledge} from './knowledge-retrieval.mjs';
import {controlGraphProjection,packControlGraph,unpackControlGraph,mountControlGraph,controlGraphStyles} from './control-graph.mjs';

class El {
 constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.events={};this.attributes={};this.value='';this.textContent=''}
 append(...xs){this.children.push(...xs);if(this.tagName==='select'&&!this.value)this.value=xs[0].value}
 replaceChildren(...xs){this.children=[];this.append(...xs)}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,fn){this.events[k]=fn}
 focus(){}
 remove(){}
}
const doc={createElement(tag){return new El(tag,this)}};
const descendants=n=>[n,...n.children.flatMap(descendants)];
const find=(n,label)=>descendants(n).find(x=>x.textContent===label);
const text=n=>descendants(n).map(x=>x.textContent).join(' ');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('shared projection preserves relationships without private overlays or duplicated content',()=>{
 const p=controlGraphProjection({...graph,ownerEvidence:{secret:'never-copy'},nodes:graph.nodes.map(n=>({...n,ownerEvidence:{secret:'never-copy'}}))});
 assert.equal(p.nodes.length,graph.nodes.length+4);
 assert.deepEqual(p.edges.slice(0,graph.edges.length),graph.edges.map(e=>({from:e.from,to:e.to,type:e.type,status:e.status})));
 assert.ok(p.edges.slice(graph.edges.length).every(e=>['optional-reference:behavioral-design-storytelling','optional-reference:editorial-attention','optional-reference:action-lines-to-cinematic-decisions','optional-reference:opening-titles-and-musical-identity'].includes(e.to)));
 assert.equal(p.books.length,24);
 assert.equal(p.coverage.studyIndividual,68);
 assert.equal(p.coverage.studySynthesisOnly,32);
 const json=JSON.stringify(p);
 assert.ok(json.length<810000);
 assert.ok(!json.includes('never-copy'));
 assert.ok(!('summary' in p.nodes.find(n=>n.type==='lesson')));
 assert.ok(controlGraphStyles.includes('--accent,#b69bd9'));
});

test('stringified mount opens read-only graph and authenticates retrieval evidence',async()=>{
 const root=doc.createElement('div');const p=controlGraphProjection(graph);let calls=0;
 const mount=Function('return ('+mountControlGraph.toString()+')')();
 mount(root,p,async args=>{calls++;assert.equal(args.stage,'Develop');return selectKnowledge(graph,args)});
 assert.equal(calls,0);
 assert.ok(text(root).includes('Retrieved references are not proof'));
 find(root,'Monologue').events.click();
 await tick();
 assert.equal(calls,1);
 assert.ok(text(root).includes('Candidate references'));
 assert.ok(text(root).includes('Matched concepts'));
 assert.ok(text(root).includes('Not applied to any story'));
 find(root,'24 Books / StoryMap').events.click();
 assert.ok(text(root).includes('Act IV'));
 assert.ok(text(root).includes('24 Publishing'));
 find(root,'Coverage').events.click();
 assert.ok(text(root).includes('68'));
 assert.ok(text(root).includes('32'));
 assert.ok(text(root).includes('97/100'));
 find(root,'Browse resources').events.click();
 assert.ok(text(root).includes('1544 resources'));
 const query=descendants(root).find(x=>x.attributes['aria-label']==='Search graph resources');
 query.value='The Matrix';query.events.input();
 assert.ok(text(root).includes('The Matrix'));
});

test('stale or invalid host responses do not display candidates',async()=>{
 const root=doc.createElement('div');mountControlGraph(root,controlGraphProjection(graph),async()=>({commit:'stale',groups:{lesson:[{id:'bad',title:'Unverified'}]}}));
 find(root,'Monologue').events.click();await tick();
 assert.ok(text(root).includes('could not be verified'));
 assert.ok(!text(root).includes('Unverified'));
});

test('packed shared graph is lossless, compact and does not duplicate private content',()=>{
 const projected=controlGraphProjection(graph),packed=packControlGraph(projected);
 assert.deepEqual(JSON.parse(JSON.stringify(unpackControlGraph(packed))),JSON.parse(JSON.stringify(projected)));
 assert.ok(JSON.stringify(packed).length<300000);
 assert.doesNotMatch(JSON.stringify(packed),/libfile_[a-f0-9]{32}|owner-private-enrichment/);
});

test('#340 mounted graph finds and opens single optional reference with exact verified source and linked disciplines',async()=>{
 const root=doc.createElement('div');
 const mount=Function('return ('+mountControlGraph.toString()+')')();
 mount(root,unpackControlGraph(packControlGraph(controlGraphProjection(graph))),async args=>selectKnowledge(graph,args));
 const input=descendants(root).find(x=>x.attributes['aria-label']==='Craft question');input.value='progressive disclosure';find(root,'Find references').events.click();await tick();
 const candidate=find(root,'Behavioral design & dramatic choice — Edition 1.4 · optional-reference');assert.ok(candidate);
 candidate.events.click();assert.ok(text(root).includes('Not a required checklist'));
 const link=find(root,'Open source');assert.equal(link.href,'https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/15187b16a40d029b64e9e7592577e8a7c2d7512d/docs/behavioral-design-storytelling-reference.md');
 assert.ok(text(root).includes('plotpickle-writer'));assert.ok(text(root).includes('Workspace'));
 find(root,'Browse resources').events.click();const query=descendants(root).find(x=>x.attributes['aria-label']==='Search graph resources');query.value='Behavioral design';query.events.input();
 assert.ok(text(root).includes('1 resources'));
});

test('#348 mounted graph resolves only the exact immutable optional source link',async()=>{
 const root=doc.createElement('div'),p=controlGraphProjection(graph);
 mountControlGraph(root,p,async args=>selectKnowledge(graph,args));
 const q=descendants(root).find(x=>x.attributes['aria-label']==='Craft question');
 q.value='eye trace';find(root,'Find references').events.click();await tick();
 find(root,'Editorial attention and expressive cuts · optional-reference').events.click();
 const a=descendants(root).find(x=>x.href?.endsWith('/docs/editorial-attention-reference.md'));
 assert.equal(a?.href,'https://github.com/BryanHarrisScripts/PlotPickle-Studio/blob/7c0727ae35320faf0aa2da863009e8dc44ecfe57/docs/editorial-attention-reference.md');
});

test('3.1.49 prefix dictionary compaction preserves every existing Graph field and legacy decode',()=>{
 const projected=controlGraphProjection(graph),packed=packControlGraph(projected);
 assert.equal(packed.prefixes,true);let previous='';
 const plain=packed.dict.map(v=>{if(Array.isArray(v))v=previous.slice(0,v[0])+v[1];if(typeof v==='string')previous=v;return v;});
 assert.ok(JSON.stringify(plain).length-JSON.stringify(packed.dict).length>15000);
 const canonical=v=>JSON.parse(JSON.stringify(v));
 assert.deepEqual(canonical(unpackControlGraph(packed)),canonical(projected));
 assert.deepEqual(canonical(unpackControlGraph({...packed,prefixes:false,dict:plain})),canonical(projected));
 assert.throws(()=>unpackControlGraph({...packed,dict:[[999999,'x'],...packed.dict.slice(1)]}),/Malformed graph prefix/);
});
test('Sorted dictionary exactly preserves private title-reference graph and row order',()=>{
 const packed=packControlGraph(controlGraphProjection(graph)),decoded=JSON.stringify(unpackControlGraph(packed));
 assert.equal(Buffer.byteLength(decoded),805520);
 assert.equal(createHash('sha256').update(decoded).digest('hex'),'ad79e3189a47a06c2c5efedaf33dbd4baa4d1d4680b37db650a3fa43475df3f1');
 assert.equal(unpackControlGraph(packed).nodes.length,1544);assert.equal(unpackControlGraph(packed).edges.length,3555);assert.equal(Object.keys(unpackControlGraph(packed).sources).length,160);
 assert.ok(Buffer.byteLength(JSON.stringify(packed))<145000);
});

test('private opening title query mounts exact local source, no fabricated public link',async()=>{
 const root=doc.createElement('div'),p=controlGraphProjection(graph);
 mountControlGraph(root,p,async args=>selectKnowledge(graph,args));
 const q=descendants(root).find(x=>x.attributes['aria-label']==='Craft question');
 q.value='opening titles';find(root,'Find references').events.click();await tick();
 const result=descendants(root).find(x=>x.textContent?.startsWith('Opening titles and musical identity')&&x.textContent?.includes('optional-reference'));
 assert.ok(result);result.events.click();
 assert.ok(text(root).includes('opening-titles-and-musical-identity.md'));
 assert.ok(text(root).includes('Not a required checklist'));
 assert.ok(!descendants(root).some(x=>x.href?.includes('opening-titles-and-musical-identity.md')));
});

test('existing cinematic reference mounts exact optional anatomy and prior prop context, no fabricated public link',async()=>{
 const root=doc.createElement('div'),p=controlGraphProjection(graph);
 mountControlGraph(root,p,async args=>selectKnowledge(graph,args));
 for(const query of ['wrist elbow shoulder','colored reel identification']){
  const q=descendants(root).find(x=>x.attributes['aria-label']==='Craft question');q.value=query;find(root,'Find references').events.click();await tick();
  const result=descendants(root).find(x=>x.textContent?.startsWith('From action lines to a cinematic decision')&&x.textContent?.includes('optional-reference'));assert.ok(result);result.events.click();
  assert.ok(text(root).includes('action-lines-to-cinematic-decisions.md'));assert.ok(text(root).includes('Not a required checklist'));assert.ok(!descendants(root).some(x=>x.href?.includes('action-lines-to-cinematic-decisions.md')));
 }
});
