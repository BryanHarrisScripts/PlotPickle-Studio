import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {studioDesignGroups} from './studio-design-overlay.mjs';
const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
test('exact integrated panel uses three local headings and one existing navigation with all routes',()=>{
 for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 const first=html.slice(html.indexOf('<nav id="nav"'),html.indexOf('</nav></aside>'));
 assert.equal((first.match(/data-pp-nav-group=/g)||[]).length,3);
 for(const group of ['Studio','Workspace'])assert.match(first,new RegExp('data-pp-nav-group="'+group+'" aria-expanded="true"'));
 for(const name of ['homeNav','storyNav','ppStudioBody','ppWorkspaceBody','ppWorkspaceStatus'])assert.equal((first.match(new RegExp('id="'+name+'"','g'))||[]).length,1);
 assert.match(first,/No story selected/);assert.match(html,/data-view="StoryMap"[^;]*eh\("StoryMap"\)/);
 assert.deepEqual(studioDesignGroups.map(x=>x[0]),['Create','Design','Assets','Edit','Quality Control','Share']);
 assert.equal(studioDesignGroups.flatMap(x=>x[1]).length,21);
 assert.match(html,/data-pp-nav-group="\'\+ir\(e\)\+\'" aria-expanded="false"/);
 assert.doesNotMatch(html,/F\("#homeNav"\)\.hidden=(?:true|!0)/);
 assert.doesNotMatch(html,/F\("#storyNav"\)\.hidden=(?:true|!0)/);
 assert.match(html,/ppWorkspaceChooseResume/);assert.match(html,/ppWorkspaceChooseNew/);assert.match(html,/ppWorkspaceChooseCancel/);
});
test('exact route glue does not make a source read before explicit selection and preserves existing guarded route',()=>{
 assert.match(html,/if\(oe&&ue\)\{Ns\(route\);return;\}if\(J&&Bt&&Ae\)\{__ppResumeCached\(undefined,route,button\);return;\}__ppNav.ask\(route,button,Re\)/);
 assert.match(html,/if\(Ms!==ppResumeEpoch\|\|!\["Library","Storyboard"\]\.includes\(Re\)\|\|oe\)return/);
 assert.match(html,/Ns\(__ppNav.consume\("StoryMap"\)\)/);
 assert.match(html,/__ppSameActiveWorkspace\(old.pin,catalogue,catalogId\)/);
 assert.match(html,/__ppNav.pendingRoute\(\)\?\?e.view/);
 assert.match(html,/if\(api.busy\(\)\)/);
 assert.match(html,/aria-expanded/);
 assert.match(html,/min-height:44px/);
 assert.match(html,/<style id="pp-persistent-navigation-style">\.home-shell\{grid-template-columns:minmax\(176px,218px\) minmax\(0,1fr\)\}\.home-shell \.side\{display:block\}/);
 assert.match(html,/@media\(max-width:640px\)\{\.home-shell\{grid-template-columns:1fr\}\}/);
 assert.match(html,/data-direct-image="approve-lock"/);
});

test('303 exact compact rail and shared graph are wired in the integrated panel',()=>{
 assert.match(html,/#nav \.pp-nav-section\{[^}]*min-height:34px/);
 assert.match(html,/@media\(max-width:640px\),\(pointer:coarse\)/);
 assert.match(html,/pp-control-graph-style/);
 assert.match(html,/studio_learn_in_action/);
 assert.match(html,/Knowledge Graph views/);
 assert.doesNotMatch(html,/owner-private-enrichment\.json|libfile_[a-f0-9]{32}/);
 assert.ok(Buffer.byteLength(html)<3400000,'Bound the native HTML including the sixteen concise #343 study cards and added graph edges');
});

test('305 integrated native rail shares existing icon geometry and compact responsive spacing',()=>{
 assert.match(html,/#nav \[data-control\]\{display:flex;align-items:center;gap:9px;text-align:left\}/);
 assert.match(html,/\.nav \.nav-icon\{width:17px;height:17px;flex:0 0 17px;color:var\(--dim\)\}/);
 assert.match(html,/\.nav button\[aria-current=true\] \.nav-icon\{color:var\(--accent\)\}/);
 assert.match(html,/\[data-control\]\)\{min-height:44px\}/);
 assert.match(html,/"Audit":"M9 3h6v3H9z/);
 assert.match(html,/b\.replaceChildren\(svg,text\('span',title\)\)/);
});

 test('3.1.32 labels are distinct while the existing sidebar IDs stay stable',()=>{
 const first=html.slice(html.indexOf('<nav id="nav"'),html.indexOf('</nav></aside>'));
 assert.match(first,/data-pp-nav-group="Control"[^>]*><span>Oversight<small/);
 assert.match(html,/ir\(e==="Quality Control"\?"Control":e==="Create"\?"Screenplay":e\)/);
 assert.deepEqual(studioDesignGroups.find(([g])=>g==='Quality Control')[1],['ControlShots','ControlCamera']);
 assert.deepEqual(studioDesignGroups.find(([g])=>g==='Edit')[1],['Editor','Voices','ControlGrade']);
 assert.match(html,/ScratchVoices:'<circle cx="12" cy="7" r="3"\/>/);
 assert.match(html,/\['StoryMap','Storyboard','ControlAudioMix'\]\.includes\(route\)/);
 assert.match(html,/Workspace \/ Edit/);
 assert.match(html,/Workspace \/ Control/);
 assert.match(html,/aria-label="Oversight"/);
 });

test('353 reference is local and Share moves original route buttons into Oversight',()=>{
 assert.match(html,/id="ppSelectStory" class="pp-select-needed"/);
 assert.match(html,/id="ppTerminology" aria-labelledby="ppTermTitle"/);
 for(const route of ['Story','Structure','Treatment','Screenplay'])assert.ok(html.includes('data-pp-term-route="'+route+'"'));
 assert.ok(html.includes('F("#ppControlBody").append(share'));
 assert.ok(html.includes('[data-pp-nav-group="Share"]'));
 assert.ok(html.includes('one shared beat map'));
});
