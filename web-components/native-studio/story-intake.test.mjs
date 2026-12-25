import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {conversationHint,nativeLaunch,safeNativeRoute} from './native-launch.mjs';
import {indexScreenplay,readDraftPpf,proposeSourceLink} from './screenplay-source.mjs';
import {storyPrompt,readSelectedScript,makeStoryReader,withStoryIntake} from './story-intake.mjs';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';

const hints={title:'Paper Anchor',lastDecision:'Keep the buoy offscreen.',next:'Return to the loft.'};
const parse=(name,data,xml)=>readSelectedScript(name,data,indexScreenplay,readDraftPpf,xml);
const lines=[
  {id:'dock',text:'EXT. DRY DOCK – TWILIGHT',type:'scene-heading',sceneId:'one',blockNumber:6,miniBlockNumber:3},
  {id:'wind',text:'The windsock tightens.',type:'action',sceneId:'one',blockNumber:6,miniBlockNumber:4},
  {id:'line',text:'Thought we’d lost it.',type:'dialogue',sceneId:'one',blockNumber:7,miniBlockNumber:1},
  {id:'loft',text:'INT. LOFT – LATER',type:'scene-heading',sceneId:'two',blockNumber:7,miniBlockNumber:1}
];
const screenplay={id:'fictional-anchor',title:hints.title,revision:1,assetRegistry:{assets:[]},
  sourceEvidence:{screenplay:{passages:lines}}};
const source='a'.repeat(64),picture='b'.repeat(64);

test('the actual integrated panel separates existing work from explicit new fiction',()=>{
  const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
  assert.doesNotThrow(()=>new Script(html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]));
  for (const text of ['Continue this conversation','Open existing screenplay','Start a new REEL story',
    'Browse saved stories','My ChatGPT composer is empty','Read-only preview','<summary>Questions for a new story</summary>']) {
    assert.ok(html.includes(text),text);
  }
  assert.doesNotMatch(html,/Help me develop a new REEL story idea|Develop a REEL story|data-start-story="reel"/);
  assert.ok(html.includes('<button type="button" class="footer-records">System Records</button>'));
  assert.ok(!html.includes('/studio?surface=records'));
  assert.throws(()=>withStoryIntake(html),/anchor changed/);
  assert.equal(html.split('const __ppReader=').length,2);
});

test('optional conversation context is display-only and limited to REEL',()=>{
  const route=nativeLaunch('open_studio_surface',{surface:'reel',resume:hints});
  assert.deepEqual(safeNativeRoute(route),{page:'Elara',intent:'REEL'});
  assert.deepEqual(route.resume,hints);
  assert.equal('resume' in nativeLaunch('open_studio_surface',{surface:'reel'}),false);
  for (const surface of ['grid','home','once','editor','map']) {
    assert.throws(()=>nativeLaunch('open_studio_surface',{surface,resume:hints}));
  }
  for (const resume of [null,[],{title:' '},{title:'a'.repeat(141)},{title:'safe\nnext'},
    {...hints,confirmed:true},{...hints,revision:5},{...hints,next:9}]) {
    assert.equal(conversationHint(resume),null);
    assert.throws(()=>nativeLaunch('open_studio_surface',{surface:'reel',resume}));
  }
  assert.deepEqual(conversationHint({title:' Paper Anchor '}),{title:hints.title});
  assert.equal(safeNativeRoute({...route,releaseTarget:'3.0.7'}),null);
});

test('continuation carries a decision, a missing-file question and conflict handling',()=>{
  const p=storyPrompt('continue',hints);
  for(const v of Object.values(hints))assert.ok(p.includes(v));
  assert.match(p,/If versions conflict, show the choices/);
  assert.match(p,/ask for it once/);
  assert.doesNotMatch(p,/Begin with the premise/);
  assert.match(storyPrompt('new'),/Begin with the premise/);
  assert.match(storyPrompt('once'),/one memory/);
  assert.match(storyPrompt('file',{sha256:source}),/does not attach files/);
  assert.throws(()=>storyPrompt('file',{sha256:'bad'}));
  assert.throws(()=>storyPrompt('surprise',hints));
});

test('a heading, action and dialogue stay together across three planning slots',()=>{
  const data=JSON.stringify(screenplay);
  const doc=parse('water.PPF.JSON','\uFEFF'+data);
  assert.equal(doc.scenes.length,2);
  assert.equal(doc.revision,1);
  assert.deepEqual(doc.scenes[0].passages.map(p=>p.id),['dock','wind','line']);
  assert.deepEqual(doc.scenes[1].passages.map(p=>p.id),['loft']);
  const group=doc.scenes[0];
  const result=proposeSourceLink(group,1,source,picture);
  assert.deepEqual(result.passages,[{id:'dock',sourceSlot:{block:6,miniBlock:3}},
    {id:'wind',sourceSlot:{block:6,miniBlock:4}}]);
  assert.equal(result.status,'proposal-only');
  assert.equal(result.proposedDestination,null);
  assert.equal(proposeSourceLink(group,1,source,picture,'b02-mb03-s05').proposedDestination,'B02-MB03-S05');
  for(const slot of ['B00-MB01-S02','B25-MB01-S02','B01-MB05-S02','B24-MB04-S26','B06-MB04']) {
    assert.throws(()=>proposeSourceLink(group,1,source,picture,slot));
  }
  assert.throws(()=>proposeSourceLink(group,9,source,picture));
  assert.throws(()=>proposeSourceLink(group,1,source,'no hash'));
  assert.equal(JSON.stringify(screenplay),data);
});

test('preserve passage identity, explicit boundaries and incomplete planning coordinates',()=>{
  const groups=indexScreenplay([{...lines[0],sceneId:null},lines[1],lines[2],{...lines[3],type:'action',blockNumber:0}]);
  assert.equal(groups.length,2);
  assert.equal(groups[0].passages.length,3);
  assert.equal(groups[1].passages[0].coordinate,null);
  for(const bad of [[],[lines[0],lines[0]],[{}],[{id:'a',text:' '}],null])assert.throws(()=>indexScreenplay(bad));
  for(const bad of [{},null,{...screenplay,revision:-1},{...screenplay,assetRegistry:null}])assert.throws(()=>readDraftPpf(bad));
});

test('plain text, Fountain, Markdown and Final Draft use the same in-panel reader',()=>{
  for (const file of ['Water.fountain','Notes.md','First.txt']) {
    const doc=parse(file,'\uFEFF# EXT. STILL WATER – NIGHT\r\nOne oar drifts.\nINT. BOAT – LATER\nTick.');
    assert.equal(doc.scenes.length,2);
    assert.equal(doc.scenes[0].passages[1].text,'One oar drifts.');
    assert.equal(doc.scenes[0].passages[0].coordinate,null);
  }
  const para=(kind,...runs)=>({getAttribute:()=>kind,children:runs.map(textContent=>({localName:'Text',textContent}))});
  const parsed=parse('Spool.fdx','<FinalDraft/>',()=>({documentElement:{localName:'FinalDraft'},
    querySelector:()=>null,querySelectorAll:()=>[para('Scene Heading','INT. STAIR',' – MORNING'),para('Action','A spool rolls.')] }));
  assert.equal(parsed.scenes[0].label,'INT. STAIR – MORNING');
  assert.equal(parsed.scenes[0].passages[1].text,'A spool rolls.');
  for(const [name,data] of [['x.fdx','<!DOCTYPE fake>'],['x.txt','\0'],['x.fountain',' '],['x.json','{'],['x.pdf','n/a']]) {
    assert.throws(()=>parse(name,data));
  }
});
