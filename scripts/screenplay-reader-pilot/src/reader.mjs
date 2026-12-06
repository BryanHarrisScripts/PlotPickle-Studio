import { setupQuestions } from './questions.mjs';
import { AnnotationMode, GlobalWorkerOptions, getDocument } from './vendor/pdf.mjs';

GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.mjs', import.meta.url).href;
const $ = id => document.getElementById(id);
const previous = $('previous'), next = $('next'), number = $('number'), go = $('go');
const paper = $('paper'), canvas = $('page'), status = $('page-status'), error = $('error'), retry = $('retry');
const textView = $('page-text');
const pdfUrl = new URL('./the-second-chime.v1.pdf', import.meta.url);
let pdf, manifest, current = 1, pending = false;
const embedded = window.parent !== window && new URL(location.href).searchParams.get('embedded') === '1';
const questions = embedded ? null : setupQuestions($('questions'));
let visiblePage = null;
function publishPage(page) {
  visiblePage = page;
  questions?.setPage(page);
  // Only the page number is ever shared with the widget. No PDF text or drafts cross frames.
  if (embedded) window.parent.postMessage({type:'plotpickle:reader-page',page}, '*');
}
if (embedded) window.addEventListener('message', event => {
  if (event.source === window.parent && event.data?.type === 'plotpickle:request-page') publishPage(visiblePage);
});


function sync() {
  previous.disabled = pending || !pdf || current === 1;
  next.disabled = pending || !pdf || current === pdf.numPages;
  number.disabled = go.disabled = pending || !pdf;
}
function fail(message) {
  status.textContent = 'Screenplay unavailable';
  error.textContent = message;
  error.hidden = false;
  paper.hidden = true;
  publishPage(null);
  retry.hidden = false;
}
function clear() { error.hidden = true; error.textContent = ''; }
async function sha256(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(n => n.toString(16).padStart(2, '0')).join('');
}
async function render(target) {
  if (pending || !pdf || !Number.isInteger(target) || target < 1 || target > pdf.numPages) return;
  const active = document.activeElement;
  const restore = active === previous || active === next;
  pending = true;
  sync(); clear();
  try {
    const page = await pdf.getPage(target);
    const base = page.getViewport({scale:1});
    const width = Math.min(688, Math.max(232, window.innerWidth - 38));
    const cssViewport = page.getViewport({scale:width / base.width});
    const viewport = page.getViewport({scale:(width / base.width) * Math.min(devicePixelRatio || 1, 2)});
    const buffer = document.createElement('canvas');
    buffer.width = Math.ceil(viewport.width); buffer.height = Math.ceil(viewport.height);
    await page.render({canvasContext:buffer.getContext('2d'), canvas:buffer, viewport, annotationMode:AnnotationMode.DISABLE}).promise;
    canvas.width = buffer.width; canvas.height = buffer.height;
    canvas.style.width = cssViewport.width + 'px';
    canvas.getContext('2d').drawImage(buffer, 0, 0);
    textView.textContent = manifest.pages[target - 1];
    current = target;
    number.value = String(current);
    status.textContent = 'Page ' + current + ' of ' + pdf.numPages;
    paper.hidden = false;
    retry.hidden = true;
    publishPage(current);
  } catch {
    fail('This page couldn’t be displayed. Retry to reopen the original draft.');
    await pdf.destroy().catch(() => {});
    pdf = null;
  } finally {
    pending = false; sync();
    if (restore && pdf) (active.disabled ? (next.disabled ? previous : next) : active).focus();
    else if (restore) retry.focus();
  }
}
async function open() {
  if (pending) return;
  pending = true; retry.hidden = true; paper.hidden = true; clear();
  status.textContent = 'Opening screenplay…'; sync();
  try {
    const info = await fetch(new URL('./manifest.json', import.meta.url), {redirect:'error', credentials:'same-origin'});
    if (!info.ok) throw Error('manifest');
    manifest = await info.json();
    if (manifest.id !== 'the-second-chime' || manifest.draft !== 'Original study draft v1' || manifest.pages?.length !== 2) throw Error('draft');
    const response = await fetch(pdfUrl, {redirect:'error', credentials:'same-origin'});
    if (!response.ok) throw Error('document');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length !== manifest.pdfSize || await sha256(bytes) !== manifest.pdfSha256) throw Error('fingerprint');
    const task = getDocument({data:bytes, isEvalSupported:false, enableXfa:false, useSystemFonts:true, useWasm:false});
    pdf = await task.promise;
    if (pdf.numPages !== 2) throw Error('page count');
    number.max = String(pdf.numPages);
    pending = false;
    await render(1);
  } catch {
    if (pdf) await pdf.destroy().catch(() => {});
    pdf = null; pending = false;
    fail('The approved original draft couldn’t be opened. Retry to try the same draft.');
    sync();
  }
}
previous.addEventListener('click', () => render(current - 1));
next.addEventListener('click', () => render(current + 1));
retry.addEventListener('click', open);
$('jump').addEventListener('submit', evt => {
  evt.preventDefault();
  if (!pdf || pending) return;
  const wanted = number.valueAsNumber;
  if (!Number.isInteger(wanted) || wanted < 1 || wanted > pdf.numPages) {
    error.textContent = 'Enter a whole page number from 1 to ' + pdf.numPages + '.';
    error.hidden = false;
    number.focus();
    return;
  }
  render(wanted);
});
open();
