// Narrow adapter for the existing Studio Site. No remote operations, publication, or version edits.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const [site,prepared]=process.argv.slice(2);
if(!site||!prepared)throw Error('Use: node integrate-hosted-reader.mjs STUDIO_SITE_CHECKOUT PREPARED_READER_SERVER');
const studioPath=resolve(site,'worker/studio/studio.mjs');
const routerPath=resolve(site,'worker/studio/router.mjs');
const buildPath=resolve(site,'scripts/release/build-studio-integration.mjs');
const [studio,router,build,assets,adapter]=await Promise.all([studioPath,routerPath,buildPath,resolve(prepared,'reader-assets.mjs'),resolve(prepared,'hosted-reader.mjs')].map(f=>readFile(f,'utf8')));
const replace=(source,old,next)=>{if(source.split(old).length!==2)throw Error('Studio source changed: '+old.slice(0,90));return source.replace(old,()=>next)};
const match=studio.match(/^const STUDIO_HTML=((?:"(?:\\.|[^"\\])*"))(\.replace.*)$/m);
if(!match)throw Error('Studio HTML structure changed');
const banner='<section class="asset" aria-label="Screenplay Reader pilot"><h2>The Second Chime</h2><p class="note">Original study draft v1. Read a page at a time and collect questions to copy into Chat.</p><a href="/learn/screenplay-reader/the-second-chime/">Read in Studio</a></section>';
const html=replace(JSON.parse(match[1]),"panel.insertAdjacentHTML('afterbegin',screenplayReferencePanel());","panel.insertAdjacentHTML('afterbegin',"+JSON.stringify(banner)+"+screenplayReferencePanel());");
const patchRouter="import {readerWorkspace,readerRoute} from './hosted-reader.mjs';\nimport {files as readerFiles} from './reader-assets.mjs';\nconst workspaceReader=readerWorkspace({files:readerFiles});\n"+replace(router,"    if (studioRoutes.has(path)","    if(path.startsWith(readerRoute))return workspaceReader.fetch(request);\n    if (studioRoutes.has(path)");
const patchBuild=replace(build,"await copyFile(new URL('../../worker/studio/router.mjs', import.meta.url), join(server, 'index.js'));","for(const module of ['reader-assets.mjs','hosted-reader.mjs']) await copyFile(new URL('../../worker/studio/'+module, import.meta.url), join(server,module));\nawait copyFile(new URL('../../worker/studio/router.mjs', import.meta.url), join(server, 'index.js'));");
await Promise.all([writeFile(studioPath,replace(studio,match[1],JSON.stringify(html))),writeFile(routerPath,patchRouter),writeFile(buildPath,patchBuild),writeFile(resolve(site,'worker/studio/reader-assets.mjs'),assets),writeFile(resolve(site,'worker/studio/hosted-reader.mjs'),adapter)]);
console.log('Prepared the existing Workspace Learn entry and private reader route; the MCP registry is unchanged.');
