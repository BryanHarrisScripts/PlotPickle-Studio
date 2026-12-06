// Apply only to an isolated copy of the Sites source. No deploy or network operations.
import {readFile,writeFile,copyFile,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';

if (process.argv.length!==3) throw Error('Usage: node apply-studio-preview.mjs <isolated Sites checkout>');
const root=resolve(process.argv[2]);
if (root.endsWith('/.sites-checkout')) throw Error('Use an isolated copy, not the live checkout.');
const worker=join(root,'worker/studio/studio.mjs'), build=join(root,'scripts/release/build-studio-integration.mjs');
const module=join(root,'worker/studio/pacing-preview.mjs');
if (await access(module).then(()=>true,()=>false)) throw Error('Pacing module already exists.');
const required=(s,a,b)=>{
  const start=s.indexOf(a);
  if(start<0||s.indexOf(a,start+a.length)>=0) throw Error('Different Sites baseline: '+a.slice(0,75));
  return s.slice(0,start)+b+s.slice(start+a.length);
};
const storyboard="if(!embedded)storyboardAudience.mount($('applicationPanel'),state,skinBlock,skinMini,call,()=>state);";
const timeline=String.raw`<div class=\"timeline\" id=\"lanes\"></div>`;
let script=await readFile(worker,'utf8');
script=required(script,"import { storyboardAudienceScript } from './storyboard-audience.mjs';",
  "import { storyboardAudienceScript } from './storyboard-audience.mjs';\nimport { pacingPreviewScript } from './pacing-preview.mjs';");
script=required(script,String.raw`\n__STORYBOARD_70_SCRIPT__\n`,String.raw`\n__STORYBOARD_70_SCRIPT__\n__PACING_PREVIEW_SCRIPT__\n`);
script=required(script,".replace('__STORYBOARD_70_SCRIPT__',()=>storyboardAudienceScript)",
  ".replace('__STORYBOARD_70_SCRIPT__',()=>storyboardAudienceScript).replace('__PACING_PREVIEW_SCRIPT__',()=>pacingPreviewScript)");
const workspaceAddress="pacingPreview.workspaceAddress(selected()?.address,skinAddress(state))";
const breadcrumbStart="const addr=skinAddress(state);$('breadcrumb').textContent='HOME / Storyboard / '+state.project.title";
script=required(script,storyboard,storyboard+
  String.raw`\n if(!embedded)pacingPreview.mount($('applicationPanel'),state,skinBlock,skinMini,call,()=>state);`);
const start=script.indexOf('const STUDIO_HTML='),end=script.indexOf('const STUDIO_HOME_HTML=');
if(start<0||end<=start) throw Error('Hosted studio template not found.');
let studio=script.slice(start,end);
studio=required(studio,breadcrumbStart,"const addr="+workspaceAddress+";$('breadcrumb').textContent='HOME / Storyboard / '+state.project.title");
studio=required(studio,timeline,timeline+String.raw`<div id=\"pacingTimeline\"></div>`);
studio=required(studio,'function renderTimeline(){const t=state.timeline',
  "function renderTimeline(){if(!embedded){const pane=$('pacingTimeline'), addr="+workspaceAddress+", key=JSON.stringify([state.project?.id,state.project?.ppfSha256,state.revision,addr?.block,addr?.miniBlock]);if(pane.dataset.pacing!==key){pane.dataset.pacing=key;pane.replaceChildren();if(addr)pacingPreview.mount(pane,state,addr.block,addr.miniBlock,call,()=>state);}}const t=state.timeline");
script=script.slice(0,start)+studio+script.slice(end);
const builder=await readFile(build,'utf8');
const copy="await copyFile(new URL('../../worker/studio/storyboard-audience.mjs', import.meta.url), join(server, 'storyboard-audience.mjs'));";
const patched=required(builder,copy,copy+"\nawait copyFile(new URL('../../worker/studio/pacing-preview.mjs', import.meta.url), join(server, 'pacing-preview.mjs'));");
await copyFile(new URL('./pacing-preview.mjs',import.meta.url),module);
await writeFile(worker,script);
await writeFile(build,patched);
