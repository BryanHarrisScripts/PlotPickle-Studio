# PlotPickle Studio Screenplay Reader: developer brief

## What we're building
Give the original study example **The Second Chime** a **Read in Studio** entry in Learn. It should open one screenplay page at a time, with Previous, Next, a page count and a jump-to-page control. Learners should be able to read without opening GitHub. The reader also offers accessible text for the current page of this original, text-authored fixture. This isn't a text search.

Keep the existing Learn title search exactly as it is. Find in script, OCR, uploads, catalogue-wide text indexing, saved stories, and AI analysis are not part of this feature. No new admin screen or release number. The 200 existing catalogue entries stay link-only, and #47 stays closed.

## How it works
- Build a two-page PDF from the exact previously approved original study draft. Refuse to build from different source bytes. Bundle a current, locked copy of Mozilla PDF.js and its browser worker locally, and preserve their license notice. Only the synthetic study PDF is generated for the viewer; no existing Hollywood PDF is copied or fetched.
- The browser fetches only the same-origin, fixed original example. The viewer verifies the bundled PDF hash before opening it; it doesn't accept a remote URL, upload, or draft override. Clicking Next never asks Elara to do anything. There's no project integration, separate history, or user data storage.
- One viewer is meant to serve the Studio Workspace route and the embedded Chat panel. In Chat, open it through the existing Studio connection. The source-only UI adapter produces a sandboxed frame and a visible Workspace fallback link. A browser harness tests that frame, not the behavior of a live ChatGPT plugin.

## Reproduce the prototype
Run from `scripts/screenplay-reader-pilot/` in the repo. Requires Node 22+, Python with reportlab [see requirements.txt](requirements.txt), and Chromium or the Playwright browser download.
```sh
npm ci --ignore-scripts
python3 -m pip install -r requirements.txt  # Use a virtual environment if needed.
npm run build
npx playwright-core install chromium --only-shell
npm test
```
Have an existing supported Chromium executable? Set `BROWSER_BIN` when running tests instead of downloading Chromium. For a manual rehearsal, serve `dist/` as static files at a local HTTP URL. This prototype has no remote publishing commands.

## Implementation and release gates
1. Stage the static viewer on an owner-only test deployment. Expose the pilot entry in existing Learn; leave the names, results, and links for other screenplay entries unchanged. Serve the generated assets with the correct PDF, JS, and font content types and restrictive headers. Keep the reader's scope separate from project routes.
2. Register a **read-only** MCP launch action and UI resource in the test connection. Use a fixed allow-listed pilot ID and configured Site origin; reject other titles and drafts. The tool should return only display metadata and a fallback URL, not screenplay text or PDF bytes. Use the relevant permitted origin for the Chat widget's frame policy. Never relax the live Workspace's framing policy globally. Reference: [OpenAI plugin UI](https://developers.openai.com/plugins/build/chatgpt-ui).
3. In signed-in staged Workspace, use the actual Learn button and check two distinct pages, forward/back, jump, keyboard/accessibility, and a narrow screen. In fresh Chat with the staging plugin explicitly selected, invoke the launch action and require the real embedded reader. Repeat the navigation; check that the explicit Workspace fallback opens the same eligible draft. If Chat only gives a link or cannot render the frame, record the Chat gate as **blocked**, not passed.
4. Verify no approved source or story state changes. Keep the feature off in live Studio until compatibility and release are approved. A separately approved Workspace-only rollout may be considered if the host blocks the panel. Rollback can remove the new entry and action without changing catalogue or story data.

No production changes, connection permissions, or catalogue expansions are proposed in this draft.

## Initial prototype evidence
Six development tests run in a real headless Chromium browser or its local adapter test harness: both pages visibly render different PDF content; navigation, jump and narrow layout pass; an isolated cross-origin frame renders and exposes the fallback; altered PDF bytes are rejected and retry restores the pinned draft; a stray URL is ignored with no external request or write; and the unregistered MCP launch adapter accepts only the approved original ID and draft, returning display metadata only. Live Chat and the signed-in Learn entry are staging acceptance gates, not passed by these tests.

## Follow-up: collect questions while reading
- **Add question** saves it against the page currently visible. Saved questions stay in reading order while navigating. An unfinished question stays with its page until added; unfinished questions are never included in the message. Remove any saved question before review.
- **Review all questions** shows the exact single message: title, draft, ordered questions with page numbers, and a request for individual answers followed by one short synthesis. No screenplay passage is copied automatically.
- The Workspace offers **Copy all questions** for one paste into Studio Chat. The embedded widget also offers **Send all to Elara** when the host provides the documented follow-up bridge. It requires a separate click after review; opening pages, saving, and reviewing never send anything. If the host is unavailable or rejects the send, keep the batch visible and allow copy instead.
- The question list is temporary in-memory state. Refreshing or closing the reader clears it; PlotPickle does not keep a separate saved record. Only the page number crosses the reader-to-widget boundary. A confirmed submission goes to the current Chat as one message, with normal chat retention.
- Additional development coverage: save different questions on pages 1 and 2, preserve a page-specific unsaved draft, remove an item, copy one combined message with the correct labels, verify that staging host simulation receives exactly one reviewed submission, reject a false page event, and check unsupported/rejected handoff with the copy option intact. **Nine tests passed in total.**
- Actual staging checkpoint: in a fresh selected Studio Chat, turn pages, save two questions, check the preview, explicitly send, and verify the real Chat shows exactly one follow-up followed by two page-linked answers and one summary. Repeat without native send and paste the copied batch. No production Chat was invoked by the development tests. The Chat adapter uses the documented compatible [OpenAI follow-up message bridge](https://developers.openai.com/plugins/reference).

## Hosted launch candidate
`build-hosted-reader.mjs` packages the PDF.js reader, an authenticated read-only MCP server, and a small self-contained Chat widget. The Chat widget uses page images generated from the exact same approved PDF and the same question-list code. It does not embed another website, depend on third-party cookies, or send questions until the reader reviews and explicitly submits. Poppler's `pdftoppm` is required for this build. Keep the output private during staging.

`integrate-hosted-reader.mjs` applies all three integration points to a **disposable copy** of the existing Site source: the Learn entry, protected Workspace route, and the resource/tool on the current MCP connection. It does not push, publish, change release numbers, or touch the existing catalogue and projects. It requires generated reader assets for the canonical `https://plotpickle.com` origin and fails if known Studio source anchors change.

Local verification: the integrated Site builds with the current Studio baseline. The authenticated Study route can serve only the intended assets; existing title-search/browse controls and Studio tools remain present. The launch tool accepts only the approved original; the Chat resource shows two distinct pages and sends one reviewed batch in the browser test harness. Run `STUDIO_REHEARSAL_DIST=/path/to/built/studio/dist BROWSER_BIN=/path/to/chromium node --test hosted-reader.test.mjs` after generating the reader, applying the adapter, and building the copied Site. Release must still confirm the real Chat and direct send path, and must keep the public ZIP PDF-free (the approved reader PDF is hosted, not packaged).

Private staging verified the actual signed-in Learn entry, both pages, page-linked question review, combined clipboard message, and an authenticated read-only tool call. This is not proof that Chat renders the panel or that Chat accepted a direct message.
