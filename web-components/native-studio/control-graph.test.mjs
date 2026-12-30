import {test} from 'node:test';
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
 assert.equal(p.nodes.length,graph.nodes.length);
 assert.equal(p.edges.length,graph.edges.length);
 assert.equal(p.books.length,24);
 assert.equal(p.coverage.studyIndividual,36);
 assert.equal(p.coverage.studySynthesisOnly,32);
 const json=JSON.stringify(p);
 assert.ok(json.length<800000);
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
 assert.ok(text(root).includes('36'));
 assert.ok(text(root).includes('32'));
 assert.ok(text(root).includes('65/68'));
 find(root,'Browse resources').events.click();
 assert.ok(text(root).includes('1506 resources'));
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
