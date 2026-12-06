import { fileURLToPath } from 'node:url';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const here=fileURLToPath(new URL('.',import.meta.url));
const [dest]=process.argv.slice(2);
if(!dest)throw Error('Use: build-hosted-reader.mjs OUTPUT_SERVER_DIR');
await mkdir(dest,{recursive:true});
const dist=resolve(here,'dist');
const types={'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','mjs':'text/javascript; charset=utf-8','json':'application/json','pdf':'application/pdf','txt':'text/plain; charset=utf-8'};
const files={};
for(const name of ['index.html','reader.css','reader.mjs','questions.mjs','manifest.json','the-second-chime.v1.pdf','vendor/pdf.mjs','vendor/pdf.worker.mjs','vendor/LICENSE.pdfjs.txt']) {
  files[name]={type:types[name.split('.').pop()],data:(await readFile(resolve(dist,name))).toString('base64')};
}
await writeFile(resolve(dest,'reader-assets.mjs'),'export const files='+JSON.stringify(files)+';\n');
await copyFile(resolve(here,'hosted-reader.mjs'),resolve(dest,'hosted-reader.mjs'));
console.log('Prepared the signed-in Workspace-only reader assets.');
