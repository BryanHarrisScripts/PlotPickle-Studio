import test from 'node:test';
import assert from 'node:assert/strict';
import {renderStoryCatalogue} from './story-intake.mjs';
import panel from './native-panel.mjs';
const p='a'.repeat(64);
const all={filter:'all',manage:false,preferences:[],ready:true};
const source=(path,revision=0,sha256=p)=>({entryType:'source-reference',title:'Fictional Lantern',projectId:'fictional-lantern',readiness:'needs-import',source:{path,kind:'ppf',libraryFileId:'libfile_fixture123',revision,sha256}});
const plot=source('/PlotPickle/Stories/Fixture/Fictional Lantern - rev000.ppf.json');
const personal=source('/My Projects/Fictional Lantern.ppf.json');
const saved={title:'Fictional Lantern',catalogId:'catalogue1',projectId:plot.projectId,sourceRevision:0,ppfSha256:p,active:true,registeredShots:0,verifiedImages:0};
test('revision zero and identical source copies share a card without claiming saved',()=>{
 const html=renderStoryCatalogue({availableStories:[plot,personal]},[],null,all);
 assert.equal((html.match(/<article/g)||[]).length,1);
 for(const term of ['PPF revision 0 (rev000)','PlotPickle Space','My ChatGPT Stories','Source only','Needs import','Review exact PPF','Open source file'])assert.ok(html.includes(term),term);
 assert.doesNotMatch(html,/Resume story|Open verified story/);
});
test('different revision or bytes and unknown pins stay separate',()=>{
 const html=renderStoryCatalogue({availableStories:[plot,source('/My Projects/other',1),source('/My Projects/conflict',0,'b'.repeat(64)),source('/My Projects/unverified',null,null)]},[],null,all);
 assert.equal((html.match(/<article/g)||[]).length,4);
 assert.ok(html.includes('PPF revision unknown'));
 assert.equal((html.match(/Review exact PPF/g)||[]).length,3);
});
test('matching saved project retains verified open controls; different source remains separate',()=>{
 const html=renderStoryCatalogue({availableStories:[plot,personal,source('/My Projects/other',1)]},[saved],null,all);
 assert.equal((html.match(/<article/g)||[]).length,2);
 assert.ok(html.includes('Resume story'));
 assert.equal((html.match(/Review exact PPF/g)||[]).length,1);
 assert.ok(html.includes('Saved Studio project'));
});
test('actual panel uses the rendering function and exact source verification',()=>{
 for(const term of ['function renderStoryCatalogue','data-pp-review-source','source.projectId!==expected.projectId','source.revision!==expected.revision','sha256!==expected.sha256'])assert.ok(panel.includes(term),term);
});
import {mergeKnownStories} from './story-catalog.mjs';
test('backend preserves every exact location and refuses mismatching or unknown revision',()=>{
 const entries=[plot,personal,source('/My Projects/other',1),source('/My Projects/no revision',null),source('/My Projects/conflict',0,'b'.repeat(64))].map((x,i)=>({...x,entryId:'id'+i}));
 const result=mergeKnownStories([saved],{entries,observedAt:'2026-12-26'});
 const s=result.find(x=>x.entryType==='studio');
 assert.equal(s.sourceReferences.length,2);
 assert.equal(result.filter(x=>x.entryType==='source-reference').length,3);
 const html=renderStoryCatalogue({availableStories:result},[saved],null,all);
 assert.equal((html.match(/<article/g)||[]).length,4);
 assert.ok(html.includes('My ChatGPT Stories'));
 assert.ok(html.includes('PlotPickle Space'));
 assert.equal((html.match(/Resume story/g)||[]).length,1);
 assert.deepEqual(saved,{title:'Fictional Lantern',catalogId:'catalogue1',projectId:plot.projectId,sourceRevision:0,ppfSha256:p,active:true,registeredShots:0,verifiedImages:0});
});
