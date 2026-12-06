// Prepare the existing Studio Site source in a disposable integration checkout. No Git push or deploy.
import { readFile, writeFile, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const [site, prepared] = process.argv.slice(2);
if(!site||!prepared)throw Error('Use: node integrate-hosted-reader.mjs STUDIO_SITE_CHECKOUT PREPARED_READER_SERVER');
const paths={
 studio:resolve(site,'worker/studio/studio.mjs'),
 router:resolve(site,'worker/studio/router.mjs'),
 build:resolve(site,'scripts/release/build-studio-integration.mjs')
};
const [studioSource,routerSource,buildSource,assets,adapter]=await Promise.all([
 ...Object.values(paths).map(p=>readFile(p,'utf8')),
 ...['reader-assets.mjs','hosted-reader.mjs'].map(p=>readFile(resolve(prepared,p),'utf8'))
]);
if(!assets.includes('https://plotpickle.com/learn/screenplay-reader/the-second-chime/') || assets.includes('plotpickle-reader-staging.'))throw Error('Production assets must be built for the exact existing PlotPickle origin.');
const replace=(text,old,next)=>{if(text.split(old).length!==2)throw Error('Studio source changed: '+old.slice(0,95));return text.replace(old,()=>next)};
const widget='/learn/screenplay-reader/the-second-chime/';
const publicHtml=/^const STUDIO_HTML=((?:"(?:\\.|[^"\\])*"))(\.replace.*)$/m;
const match=studioSource.match(publicHtml);
if(!match) throw Error('Studio HTML structure changed');
const banner=`<section class="asset" aria-label="Screenplay Reader pilot"><h2>The Second Chime</h2><p class="note">Original study draft v1. Read a page at a time and collect questions for Elara.</p><a href="${widget}">Read in Studio</a></section>`;
const html=replace(JSON.parse(match[1]),"panel.insertAdjacentHTML('afterbegin',screenplayReferencePanel());","panel.insertAdjacentHTML('afterbegin',"+JSON.stringify(banner)+"+screenplayReferencePanel());");
let studio=replace(studioSource,match[1],JSON.stringify(html));
studio=replace(studio,"case 'tools/list':return rpc(id,{tools:[CHECK,TOOL,...STUDIO_TOOLS]});","case 'tools/list':return rpc(id,{tools:[CHECK,TOOL,...STUDIO_TOOLS,readerRuntime.tool]});");
studio=replace(studio,"case 'resources/list':return rpc(id,{resources:[","case 'resources/list':return rpc(id,{resources:[{uri:readerRuntime.tool._meta.ui.resourceUri,name:'The Second Chime reader',mimeType:'text/html;profile=mcp-app'},");
studio=replace(studio,"case 'resources/read':\n","case 'resources/read':\n  if(input.params?.uri===readerRuntime.tool._meta.ui.resourceUri)return readerRuntime.fetch(new Request(request.url,{method:'POST',headers:request.headers,body:JSON.stringify(input)}));\n");
studio=replace(studio,"case 'tools/call':\n","case 'tools/call':\n  if(input.params?.name===readerRuntime.tool.name)return readerRuntime.fetch(new Request(request.url,{method:'POST',headers:request.headers,body:JSON.stringify(input)}));\n");
const wire="import {readerServer} from './hosted-reader.mjs';\nimport {files as readerFiles,widget as readerWidget} from './reader-assets.mjs';\nconst readerRuntime=readerServer({files:readerFiles,widget:readerWidget,origin:'https://plotpickle.com'});\n";
studio=wire+studio;
const router=wire+replace(routerSource,"    if (studioRoutes.has(path)","    if(path.startsWith('/learn/screenplay-reader/the-second-chime/'))return readerRuntime.fetch(request);\n    if (studioRoutes.has(path)");
const nextBuild=replace(buildSource,"await copyFile(new URL('../../worker/studio/router.mjs', import.meta.url), join(server, 'index.js'));", "for(const module of ['reader-assets.mjs','hosted-reader.mjs']) await copyFile(new URL('../../worker/studio/'+module, import.meta.url), join(server,module));\nawait copyFile(new URL('../../worker/studio/router.mjs', import.meta.url), join(server, 'index.js'));");
await Promise.all([writeFile(paths.studio,studio),writeFile(paths.router,router),writeFile(paths.build,nextBuild),
 writeFile(resolve(site,'worker/studio/reader-assets.mjs'),assets),writeFile(resolve(site,'worker/studio/hosted-reader.mjs'),adapter)]);
console.log('Prepared Learn, Workspace and MCP source in the supplied Studio checkout. No release triggered.');
