import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const source = resolve(process.argv[2] ?? resolve(here, '../../skills/plotpickle-creative/data/screenplay-study-pilot/the-second-chime.v1.json'));
const dist = resolve(here, 'dist');
const digest = value => createHash('sha256').update(value).digest('hex');
const expected = 'be71d672b2c774cc6d5a0569da0752574b53ebd89e9044d4029ab316b1c30704';
const bytes = await readFile(source);
if (digest(bytes) !== expected) throw Error('Only the approved original v1 fixture can be built.');
const draft = JSON.parse(bytes);
await mkdir(resolve(dist, 'vendor'), { recursive: true });
for (const file of ['index.html', 'reader.mjs', 'reader.css', 'questions.mjs', 'widget-questions.mjs']) await copyFile(resolve(here, 'src', file), resolve(dist, file));
for (const file of ['pdf.mjs', 'pdf.worker.mjs']) await copyFile(resolve(here, 'node_modules/pdfjs-dist/build', file), resolve(dist, 'vendor', file));
await copyFile(resolve(here, 'node_modules/pdfjs-dist/LICENSE'), resolve(dist, 'vendor/LICENSE.pdfjs.txt'));
const pdf = resolve(dist, 'the-second-chime.v1.pdf');
execFileSync(process.env.PYTHON ?? 'python3', [resolve(here, 'make-fixture.py'), source, pdf], { stdio: 'inherit' });
const pdfBytes = await readFile(pdf);
const manifest = {
  id: draft.id, title: draft.title, draft: draft.draft, originalSourceSha256: expected,
  pdfSha256: digest(pdfBytes), pdfSize: pdfBytes.length,
  pages: draft.pages.map(p => p.scenes.flatMap(s => [s.heading, ...s.passages.map(a => a.text)]).join('\n\n'))
};
await writeFile(resolve(dist, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Prepared one two-page PDF with verified original SHA-256.');
