import test from 'node:test';
import assert from 'node:assert/strict';
import {makeElaraCommands,renderElaraCommandActions} from './story-intake.mjs';
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.isRoot=false;this.checked=false;}
 get isConnected(){return this.isRoot||!!this.parentElement?.isConnected;}
 append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n);}}
 remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null;}}
 after(n){const p=this.parentElement;n.remove();n.parentElement=p;p.children.splice(p.children.indexOf(this)+1,0,n);}
 querySelectorAll(){return this.children.flatMap(n=>[...(n.dataset.ppCommandAction?[n]:[]),...n.querySelectorAll()]);}
 setAttribute(k,v){this[k]=v;} focus(){this.focused=true;} select(){this.selected=true;}
}
function fixture({support=true,stage,clipboard}={}) {
 const root=new Node('root');root.isRoot=true;
 const calls=[];const copies=[];
 const h={capabilities:{experimental:{'openai/message':support},message:{text:true}},sendMessage(){}};
 const api={host:()=>h,stage:async(...args)=>{calls.push(args);return stage?stage(...args):'draft-staged';}};
 const env={document:{createElement:t=>new Node(t)},navigator:{clipboard:{writeText:async text=>{copies.push(text);if(clipboard)return clipboard(text);throw Error('denied');}}}};
 const add=(title,prompt)=>{const c=new Node('card'),group=new Node('div');c.append(group);root.append(c);return ['try','copy'].map(action=>{let b=new Node('button');b.dataset={ppCommandAction:action,ppCommandTitle:title,ppCommandText:prompt};group.append(b);return b;});};
 const a=add('Home / Studio','Open Studio HOME'), b=add('Storyboard','PlotPickle Studio: Open Storyboard');
 const manager=makeElaraCommands(api,env);manager.mount(root,'Elara');
 const tray=()=>root.children.flatMap(c=>c.children.filter(n=>n.className==='pp-command-tray card'));
 return {root,manager,a,b,calls,copies,tray};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('native exact commands have dedicated accessible actions, not generic append-copy',()=>{
 const output=renderElaraCommandActions('Home / Studio','Open Studio HOME',s=>s);
 assert.match(output,/Try in chat/);assert.match(output,/data-pp-command-text="Open Studio HOME"/);
 assert.doesNotMatch(output,/data-copy-text/);
});
test('six Try clicks share one retained preview; no send before explicit empty check; exact unsent draft',async()=>{
 const f=fixture();for(let i=0;i<6;i++)f.a[0].onclick();
 assert.equal(f.tray().length,1);assert.equal(f.calls.length,0);
 const [,field,label,prepare,,close]=f.tray()[0].children;const [check]=label.children;
 assert.equal(field.value,'Open Studio HOME');assert.equal(prepare.disabled,true);
 await prepare.onclick();assert.equal(f.calls.length,0);check.checked=true;check.onchange();
 await prepare.onclick();assert.equal(f.calls.length,1);
 assert.deepEqual(f.calls[0].slice(1),[{role:'user',content:[{type:'text',text:'Open Studio HOME'}],_meta:{'openai/message':{target:'active',send:false}}},true]);
 for(let i=0;i<6;i++)f.a[0].onclick();await prepare.onclick();assert.equal(f.calls.length,1);
 f.b[0].onclick();assert.equal(f.tray().length,1);assert.equal(field.value,'Open Studio HOME');
 close.onclick();assert.equal(f.tray().length,0);f.b[0].onclick();assert.equal(f.tray()[0].children[1].value,'PlotPickle Studio: Open Storyboard');
});
test('denied clipboard, repeated copy opens one selectable fallback with no host calls',async()=>{
 const f=fixture();for(let i=0;i<6;i++)f.a[1].onclick();await tick();
 assert.equal(f.tray().length,1);assert.equal(f.copies.length,1);assert.equal(f.calls.length,0);
 assert.equal(f.tray()[0].children[1].selected,true);assert.match(f.tray()[0].children.at(-1).textContent,/manually/);
});
test('unsupported host is honest copy fallback, not attempted send',async()=>{
 const f=fixture({support:false});f.a[0].onclick();const [,,label,prepare]=f.tray()[0].children;
 label.children[0].checked=true;label.children[0].onchange();await prepare.onclick();
 assert.equal(f.calls.length,0);assert.equal(prepare.disabled,true);
});
test('pending request cannot duplicate or disappear through navigation; uncertainty never retries automatically',async()=>{
 let release;const f=fixture({stage:()=>new Promise(resolve=>release=resolve)});
 f.a[0].onclick();let t=f.tray()[0];const [,,label,prepare,,close]=t.children;
 label.children[0].checked=true;label.children[0].onchange();const pending=prepare.onclick();
 for(let i=0;i<6;i++)f.a[0].onclick();await prepare.onclick();close.onclick();assert.equal(f.calls.length,1);assert.equal(f.tray().length,1);
 f.manager.suspend();assert.equal(f.tray().length,0);f.manager.mount(f.root,'Elara');assert.equal(f.tray().length,1);
 release('host-rejected');await pending;assert.match(t.children.at(-1).textContent,/not confirmed/);
 await prepare.onclick();assert.equal(f.calls.length,1);
});
import {runInNewContext,Script} from 'node:vm';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
test('integrated source preserves all fourteen exact prompt records and compiles',()=>{
 const records=source=>{const start=source.indexOf('Ag=[')+3;const end=source.indexOf('];var aP=',start)+1;assert.ok(start>2&&end>start);return runInNewContext(source.slice(start,end));};
 const updated=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 const expected=records(panel),actual=records(updated);
 assert.equal(expected.length,14);
 assert.equal(JSON.stringify(expected),JSON.stringify(actual));
 assert.equal(updated.split('__ppCommandActions(t.title,t.prompt,he)').length,3);
 assert.doesNotThrow(()=>new Script(updated.match(/<script type="module">([\s\S]*?)<\/script>/)[1]));
});
