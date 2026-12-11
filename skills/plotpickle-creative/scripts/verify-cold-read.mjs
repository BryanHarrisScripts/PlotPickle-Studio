// SPDX-License-Identifier: AGPL-3.0-or-later
import {createHash} from 'node:crypto';
import {readFileSync, statSync} from 'node:fs';
import {indexPrintedPages, verifyColdReadNote, MAX_SOURCE} from './cold-read.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function load(path, max) {
  const st = statSync(path);
  if (!st.isFile() || !st.size || st.size > max) throw new Error('Required local input is missing or too large.');
  return readFileSync(path);
}
try {
  const [sourcePath, sourceSha, printedCount, notesPath, ...extra] = process.argv.slice(2);
  if (!sourcePath || !/^[a-f0-9]{64}$/.test(sourceSha ?? '') || !/^[1-9]\d{0,2}$/.test(printedCount ?? '') || !notesPath || extra.length) {
    throw new Error('Use: verify-cold-read.mjs PAGE_TEXT_FILE PAGE_TEXT_SHA256 PRINTED_PAGE_COUNT NOTES_JSON');
  }
  const bytes = load(sourcePath, MAX_SOURCE);
  if (hash(bytes) !== sourceSha) throw new Error('Numbered source text does not match the supplied SHA-256.');
  const pages = indexPrintedPages(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
  if (pages.size !== Number(printedCount)) throw new Error('Printed page count is incomplete or different.');
  const notes = JSON.parse(load(notesPath, 128 * 1024).toString('utf8'));
  if (!Array.isArray(notes) || notes.length < 1 || notes.length > 50) throw new Error('Provide 1 through 50 notes as an array.');
  const checks = notes.map((note, index) => {
    const result = verifyColdReadNote(pages, note);
    return {index, printedPage: result.note?.page ?? null, match: result.ok, ...(result.ok ? {} : {reason: result.message})};
  });
  const verified = checks.filter(r=>r.match).length;
  process.stdout.write(JSON.stringify({
    schema:'plotpickle.cold-read-evidence.v1',
    status:verified===checks.length?'verified-text-anchors':'some-anchors-unverified',
    pageTextSha256:sourceSha, printedPages:pages.size, checked:checks.length, verified, checks,
    scope:'Exact numbered text only; verify the original PDF and its cover offset separately. No quality verdict.',
    projectWritten:false
  },null,2)+'\n');
  if (verified !== checks.length) process.exitCode = 2;
} catch(error) {
  // Don't print filesystem paths or parser text from private read inputs.
  process.stderr.write('Cold Read blocked: '+(error.code?'Could not read the selected local inputs.':error instanceof SyntaxError?'Notes must be valid JSON.':error.message)+'\n');
  process.exitCode = 1;
}
