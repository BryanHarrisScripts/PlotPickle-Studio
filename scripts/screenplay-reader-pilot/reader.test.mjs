import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { readerUi } from './widget-resource.mjs';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const root = '/learn/screenplay-reader/the-second-chime/';
const mime = { '.html':'text/html', '.css':'text/css', '.mjs':'text/javascript', '.json':'application/json', '.pdf':'application/pdf' };
const served = new Set(['index.html','reader.mjs','reader.css','manifest.json','questions.mjs','widget-questions.mjs','the-second-chime.v1.pdf','vendor/pdf.mjs','vendor/pdf.worker.mjs']);
let browser, origin, embedOrigin, server, embed;
async function listen(s) { await new Promise(r => s.listen(0,'127.0.0.1',r)); return 'http://127.0.0.1:' + s.address().port; }
before(async () => {
  server = http.createServer(async (req,res) => {
    const path = new URL(req.url,'http://localhost').pathname;
    if (!path.startsWith(root)) { res.writeHead(404).end(); return; }
    const file = path.slice(root.length) || 'index.html';
    if (!served.has(file)) { res.writeHead(404).end(); return; }
    try {
      const bytes = await readFile(resolve(dist, file));
      res.writeHead(200, { 'Content-Type':mime[extname(file)], 'X-Content-Type-Options':'nosniff',
        ...(['questions.mjs','widget-questions.mjs','reader.css'].includes(file) ? {'Access-Control-Allow-Origin':'*'} : {}),
        'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'" }).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  origin = await listen(server);
  embed = http.createServer((req,res) => {
    const widget = readerUi({deploymentOrigin:origin,localTest:true});
    res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':"default-src 'none'; style-src " + origin + "; script-src " + origin + "; frame-src " + origin}).end(widget.text);
  });
  embedOrigin = await listen(embed);
  browser = await chromium.launch({ executablePath:process.env.BROWSER_BIN || undefined, headless:true, args:['--no-sandbox','--disable-dev-shm-usage'] });
});
after(async () => {
  await browser?.close();
  await Promise.all([server,embed].filter(Boolean).map(s=>new Promise(r=>s.close(r))));
});
const ready = (page, n) => page.getByText('Page ' + n + ' of 2',{exact:true}).waitFor({timeout:12000});
const png = (page) => page.locator('canvas').evaluate(c => {
  const bytes = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let ink = 0;
  for (let i=0;i<bytes.length;i+=4) if(bytes[i+3] > 0 && bytes[i] < 100 && bytes[i+1] < 100 && bytes[i+2] < 100) ink++;
  return {png:c.toDataURL(),ink};
});
test('draws both real PDF pages, one at a time, and backs up', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin + root);
    await ready(page,1);
    assert(await page.getByRole('button',{name:'Previous',exact:true}).isDisabled());
    const first = await png(page);
    assert(first.ink > 300);
    if (process.env.READER_SCREENSHOT) await page.screenshot({ path:process.env.READER_SCREENSHOT, fullPage:true });
    await page.getByRole('button',{name:'Next',exact:true}).click();
    await ready(page,2);
    const second = await png(page);
    assert(second.ink > 300);
    assert.notEqual(first.png,second.png);
    assert.equal(await page.locator('canvas').count(),1);
    assert(await page.getByRole('button',{name:'Next',exact:true}).isDisabled());
    await page.getByText('Read this page as text',{exact:true}).click();
    assert.match(await page.locator('#page-text').innerText(), /DRAWER CLOSED/);
    assert.doesNotMatch(await page.locator('#page-text').innerText(), /clapper/);
    await page.getByRole('button',{name:'Previous',exact:true}).click();
    await ready(page,1);
  } finally { await page.close(); }
});
test('jump accepts a page, rejects an invalid number, and fits mobile width', async () => {
  const page = await browser.newPage({viewport:{width:360,height:740}});
  try {
    await page.goto(origin + root);
    await ready(page,1);
    const jump = page.getByRole('spinbutton',{name:'Go to page'});
    await jump.fill('3');
    await page.getByRole('button',{name:'Go',exact:true}).click();
    assert.match(await page.getByRole('alert').innerText(), /1 to 2/);
    await ready(page,1);
    await jump.fill('2');
    await jump.press('Enter');
    await ready(page,2);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.getByRole('searchbox').count(),0);
  } finally { await page.close(); }
});
test('the sandboxed cross-origin panel renders and offers a workspace fallback', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(embedOrigin);
    const frame = page.frameLocator('iframe[title="The Second Chime screenplay reader"]');
    await ready(frame,1);
    const link = page.getByRole('link',{name:'Open reader in Studio Workspace'});
    assert.equal(await link.getAttribute('href'),origin+root);
    await frame.getByRole('button',{name:'Next',exact:true}).click();
    await ready(frame,2);
    assert.throws(()=>readerUi({deploymentOrigin:'https://example.test'}), /Unsupported/);
  } finally { await page.close(); }
});
test('wrong PDF bytes fail closed and retry opens only the pinned draft', async () => {
  const page = await browser.newPage();
  try {
    await page.route('**/the-second-chime.v1.pdf',route=>route.fulfill({body:'not the approved bytes',contentType:'application/pdf'}));
    await page.goto(origin+root);
    assert.match(await page.getByRole('alert').innerText({timeout:10000}), /approved original draft couldn’t be opened/);
    assert(!await page.locator('canvas').isVisible());
    await page.unroute('**/the-second-chime.v1.pdf');
    await page.getByRole('button',{name:'Retry',exact:true}).click();
    await ready(page,1);
  } finally { await page.close(); }
});
test('a URL query cannot select or fetch another title; browsing performs no writes', async () => {
  const page = await browser.newPage();
  try {
    const requests=[];
    page.on('request',r=>requests.push([r.method(),r.url()]));
    await page.goto(origin+root+'?url=https%3A%2F%2Fexample.test%2Fother.pdf&draft=v2');
    await ready(page,1);
    assert.equal(await page.getByRole('heading',{level:1}).innerText(),'The Second Chime');
    assert(requests.some(([,u])=>u.endsWith('/the-second-chime.v1.pdf')));
    assert(requests.every(([method,u])=>method==='GET'&&u.startsWith(origin)));
  } finally { await page.close(); }
});

test('future MCP launch adapter returns metadata only and rejects other drafts, titles or URL parameters', async () => {
  const { openScreenplayReader, readerTool } = await import('./widget-resource.mjs');
  const selected = { id:'the-second-chime', draft:'Original study draft v1' };
  const response = openScreenplayReader(selected);
  assert.equal(readerTool._meta.ui.resourceUri, readerUi().uri);
  assert.equal(readerTool.annotations.readOnlyHint,true);
  assert.deepEqual(Object.keys(response.structuredContent).sort(),['draft','id','workspaceUrl']);
  assert.equal(response.structuredContent.workspaceUrl,'https://plotpickle.com'+root);
  assert.equal(openScreenplayReader({...selected,draft:'Original study draft v2'}).isError,true);
  assert.equal(openScreenplayReader({...selected,id:'american-fiction'}).isError,true);
  assert.equal(openScreenplayReader({...selected,url:'https://example.test/other.pdf'}).isError,true);
});

test('workspace keeps saved and unsaved questions on their pages, then copies one reviewed prompt', async () => {
  const page = await browser.newPage({viewport:{width:360,height:740}});
  try {
    const requests = [];
    page.on('request', r => requests.push([r.method(),r.url()]));
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{
      writeText: async text => { window.testCopied = text; }
    }}));
    await page.goto(origin+root);
    await ready(page,1);
    const add = () => page.getByRole('button',{name:'Add question',exact:true}).click();
    const form = p => page.getByRole('textbox',{name:'Question for page '+p,exact:true});
    await form(1).fill('What does the missing clapper set up?');
    await add();
    await form(1).fill('An unsaved thought for page one');
    await page.getByRole('button',{name:'Next',exact:true}).click();
    await ready(page,2);
    assert.equal(await form(2).inputValue(),'');
    await form(2).fill('What does the reveal leave unknown?');
    await add();
    await form(2).fill('Temporary question');
    await add();
    await page.getByRole('button',{name:'Remove question 3 from page 2'}).click();
    await page.getByRole('button',{name:'Previous',exact:true}).click();
    await ready(page,1);
    assert.equal(await form(1).inputValue(),'An unsaved thought for page one');
    assert(!(await page.getByRole('button',{name:'Send all to Elara',exact:true}).isVisible()));
    await page.getByRole('button',{name:'Review all questions (2)',exact:true}).click();
    const prompt = await page.getByRole('textbox',{name:'Message for Elara'}).inputValue();
    assert.match(prompt,/1\. \[Page 1\] What does the missing clapper set up\?/);
    assert.match(prompt,/2\. \[Page 2\] What does the reveal leave unknown\?/);
    assert.match(prompt,/Finish with one short synthesis/);
    assert.doesNotMatch(prompt,/Temporary question|unsaved thought|DRAWER CLOSED/);
    assert.equal(await page.evaluate(() => window.testCopied), undefined);
    await page.getByRole('button',{name:'Copy all questions'}).click();
    assert.equal(await page.evaluate(() => window.testCopied),prompt);
    assert(requests.every(([method,url])=>method==='GET'&&url.startsWith(origin)));
    await page.reload();
    await ready(page,1);
    assert(await page.getByRole('button',{name:'Review all questions (0)',exact:true}).isDisabled());
  } finally { await page.close(); }
});

test('embedded widget does not send while reading; explicit reviewed submission sends one exact message', async () => {
  const page = await browser.newPage();
  try {
    await page.addInitScript(origin => {
      if (location.origin !== origin) return;
      window.testSent = [];
      window.openai = { sendFollowUpMessage: async ({prompt}) => { window.testSent.push(prompt); } };
    }, embedOrigin);
    await page.goto(embedOrigin);
    const frame = page.frameLocator('iframe[data-reader]');
    await ready(frame,1);
    await page.getByRole('textbox',{name:'Question for page 1',exact:true}).fill('Why introduce the bell first?');
    await page.getByRole('button',{name:'Add question',exact:true}).click();
    await frame.getByRole('button',{name:'Next',exact:true}).click();
    await ready(frame,2);
    await page.evaluate(() => window.postMessage({type:'plotpickle:reader-page',page:1},location.origin));
    await page.getByRole('textbox',{name:'Question for page 2',exact:true}).fill('How does the phone change the question?');
    await page.getByRole('button',{name:'Add question',exact:true}).click();
    assert.deepEqual(await page.evaluate(() => window.testSent),[]);
    assert(!(await page.getByRole('button',{name:'Send all to Elara',exact:true}).isVisible()));
    await page.getByRole('button',{name:'Review all questions (2)',exact:true}).click();
    const prompt = await page.getByRole('textbox',{name:'Message for Elara'}).inputValue();
    assert.match(prompt,/1\. \[Page 1\] Why introduce the bell first/);
    assert.match(prompt,/2\. \[Page 2\] How does the phone change the question/);
    assert.deepEqual(await page.evaluate(() => window.testSent),[]);
    const send = page.getByRole('button',{name:'Send all to Elara',exact:true});
    await send.click();
    await page.getByText('Handed one message to ChatGPT.',{exact:false}).waitFor();
    assert.deepEqual(await page.evaluate(() => window.testSent),[prompt]);
    assert(await send.isDisabled());
    assert(!(await frame.getByRole('heading',{name:'Questions for Elara'}).isVisible()));
  } finally { await page.close(); }
});

test('widget without a send bridge still shows a copyable batch; rejected bridge preserves the review', async () => {
  for (const bridge of ['missing','rejected']) {
    const page = await browser.newPage();
    try {
      await page.addInitScript(({origin,bridge}) => {
        if (location.origin !== origin || bridge === 'missing') return;
        window.openai = { sendFollowUpMessage: async () => { throw Error('host rejected'); } };
      },{origin:embedOrigin,bridge});
      await page.goto(embedOrigin);
      await ready(page.frameLocator('iframe[data-reader]'),1);
      await page.getByRole('textbox',{name:'Question for page 1',exact:true}).fill('Why start with sound?');
      await page.getByRole('button',{name:'Add question',exact:true}).click();
      await page.getByRole('button',{name:'Review all questions (1)',exact:true}).click();
      const send = page.getByRole('button',{name:'Send all to Elara',exact:true});
      if(bridge==='missing') assert(!(await send.isVisible()));
      else {
        await send.click();
        await page.getByText('Couldn’t confirm the handoff.',{exact:false}).waitFor();
      }
      assert(await page.getByRole('button',{name:'Copy all questions',exact:true}).isEnabled());
      assert.match(await page.getByRole('textbox',{name:'Message for Elara'}).inputValue(),/\[Page 1\] Why start with sound/);
    } finally { await page.close(); }
  }
});
