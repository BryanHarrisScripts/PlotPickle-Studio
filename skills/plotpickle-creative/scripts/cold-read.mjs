// SPDX-License-Identifier: AGPL-3.0-or-later
// Source quotes are verified against declared printed-page text, not guessed from scene order.
export const MAX_SOURCE = 2 * 1024 * 1024;
const PAGE_HEADER = /^\[\[PAGE ([0-9]{1,3})\]\]$/;
const normalize = value => String(value).normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/gu, ' ').trim();
export const dispositions = ['Protect', 'Test', 'Leave alone'];
export const interpretations = ['Reader reaction', 'Productive suspense', 'Possible confusion', 'Unresolved'];
export const READER_BRIEF = 'Read only this clean screenplay, without the pitch or anyone else’s notes. Where did you first want to keep reading? Where did your attention slip or did you need to reread? What did you think you were watching as the ending unfolded, and what stayed with you after the last page? Page numbers help. Please don’t stop to fix anything.';
export const ELARA_BRIEF = 'PlotPickle Cold Read. Review only the clean screenplay I explicitly select in this chat. Do not open another story or use the pitch, outline, prior reviews, or author intent. Verify the exact draft and page coverage before reading. At page 10 note the expected story. Read through the ending before suggesting changes. Separate productive suspense, possible confusion, and unresolved questions. Each note needs a printed page, a short exact quote, the reader reaction, and Protect, Test, or Leave alone. Verify every quote on the stated page. If the source has no trustworthy pagination, label it unverified; do not guess a page or claim a full read of partial input. If you know the story, say this is a familiar-reader pilot, not independent feedback. Do not score quality, rewrite, save, share, or use an outside provider. Return the strongest things to protect and up to three concrete tests.';

export function indexPrintedPages(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Paste page-marked screenplay text first.');
  if (new TextEncoder().encode(text).byteLength > MAX_SOURCE) throw new Error('Page text exceeds 2 MiB.');
  const pages = new Map();
  let page = null, lines = [], expected = 1;
  const save = () => {
    if (page === null || page === 0) return;
    const value = normalize(lines.join('\n'));
    if (!value) throw new Error('Printed page ' + page + ' has no source text.');
    pages.set(page, value);
  };
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) {
    const match = PAGE_HEADER.exec(line.trim());
    if (match) {
      save();
      const next = Number(match[1]);
      if (next === 0 && page === null) page = 0;
      else {
        if (next !== expected) throw new Error('Expected printed page ' + expected + '; check for gaps, duplicates or a cover counted as page 1.');
        page = next; expected++;
      }
      lines = [];
    } else {
      if (/^\s*\[\[PAGE\b/.test(line)) throw new Error('Use the page marker [[PAGE 1]] on its own line.');
      if (page === null && line.trim()) throw new Error('Start with [[PAGE 1]], or [[PAGE 0]] for an unnumbered cover.');
      lines.push(line);
    }
  }
  save();
  if (!pages.size) throw new Error('No numbered screenplay pages found.');
  return pages;
}
export function verifyColdReadNote(pages, note) {
  const page = Number(note?.page), quote = normalize(note?.quote ?? '');
  if (!Number.isSafeInteger(page) || page < 1 || !pages.has(page)) return {ok: false, message: 'That printed page is not in the supplied text.'};
  if (quote.length < 12 || quote.length > 250) return {ok: false, message: 'Use an exact quote between 12 and 250 characters.'};
  if (!pages.get(page).includes(quote)) return {ok: false, message: 'The quote does not match this printed page.'};
  const observation = String(note?.observation ?? '').trim();
  if (!observation || observation.length > 1200) return {ok: false, message: 'Add a reader observation of up to 1,200 characters.'};
  if (!dispositions.includes(note.disposition) || !interpretations.includes(note.interpretation)) return {ok: false, message: 'Choose a reaction type and next step.'};
  return {ok: true, message: 'Quote matches the supplied page text. Verify the PDF edition separately.', note: {page, quote, observation, disposition: note.disposition, interpretation: note.interpretation}};
}
