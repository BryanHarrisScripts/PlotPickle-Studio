import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, writeFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const here=fileURLToPath(new URL('.',import.meta.url));
const [dest,origin,projectId]=process.argv.slice(2);
if(!dest||!origin||!/^appgprj_[a-z0-9]+$/.test(projectId??''))throw Error('Use: build-hosted-reader.mjs SITE_CHECKOUT SITE_ORIGIN SITE_ID');
const server=resolve(dest,'dist/server');
await mkdir(server,{recursive:true});
await mkdir(resolve(dest,'dist/.openai'),{recursive:true});
await mkdir(resolve(dest,'.openai'),{recursive:true});
const config=JSON.stringify({project_id:projectId,capabilities:['mcp']},null,2)+'\n';
await writeFile(resolve(dest,'.openai/hosting.json'),config);
await writeFile(resolve(dest,'dist/.openai/hosting.json'),config);
const dist=resolve(here,'dist');
const fixture=JSON.parse(await readFile(resolve(dist,'manifest.json'),'utf8'));
const tmp=await mkdtemp(resolve(tmpdir(),'second-chime-'));
let pages;
try {
  execFileSync('pdftoppm',['-r','110','-png',resolve(dist,'the-second-chime.v1.pdf'),resolve(tmp,'page')]);
  pages=await Promise.all(fixture.pages.map(async (_,i)=>(await readFile(resolve(tmp,'page-'+(i+1)+'.png'))).toString('base64')));
} finally {await rm(tmp,{force:true,recursive:true})}
const types={'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','mjs':'text/javascript; charset=utf-8','json':'application/json','pdf':'application/pdf'};
const files={};
for(const name of ['index.html','reader.css','reader.mjs','questions.mjs','manifest.json','the-second-chime.v1.pdf','vendor/pdf.mjs','vendor/pdf.worker.mjs']){
 files[name]={type:types[name.split('.').pop()],data:(await readFile(resolve(dist,name))).toString('base64')};
}
const html=await readFile(resolve(dist,'index.html'),'utf8');
const css=await readFile(resolve(dist,'reader.css'),'utf8');
const questions=(await readFile(resolve(dist,'questions.mjs'),'utf8')).replaceAll('export function ','function ');
const ui=html.replace('<link rel="stylesheet" href="./reader.css">','<style>'+css+'</style>')
  .replace('<script type="module" src="./reader.mjs"></script>','')
  .replace('<canvas id="page" aria-hidden="true"></canvas>','<img id="page" width="688" alt="" style="display:block;width:100%;height:auto;border-radius:.3rem">')
  .replace('</footer>','</footer><p><a href="'+origin+'/learn/screenplay-reader/the-second-chime/" target="_blank" rel="noopener noreferrer">Open reader in Studio Workspace</a></p>')
  .replace('</body>',`<script>${questions}
const imagePages=${JSON.stringify(pages)};
const textPages=${JSON.stringify(fixture.pages)};
const $=id=>document.getElementById(id);
const ask=setupQuestions($('questions'),{send:typeof window.openai?.sendFollowUpMessage==='function'?prompt=>window.openai.sendFollowUpMessage({prompt}):undefined});
let current=1;
function show(n){
  if(!Number.isInteger(n)||n<1||n>2)return;
  current=n;$('page').src='data:image/png;base64,'+imagePages[n-1];$('page-text').textContent=textPages[n-1];
  $('paper').hidden=false;$('error').hidden=true;
  $('page-status').textContent='Page '+n+' of 2';$('number').value=String(n);$('number').max='2';
  $('previous').disabled=n===1;$('next').disabled=n===2;$('go').disabled=$('number').disabled=false;
  ask.setPage(n);
}
$('previous').onclick=()=>show(current-1);$('next').onclick=()=>show(current+1);
$('jump').onsubmit=e=>{e.preventDefault();const n=$('number').valueAsNumber;if(!Number.isInteger(n)||n<1||n>2){$('error').textContent='Enter a whole page number from 1 to 2.';$('error').hidden=false;return;}show(n)};
show(1);
</script></body>`);
await writeFile(resolve(server,'reader-assets.mjs'),'export const files='+JSON.stringify(files)+';\nexport const widget='+JSON.stringify(ui)+';\n');
await copyFile(resolve(here,'hosted-reader.mjs'),resolve(server,'hosted-reader.mjs'));
await writeFile(resolve(server,'index.js'),`import {files,widget} from './reader-assets.mjs';\nimport {readerServer} from './hosted-reader.mjs';\nexport default readerServer({files,widget,origin:${JSON.stringify(origin)}});\n`);
console.log('Built hosted reader with an embedded '+Buffer.byteLength(ui)+' byte widget.');
