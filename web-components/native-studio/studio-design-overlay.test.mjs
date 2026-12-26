import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {studioDesignGroups} from './studio-design-overlay.mjs';
const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
test('approved grouped navigation is exact; every old route survives and Home is unchanged',()=>{
 const config=JSON.parse(readFileSync(new URL('../../config/surface-navigation.v2.json',import.meta.url),'utf8'));
 assert.deepEqual(studioDesignGroups.map(([label,items])=>({label,items})),config.loadedStoryGroups);
 const match=html.match(/Dh=Object\.freeze\((\[\[.*?\]\])\),cr=null/);assert.ok(match);assert.deepEqual(JSON.parse(match[1]),studioDesignGroups);
 const labels=studioDesignGroups.flatMap(([,a])=>a);assert.equal(labels.length,new Set(labels).size);
 assert.equal(labels.length,18);for(const s of ['Story','Structure','Bible','Treatment','Screenplay','Characters','Wardrobe','World','Storyboard','Motion','Posters','Editor','Voices','Foley','Music','Pitch'])assert.ok(labels.includes(s));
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
