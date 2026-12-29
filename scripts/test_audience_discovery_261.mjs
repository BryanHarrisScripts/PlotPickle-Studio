import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {Script} from 'node:vm';
import {INTEGRATED_LEARN_TOPICS} from '../web-components/native-studio/integrated-learn-lessons.mjs';
import {scopeSnapshot,craftPrompt,prepareCraftDraft,augmentIntegratedLearnPanel} from '../web-components/native-studio/integrated-learn-overlay.mjs';
import {augmentNativePanel} from '../web-components/native-studio/wardrobe-native-overlay.mjs';
import panel from '../web-components/native-studio/native-panel.mjs';
import {bookLinks} from '../web-components/native-studio/storymap.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const lab=JSON.parse(read('skills/plotpickle-creative/data/learn/writing-craft-lab.json'));
const lesson=lab.lessons.find(x=>x.number===110);
const discovery=lesson.sections.filter(x=>x.heading.includes('Audience Discovery Lab'));
const reference=read('skills/plotpickle-creative/references/audience-discovery-lab.md');
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
test('canonical lesson and native projection agree; existing lesson and book mapping preserved',()=>{
 assert.deepEqual(lab,INTEGRATED_LEARN_TOPICS.find(x=>x.topic.id==='writing-craft-lab'));
 assert.equal(lab.lessonCount,8);assert.equal(lesson.id,'pitch-promise-lab');assert.equal(lesson.sources.length,0);
 assert.equal(discovery.length,2);
 assert.equal(lesson.sections.filter(x=>x.heading==='Optional: From Screenplay to Greenlight').length,1);
 assert.equal(lesson.sections.filter(x=>x.heading==='Optional: Audience-specific pitch writing').length,1);
 const ix=JSON.parse(read('skills/plotpickle-creative/data/curriculum-index.json'));
 assert.equal(ix.lessonCount,116);assert.equal(ix.sourceCount,162);assert.equal(ix.topics.length,17);
 assert.equal(bookLinks.length,24);assert.equal(bookLinks[21].lesson,lesson.id);
});
test('three independent original practice cases, consent, rights and evidence boundaries',()=>{
 assert.equal(discovery[1].paragraphs.length,4);
 for(const name of ['indie short','feature','educational PlotPickle promotion'])assert.ok(discovery[1].paragraphs.some(x=>x.includes(name)),name);
 for(const phrase of ['unknown rate','certain viral hit','Never invent account metrics','OpenAI-first','No denominator','No causal attribution','rights separately','accessibility','no actual assets, outreach or publication'])assert.ok(reference.includes(phrase),phrase);
 for(const name of ['plotpickle-creative','plotpickle-elara','plotpickle-posters','plotpickle-pitch-deck']){
 const file=new URL('../skills/'+name+'/SKILL.md',import.meta.url);
 const link=readFileSync(file,'utf8').match(/\]\(([^)]+audience-discovery-lab\.md)\)/)?.[1];assert.ok(link,name);assert.ok(existsSync(new URL(link,file)),name);}
});
test('fictional coaching prompts remain unsent; exact-source and stale confirmation guards',async()=>{
 const prompt=craftPrompt(lesson,null);
 for(const phrase of ['Do not open a saved story','Ask whether they want the optional lab','Missing is not zero','No replacement text, rewrite, Save, Lock, generation'])assert.ok(prompt.includes(phrase),phrase);
 assert.ok(!craftPrompt(lab.lessons.find(l=>l.number===109),null).includes('Audience Discovery Lab'));
 const pin={title:'Fictional fixture',projectId:'fixture-audience-261',ppfSha256:'a'.repeat(64),sourceRevision:1,studioRevision:2,sourceBytesVerified:true};
 const saved=scopeSnapshot({pin},{scope:'block',block:1,miniBlock:null,act:1,sequence:1},'Pitch');
 let reads=0,stages=0,revision=1;
 const host={callServerTool:async({name,arguments:args})=>{assert.equal(name,'studio_get_state');assert.deepEqual(args,{});reads++;return {structuredContent:{project:{id:pin.projectId,ppfSha256:pin.ppfSha256,sourceRevision:1},revision}}}};
 const stage=async(_,message)=>{assert.equal(message._meta['openai/message'].send,false);assert.match(message.content[0].text,/Audience Discovery Lab/);assert.ok(message.content[0].text.includes(pin.ppfSha256));stages++;return 'draft-staged'};
 assert.equal(await prepareCraftDraft(host,lesson,saved,{stage}),'confirmation-required');assert.equal(reads,0);
 assert.equal(await prepareCraftDraft(host,lesson,saved,{stage,confirmed:true}),'stale');assert.equal(stages,0);
 revision=2;assert.equal(await prepareCraftDraft(host,lesson,saved,{stage,confirmed:true}),'draft-staged');assert.equal(stages,1);assert.equal(reads,2);
});
test('exact native overlay compiles and carries one optional lab prompt',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 assert.ok(html.includes('If the writer chooses the optional Audience Discovery Lab'));
 assert.ok(html.includes('send:false'));
});
test('actual staged 3.1.8 worker serves canonical lesson and rendered optional sections with no storage',async()=>{
 const root=new URL('../dist/trial/runtime/',import.meta.url);
 assert.ok(existsSync(root),'Stage independently verified 3.1.8 public baseline and two candidate Learn files');
 const {default:engine}=await import(new URL('studio.mjs',root));
 const {default:hostPanel}=await import(new URL('native/native-panel.mjs',root));
 const {augmentNativePanel:wardrobe}=await import(new URL('native/wardrobe-native-overlay.mjs',root));
 const {augmentIntegratedLearnPanel:augment}=await import(new URL('native/integrated-learn-overlay.mjs',root));
 const {createProductionNativeWorker}=await import(new URL('native/production-native-worker.mjs',root));
 const html=augment(wardrobe(hostPanel)),worker=createProductionNativeWorker(engine,html);
 const env=new Proxy({PLOTPICKLE_STORYBOARD_VERTICALS:'1'},{get(t,k){if(['D1','DB','BUCKET'].includes(k))throw Error('Unexpected storage');return t[k]}});
 const run=async(name,args={})=>{
 const resp=await worker.fetch(new Request('https://fixture.invalid/mcp',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'audience-fixture'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env);
 const r=(await resp.json()).result;assert.ok(!r.isError,JSON.stringify(r));return r.structuredContent;};
 const payload=await run('studio_get_lesson',{topic:'writing-craft-lab',lessonId:lesson.id});
 assert.equal(payload.projectWritten,false);assert.deepEqual(payload.lesson.sections,lesson.sections);
 const catalog=await run('studio_list_lessons');assert.equal(catalog.lessonCount,116);assert.equal(catalog.topics.length,17);
 const i=html.indexOf('function mP('),j=html.indexOf('var F=',i);assert.ok(i>=0&&j>i);
 const render=new Function('he','ge','Xo','Ht','ab','mr',html.slice(i,j)+';return mP')(
 esc,x=>'<p>'+esc(x)+'</p>',xs=>'<ul>'+(xs??[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>',(a,b)=>'<section><h3>'+esc(a)+'</h3>'+b+'</section>',()=>'<section>A/B fixture</section>',(t,u)=>esc(t));
 const output=render(payload.lesson);
 for(const s of discovery){assert.ok(output.includes(esc(s.heading)));for(const point of [...(s.paragraphs??[]),...(s.points??[])])assert.ok(output.includes(esc(point)));}
});
