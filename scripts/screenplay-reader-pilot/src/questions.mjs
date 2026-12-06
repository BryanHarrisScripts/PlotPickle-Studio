const maxQuestions = 24;
const maxLength = 600;

export function formatQuestions(entries) {
  if (!entries.length) return '';
  return [
    'Elara, help me study The Second Chime, Original study draft v1. Use only the bundled original if available.',
    'Answer each numbered question with its page reference, distinguish what the text shows from interpretation, and say when the evidence is missing. Finish with one short synthesis across the questions.',
    '',
    ...entries.map(({page,text},i) => `${i + 1}. [Page ${page}] ${text}`),
  ].join('\n');
}

export function setupQuestions(root, { send, clipboard = globalThis.navigator?.clipboard } = {}) {
  // Draft questions live only in this open reader or widget. There is no server or browser-storage write.
  const entries = [], drafts = new Map();
  let current = null, reviewed = false, pending = false, sent = '';
  root.hidden = true;
  root.classList.add('study-questions');
  root.innerHTML = `
    <h2>Questions for Elara</h2>
    <p class="muted">Save questions as you read, then review them together. Drafts stay in this open reader. Nothing is sent automatically.</p>
    <form data-role="add-form">
      <label for="reader-question">Question for this page</label>
      <textarea id="reader-question" rows="2" maxlength="${maxLength}" required></textarea>
      <button type="submit">Add question</button>
    </form>
    <ol aria-label="Saved screenplay questions"></ol>
    <button type="button" data-role="review">Review all questions</button>
    <section data-role="review-panel" hidden>
      <label for="reader-message">Message for Elara</label>
      <textarea id="reader-message" rows="7" readonly></textarea>
      <div class="batch-actions">
        <button type="button" data-role="copy">Copy all questions</button>
        <button type="button" data-role="send" hidden>Send all to Elara</button>
      </div>
    </section>
    <p data-role="status" role="status" aria-live="polite"></p>`;
  const get = role => root.querySelector(`[data-role="${role}"]`);
  const form = get('add-form'), label = form.querySelector('label'), input = form.querySelector('textarea');
  const add = form.querySelector('button'), list = root.querySelector('ol'), review = get('review');
  const panel = get('review-panel'), output = panel.querySelector('textarea'), copy = get('copy'), sendButton = get('send');
  const status = get('status');
  const announce = message => { status.textContent = message; };

  function sync() {
    input.disabled = add.disabled = current === null || entries.length >= maxQuestions || pending;
    label.textContent = current === null ? 'Question for this page' : 'Question for page ' + current;
    review.textContent = 'Review all questions (' + entries.length + ')';
    review.disabled = entries.length === 0 || pending;
    panel.hidden = !reviewed || entries.length === 0;
    output.value = formatQuestions(entries);
    copy.disabled = !output.value || pending;
    sendButton.hidden = typeof send !== 'function';
    sendButton.disabled = !reviewed || !output.value || pending || sent === output.value;
    list.replaceChildren(...entries.map(({page,text}, n) => {
      const item = document.createElement('li');
      const question = document.createElement('span');
      question.textContent = 'Page ' + page + ' · ' + text;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Remove';
      button.setAttribute('aria-label','Remove question ' + (n + 1) + ' from page ' + page);
      button.disabled = pending;
      button.addEventListener('click', () => {
        entries.splice(n,1);
        reviewed = false;
        sync();
        (list.querySelectorAll('button')[Math.min(n, entries.length - 1)] ?? input).focus();
        announce('Question removed.');
      });
      item.append(question,button);
      return item;
    }));
  }
  function setPage(page) {
    if (!(page === null || Number.isInteger(page) && page >= 1 && page <= 2)) return;
    if (current !== page) {
      if (current !== null) drafts.set(current, input.value);
      current = page;
      input.value = drafts.get(page) ?? '';
    }
    if (current !== null) root.hidden = false;
    sync();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current === null || pending || entries.length >= maxQuestions) return;
    const text = input.value.trim();
    if (!text || text.length > maxLength) { announce('Enter a question before adding it.'); return; }
    entries.push({page:current,text});
    input.value = '';
    drafts.delete(current);
    reviewed = false;
    sync();
    announce('Question added for page ' + current + '.');
  });
  review.addEventListener('click', () => { reviewed = true; sync(); output.focus(); });
  copy.addEventListener('click', async () => {
    if (!reviewed || !output.value || pending) return;
    try {
      if (typeof clipboard?.writeText !== 'function') throw Error('clipboard unavailable');
      await clipboard.writeText(output.value);
      announce('All questions copied. Paste them into one message to Elara.');
    } catch {
      output.focus();
      output.select();
      announce('Clipboard unavailable. The message is selected for you to copy.');
    }
  });
  sendButton.addEventListener('click', async () => {
    const message = output.value;
    if (typeof send !== 'function' || !reviewed || !message || pending || sent === message) return;
    pending = true; sync();
    announce('Passing the reviewed message to ChatGPT…');
    try {
      await send(message);
      sent = message;
      announce('Handed one message to ChatGPT. Check this chat for Elara’s reply.');
    } catch {
      announce('Couldn’t confirm the handoff. Check the chat before trying again, or copy the message.');
    } finally { pending = false; sync(); }
  });
  return { setPage };
}
