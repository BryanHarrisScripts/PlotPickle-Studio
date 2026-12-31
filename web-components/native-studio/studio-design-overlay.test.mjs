import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {studioDesignGroups,studioDesignSubtitles,studioDesignSubtitle} from './studio-design-overlay.mjs';
const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
test('approved grouped navigation is exact; every old route survives and Home is unchanged',()=>{
 const config=JSON.parse(readFileSync(new URL('../../config/surface-navigation.v2.json',import.meta.url),'utf8'));
 assert.deepEqual(studioDesignGroups.map(([label,items])=>({label,items:items.filter(v=>v!=='Storyboard')})),config.loadedStoryGroups);
 const match=html.match(/Dh=Object\.freeze\((\[\[.*?\]\])\),cr=null/);assert.ok(match);assert.deepEqual(JSON.parse(match[1]),studioDesignGroups);
 const labels=studioDesignGroups.flatMap(([,a])=>a);assert.equal(labels.length,new Set(labels).size);
 assert.equal(labels.length,21);for(const s of ['Story','Structure','Bible','Treatment','Screenplay','Characters','Wardrobe','World','Motion','Posters','Editor','Voices','Foley','Music','Pitch'])assert.ok(labels.includes(s));
 assert.match(html,/Nh=Object\.freeze\(\[\["Elara"/);assert.deepEqual(config.cards.map(c=>c.label),['Elara','Learn','Storyboard','Library','Plugins','Reports']);
 assert.match(html,/function Ns\(e\).*?Dh\.some/);assert.match(html,/Studio revision "\+J\.pin\.studioRevision/);
});
test('actual integrated HTML compiles and adds only scoped new native surfaces',()=>{
 for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 for(const s of ['ppAssetsDrawer','aria-haspopup="dialog"','studio_native_read_story_design','studio_native_save_story_design','studio_native_export_package','Prepare private package','Download verified ZIP','Scope changed. Prepare a fresh package','Optional three-act lens','one stored Studio foundation','Private local download only'])assert.ok(html.toLowerCase().includes(s.toLowerCase()),s);
 assert.match(html,/4 Acts \\xB7 12 Sequences \\xB7 24 Blocks/);
 assert.match(html,/No automatic update\./);assert.match(html,/source or package changed/i);
 assert.match(html,/No remote link, password, expiration or revocation/);
 assert.match(html,/Use ChatGPT's own conversation and composer/);
 assert.match(html,/ppAssetsDrawer\{height:100%;width:100%\}/);
});

test('all 20 loaded feature views have exact subtitles; global pages stay plain',()=>{
 const contract=JSON.parse(readFileSync(new URL('../../config/surface-navigation.v2.json',import.meta.url),'utf8'));
 assert.deepEqual(studioDesignSubtitles,contract.designSubtitles);
 assert.deepEqual(studioDesignSubtitles,{"StoryMap": "PickleMap", "Story": "PickleStory", "Structure": "PicklePlot", "Bible": "PickleBible", "Treatment": "PickleTreat", "Screenplay": "PicklePlay", "Lookbook": "PicklePalette", "Characters": "PicklePsyche", "Wardrobe": "PickleStyle", "World": "PickleWorld", "Storyboard": "PickleFrame", "ScratchVoices": "PickleScratch", "Motion": "PickleMotion", "Editor": "PickleCut", "Voices": "PickleFinal", "Foley": "PickleEffects", "Music": "PickleGroove", "Posters": "PickleArt", "Pitch": "PicklePitch", "Export": "PicklePack"});
 for(const [view,subtitle] of Object.entries(studioDesignSubtitles)){assert.equal(studioDesignSubtitle(view,true),subtitle);assert.equal(studioDesignSubtitle(view,false),'');assert.ok(html.includes(subtitle))}
 for(const view of ['Home','Learn','Library','Plugins','Reports'])assert.equal(studioDesignSubtitle(view,true),'');
 assert.match(html,/id="ppDesignSubtitle" class="pp-design-subtitle" hidden/);
 assert.match(html,/node\.textContent=oe&&ue\?subtitle:""/);
 assert.match(html,/if\(e==="Export \/ Package"\)e="Export"/);
 assert.match(html,/<h2>Export<\/h2>/);
 assert.match(html,/\['Story','Structure','Bible','Treatment','Screenplay'\]\.includes\(v\)\?v:'Writing Craft Lab'/);
 assert.deepEqual(studioDesignGroups.find(([g])=>g==='Design')[1],['Lookbook','Characters','Wardrobe','World']);
 assert.deepEqual(studioDesignGroups.find(([g])=>g==='Assets')[1],['ScratchVoices','Motion','Foley','Music','Posters']);
});
