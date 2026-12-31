import test from 'node:test';
import assert from 'node:assert/strict';
import {controlGroups,controlIconPaths,installControl,workspaceQuality,libraryVersion} from './control-shell.mjs';
import {studioDesignGroups,studioDesignSubtitles} from './studio-design-overlay.mjs';
test('332 exact independent route inventory; stable former IDs retained',()=>{
 const workspace=['StoryMap',...studioDesignGroups.flatMap(([,items])=>items)];
 assert.equal(workspace.join(' '),'StoryMap Story Structure Treatment Screenplay Lookbook Characters Wardrobe World ScratchVoices Motion Foley Music Posters Editor Voices ControlGrade ControlShots ControlCamera Bible Pitch Export');
 const controls=controlGroups.flatMap(([,items])=>items);
 assert.deepEqual(controlGroups.map(([name])=>name),['','Production','Continuity','Delivery']);
 assert.equal(controls.map(([n])=>n).join(' '),'Audit Agents Graph Approvals Budget Locks Alerts Rights Provenance Captions Credits');
 assert.deepEqual(workspaceQuality.map(r=>r[0]),['Shots','Camera','Grade','AudioMix']);assert.equal(libraryVersion[0],'Versions');
 assert.ok(!workspace.includes('ControlAudioMix'),'legacy route hidden from nav');
 assert.match(installControl.toString(),/const workGroup=id=>\['ControlGrade','ControlAudioMix'\]\.includes\(id\)\?'Edit':'Quality Control'/);
 for(const [,,purpose,details,boundary] of [...controls,...workspaceQuality,libraryVersion]){assert.ok(purpose.length>20);assert.ok(details.length>30);assert.ok(boundary.length>20);}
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
 const routes=[...controlGroups.flatMap(([,items])=>items),...workspaceQuality,libraryVersion].map(([title])=>title);
 assert.deepEqual(new Set(Object.keys(controlIconPaths)),new Set(routes));
 assert.equal(new Set(Object.values(controlIconPaths)).size,16);
 for(const d of Object.values(controlIconPaths))assert.match(d,/^M[0-9 .a-zA-Z-]+$/);
 const src=installControl.toString();
 assert.match(src,/createElementNS\('http:\/\/www\.w3\.org\/2000\/svg','svg'\)/);
 assert.match(src,/'aria-hidden':'true',focusable:'false'/);
 assert.match(src,/stroke:'currentColor'/);
 assert.match(src,/class:'nav-icon'/);
 assert.match(src,/icons\[name\]/);
 assert.match(src,/b.replaceChildren\(svg,text\('span',title\)\)/);
 assert.match(src,/b.setAttribute\('aria-label',title\)/);
});

test('307 truthful shared purpose and planned information; Graph and the optional Readers Panel are the only available Control integrations',()=>{
 const entries=[...controlGroups.flatMap(([,items])=>items),...workspaceQuality,libraryVersion];
 assert.equal(entries.length,16);
 assert.equal(new Set(entries.map(([name])=>name)).size,16);
 for(const [title,label,purpose,details,boundary] of entries){
  assert.ok(label.startsWith('Pickle'));assert.ok(purpose.trim());assert.ok(details.trim());assert.ok(boundary.trim(),title);
  assert.doesNotMatch([purpose,details,boundary].join(' '),/\$\d|\d+ running|\d+ pending|\d+ flagged|\d+ locked/);
 }
 const dict=Object.fromEntries(entries.map(([name,...v])=>[name,v]));
 assert.match(dict.Locks[2],/lock history\/logs/);
 assert.match(dict.Graph[3],/does not establish consultation or application/);
 assert.match(dict.Audit[3],/does not generate media/);
 assert.ok(!dict.Export);assert.match(installControl.toString(),/id==='ControlExport'.*api.workspace\?\.\('Export'\)/);
 const src=installControl.toString();
 assert.match(src,/Available/);assert.match(src,/What this view will show/);assert.match(src,/not yet available/);
 assert.match(src,/graphDispose=mountGraph\(host\)/);
 assert.match(src,/ppControlContext/);
 assert.match(src,/node\.textContent=status\(\)/);
});
