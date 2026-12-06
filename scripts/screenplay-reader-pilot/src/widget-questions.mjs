import { setupQuestions } from './questions.mjs';

const frame = document.querySelector('iframe[data-reader]');
const root = document.querySelector('#chat-questions');
const readerOrigin = new URL(frame.src).origin;
// The draft and Send button live in the widget itself, not the nested PDF frame.
const questions = setupQuestions(root, {
  send: typeof window.openai?.sendFollowUpMessage === 'function'
    ? prompt => window.openai.sendFollowUpMessage({ prompt }) : undefined,
});
window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== readerOrigin || event.data?.type !== 'plotpickle:reader-page') return;
  questions.setPage(event.data.page);
});
// Recover the current page if a fast nested reader started before this module.
const askPage = () => frame.contentWindow?.postMessage({type:'plotpickle:request-page'}, readerOrigin);
frame.addEventListener('load', askPage);
askPage();
