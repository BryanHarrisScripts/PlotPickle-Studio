import test from 'node:test';
import assert from 'node:assert/strict';
import {controlGroups,controlIconPaths,installControl} from './control-shell.mjs';
import {studioDesignGroups,studioDesignSubtitles} from './studio-design-overlay.mjs';
test('301 exact independent route and subtitle inventory',()=>{
 const workspace=['StoryMap',...studioDesignGroups.flatMap(([,items])=>items)];
 assert.equal(workspace.join(' '),'StoryMap Story Structure Bible Treatment Screenplay Lookbook Characters Wardrobe World Storyboard ScratchVoices Motion Editor Voices Foley Music Posters Pitch Export');
 assert.equal(workspace.map(x=>studioDesignSubtitles[x]).join(' '),'Map Story Plot Bible Treat Play Palette Psyche Style World Frame Scratch Motion Cut Final Effects Groove Art Pitch Pack'.split(' ').map(x=>'Pickle'+x).join(' '));
 const controls=controlGroups.flatMap(([,items])=>items);
 assert.deepEqual(controlGroups.map(([name])=>name),['','Production','Continuity','Quality Control','Delivery']);
 assert.equal(controls.map(([n])=>n).join(' '),'Audit Graph Agents Approvals Budget Locks Alerts Versions Shots Camera Grade AudioMix Rights Provenance Captions Credits Export');
 assert.equal(controls.map(([,label])=>label).join(' '),'Check Graph Crew Gate Spend Lock Proof Track Grid Lens Grade Mix Clear Trace Caption Credit Ready'.split(' ').map(x=>'Pickle'+x).join(' '));
 assert.equal(new Set([...workspace,...controls.map(([n])=>'Control'+n)]).size,37);
 assert.equal(new Set([...Object.values(studioDesignSubtitles),...controls.map(([,l])=>l)]).size,37);
 for(const [,,purpose,details,boundary] of controls){assert.ok(purpose.length>20);assert.ok(details.length>30);assert.ok(boundary.length>20);}
 assert.deepEqual(controlGroups[0][1].map(x=>x[0]),["Audit","Graph"]);
 assert.deepEqual(controlGroups.find(([g])=>g==="Quality Control")[1].map(x=>x[0]),["Shots","Camera","Grade","AudioMix"]);
});
test('301 Control panel never invokes the host, storage, a job or external navigation',()=>{
 const src=installControl.toString();
 assert.doesNotMatch(src,/callServerTool|sendMessage|fetch[(]|localStorage|sessionStorage|window.open|innerHTML|studio_/);
 assert.match(src,/history.pushState[(][{]ppControl:id[}]/);
 assert.match(src,/not yet available/);
 assert.match(src,/popstate/);
 assert.match(src,/menu[?]\.getClientRects[(][)]\.length && menu\.getAttribute/);
});

 test('303 one-line rail keeps unique route identities, brand descriptions, and mounts Graph and the optional Readers Panel',()=>{
 const src=installControl.toString();
 assert.doesNotMatch(src,/append\(text\('small'/);
 assert.match(src,/aria-description/);assert.match(src,/ScratchVoices/);
 assert.match(src,/route==='ControlGraph'&&typeof mountGraph==='function'/);
 assert.match(src,/graphDispose/); assert.match(src,/route===\x27ControlAgents\x27&&typeof mountReaders===\x27function\x27/);
});

test('305 every Control route receives one unique decorative line icon',()=>{
 const routes=controlGroups.flatMap(([,items])=>items.map(([title])=>title));
 assert.deepEqual(Object.keys(controlIconPaths),routes);
 assert.equal(new Set(Object.values(controlIconPaths)).size,17);
 for(const d of Object.values(controlIconPaths))assert.match(d,/^M[0-9 .a-zA-Z-]+$/);
 const src=installControl.toString();
 assert.match(src,/createElementNS\('http:\/\/www\.w3\.org\/2000\/svg','svg'\)/);
 assert.match(src,/'aria-hidden':'true',focusable:'false'/);
 assert.match(src,/stroke:'currentColor'/);
 assert.match(src,/class:'nav-icon'/);
 assert.match(src,/icons\[title\]/);
 assert.match(src,/b.append\(svg,text\('span',title\)\)/);
 assert.match(src,/b.setAttribute\('aria-label',title\)/);
});

test('307 truthful shared purpose and planned information; Graph and the optional Readers Panel are the only available Control integrations',()=>{
 const entries=controlGroups.flatMap(([,items])=>items);
 assert.equal(entries.length,17);
 assert.equal(new Set(entries.map(([name])=>name)).size,17);
 for(const [title,label,purpose,details,boundary] of entries){
  assert.ok(label.startsWith('Pickle'));assert.ok(purpose.trim());assert.ok(details.trim());assert.ok(boundary.trim(),title);
  assert.doesNotMatch([purpose,details,boundary].join(' '),/\$\d|\d+ running|\d+ pending|\d+ flagged|\d+ locked/);
 }
 const dict=Object.fromEntries(entries.map(([name,...v])=>[name,v]));
 assert.match(dict.Locks[2],/lock history\/logs/);
 assert.match(dict.Graph[3],/does not establish consultation or application/);
 assert.match(dict.Audit[3],/does not generate media/);
 assert.match(dict.Export[3],/does not render, export or publish/);
 const src=installControl.toString();
 assert.match(src,/Available/);assert.match(src,/What this view will show/);assert.match(src,/not yet available/);
 assert.match(src,/graphDispose=mountGraph\(host\)/);
 assert.match(src,/ppControlContext/);
 assert.match(src,/node\.textContent=status\(\)/);
});
