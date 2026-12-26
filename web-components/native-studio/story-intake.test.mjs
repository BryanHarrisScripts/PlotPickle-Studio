import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {conversationHint,nativeLaunch,safeNativeRoute} from './native-launch.mjs';
import {indexScreenplay,readDraftPpf,proposeSourceLink} from './screenplay-source.mjs';
import {storyPrompt,readSelectedScript,makeStoryReader,previewPicture,describePlacement,withStoryIntake} from './story-intake.mjs';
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

const bytesOf=async name=>readFile(new URL('../../assets/'+name,import.meta.url)).then(bytes=>
  bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));

test('native panel includes both local decoders and keeps the original image bytes',async()=>{
  const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
  for (const fn of [previewPicture,describePlacement]) assert.ok(html.includes(fn.toString()));
  assert.doesNotMatch(previewPicture.toString(),/createObjectURL|fetch\(|localStorage/);
  const png=await bytesOf('composer-icon.png');
  const webp=await bytesOf('plotpickle-studio-architecture-workflow.webp');
  for (const [data,mime,width,height,expected] of [
    [png,'image/png',128,128,[128,128]],[webp,'image/webp',2560,1440,[1280,720]]
  ]) {
    let closed=0,drawn,received;
    const canvas={getContext:()=>({drawImage(...args){drawn=args}}),setAttribute(k,v){this[k]=v}};
    const bitmap={width,height,close(){closed++}};
    const result=await previewPicture(data,{Blob,document:{createElement:t=>t==='canvas'?canvas:null},
      createImageBitmap:async blob=>{received=blob;return bitmap}});
    assert.equal(received.type,mime);
    assert.deepEqual(await received.arrayBuffer(),data);
    assert.deepEqual(result,{picture:canvas,width,height});
    assert.deepEqual(drawn,[bitmap,0,0,...expected]);
    assert.equal(canvas['aria-label'],'Selected picture for review');
    assert.equal(closed,1);
  }
});

test('a restricted bitmap decoder falls back locally and reports unreadable files separately',async()=>{
  const data=await bytesOf('branding-locked/listing-icon-256.png');
  const img={naturalWidth:256,naturalHeight:256,async decode(){}};
  const env={Blob,createImageBitmap:async()=>{throw Error('Unavailable')},
    document:{createElement:t=>t==='img'?img:null},
    FileReader:class {
      async readAsDataURL(blob) {
        this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');
        this.onload();
      }
    }};
  assert.deepEqual(await previewPicture(data,env),{picture:img,width:256,height:256});
  assert.equal(img.src,'data:image/png;base64,'+Buffer.from(data).toString('base64'));
  img.decode=async()=>{throw Error('Decode failed')};
  await assert.rejects(previewPicture(data,env),/couldn’t display.*unassigned/);
  await assert.rejects(previewPicture(data.slice(0,4),env),/Choose a PNG or WebP/);
  await assert.rejects(previewPicture(new TextEncoder().encode('<svg/>').buffer,env),/Choose a PNG or WebP/);
});

const dock=indexScreenplay(lines.slice(0,2).map((p,i)=>({...p,blockNumber:1,miniBlockNumber:i+1})))[0];
test('filename B01 MB01 S01 does not assign the selected MB02 action, even after review',()=>{
  const file='private-note_B01-MB01-S01.png';
  const link=slot=>proposeSourceLink(dock,1,source,picture,slot);
  const inspect=(name,slot)=>describePlacement(dock,1,name,link(slot));
  const pending=link();
  const view=describePlacement(dock,1,file,pending);
  assert.equal(view.line,'Heading B01 MB01 · Action B01 MB02 · Filename B01-MB01-S01');
  assert.equal(view.warning,true);
  assert.match(view.message,/filename.*B01 MB01.*action.*B01 MB02.*No shot chosen.*unassigned/);
  assert.doesNotMatch(JSON.stringify([view,pending]),/private-note/);
  assert.equal(pending.proposedDestination,null);
  assert.deepEqual(pending.passages.map(p=>p.sourceSlot.miniBlock),[1,2]);
  assert.equal(pending.status,'proposal-only');
  assert.match(inspect(file,'B01-MB01-S01').message,/proposed shot.*Proposal only.*unassigned/);
  assert.match(inspect('B01_MB02_S04.png','B01-MB02-S05').message,/filename and proposed shot differ/);
  assert.equal(inspect('b01 mb02 s05.png','B01-MB02-S05').warning,false);
  assert.equal(inspect('B00-MB02-S05.png').line,'Heading B01 MB01 · Action B01 MB02');
  assert.equal(describePlacement(dock,0,file).warning,false);
  const plain=indexScreenplay([{id:'one',text:'Clouds.'}])[0];
  assert.match(describePlacement(plain,0,file).line,/has no planning slot/);
});

// Exercise the actual panel handlers, including out-of-order file/decoder completions.
// A tiny disconnected DOM is sufficient here. Native picker acceptance is separate.
test('replacing or removing a picture, changing scenes and closing discard stale previews',async()=>{
  class Element {
    constructor(tag,text=''){this.tag=tag;this.children=[];this.style={};this.textContent=text;this.value=''}
    get isConnected(){return this===root || !!this.parent?.isConnected}
    get textContent(){return this.text+' '+this.children.map(c=>c.textContent).join(' ')}
    set textContent(t){this.text=t;this.replaceChildren()}
    setAttribute(k,v){this[k]=v}
    append(...items){for(const i of items){i.parent=this;this.children.push(i)}}
    prepend(node){node.parent=this;this.children.unshift(node)}
    replaceChildren(...items){for(const c of this.children)c.parent=null;this.children=[];this.append(...items)}
    all(){return [this,...this.children.flatMap(c=>c.all())]}
    querySelector(t){return this.all().find(c=>c.tag===t)}
    add(item){this.append(item)}
    focus(){}
  }
  const root=new Element('root');
  const create=new Script('('+makeStoryReader.toString()+')').runInNewContext({
    crypto,TextDecoder,document:{createElement:t=>new Element(t),createTextNode:t=>new Element('#text',t)},
    Option:class extends Element{constructor(t){super('option',t)}}
  });
  const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done});return {resolve,promise}};
  let pending,started;
  const pictureResult=()=>({picture:new Element('canvas'),width:128,height:128});
  const reader=create({index:indexScreenplay,ppf:readDraftPpf,read:readSelectedScript,
    link:proposeSourceLink,describe:describePlacement,prompt:storyPrompt,
    preview:async()=>{if (pending){started.resolve();return pending.promise}return pictureResult()}});
  const click=label=>root.all().find(c=>c.tag==='button'&&c.text===label).onclick();
  const input=kind=>root.all().find(c=>c.accept?.includes(kind));
  const choose=(field,file)=>{field.files=[file];return field.onchange()};
  const slot=()=>root.all().find(c=>c.placeholder);
  const original=JSON.stringify({...screenplay,sourceEvidence:{screenplay:{passages:[
    ...lines.slice(0,2).map((p,i)=>({...p,blockNumber:1,miniBlockNumber:i+1})),...lines.slice(2)]}}});
  const file=new File([await bytesOf('composer-icon.png')],'B01-MB01-S01.png');
  reader.mount(root,'Elara',{title:'Orange Semaphore'});
  click('Open existing screenplay');
  await choose(input('.fdx'),new File([original],'Paper Anchor.ppf'));
  assert.match(root.textContent,/No artwork required/);
  assert.ok(slot().parent.hidden);
  const image=input('.png');
  await choose(image,{size:2,arrayBuffer:async()=>{throw Error('File gone')}});
  assert.match(root.textContent,/couldn’t read this file/);
  await choose(image,{size:16*1024*1024+1});
  assert.match(root.textContent,/16 MiB/);
  await choose(image,file);
  assert.match(root.textContent,/filename.*B01 MB01.*action.*B01 MB02.*unassigned/);
  assert.equal(slot().value,'');
  assert.equal(JSON.parse(root.querySelector('pre').text).proposedDestination,null);
  slot().value='B01-MB01-S01';slot().oninput();
  assert.match(root.textContent,/proposed shot.*B01 MB01.*action.*B01 MB02.*unassigned/);
  slot().value='invalid';slot().oninput();
  assert.equal(root.querySelector('pre').text,'');
  assert.doesNotMatch(root.textContent,/Review continuation prompt/);
  click('Remove picture from preview');
  assert.ok(slot().parent.hidden);
  assert.equal(slot().value,'');
  assert.equal(root.querySelector('canvas'),undefined);
  for(const action of ['remove','replace','scene','close']) {
    pending=deferred();started=deferred();
    const late=choose(input('.png'),file);
    await started.promise;
    const prior=pending;pending=null;
    if(action==='remove')click('Remove picture from preview');
    if(action==='replace')await choose(image,new File([file],'neutral.png'));
    if(action==='scene'){const s=root.querySelector('select');s.selectedIndex=1;s.onchange()}
    if(action==='close')click('Close preview');
    prior.resolve(pictureResult());await late;
    assert.doesNotMatch(root.textContent,/B01-MB01-S01.png/);
    if(action==='replace')assert.match(root.textContent,/neutral.png/);
    else assert.equal(root.querySelector('canvas'),undefined);
    assert.match(root.textContent,/Orange Semaphore/);
  }
});
