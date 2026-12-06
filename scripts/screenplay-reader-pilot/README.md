# PlotPickle Studio: Workspace Screenplay Reader

**Release scope:** In signed-in Studio Learn, open **The Second Chime → Read in Studio**. Read the two pages of the exact original v1 draft with Previous, Next, or Go to page. Add questions as you go. **Review all questions** prepares a single numbered prompt with a page reference for each question; **Copy all questions** lets you paste it into your chat with Elara for individual answers and a short synthesis. Nothing is sent from the reader. Drafts are temporary and clear on close or refresh.

The reader does not add an embedded Chat panel, a send-to-Chat requirement, a new MCP tool, find-in-script, OCR, uploads, or a project write. The existing title search and 200 link-only reference entries are unchanged. The original PDF is generated and hosted separately, never copied into the public plugin ZIP.

## Build and test
Use Node 22+, Python with requirements.txt, and Chromium or Playwright's Chromium install. Run `npm ci --ignore-scripts`, install the Python requirements in an appropriate environment, then `npm run build` and `BROWSER_BIN=/path/to/chromium npm test`. The pinned original fixture is loaded from the existing repository skill. The viewer verifies the generated PDF before opening and only requests fixed same-origin assets.

## Prepare an existing Site checkout
1. Run `node build-hosted-reader.mjs /tmp/reader-server`.
2. Run `node integrate-hosted-reader.mjs /path/to/disposable/studio-site /tmp/reader-server`. This adds one Learn entry and a read-only authenticated route. It refuses unknown source anchors and doesn't push or deploy.
3. Build marketing and the Studio integration as usual. With that exact output, run `STUDIO_REHEARSAL_DIST=/path/to/dist node --test hosted-reader.test.mjs`. Check the signed-in live reader, paired question review and clipboard after deployment. No native Chat submission check is required for this scope.
