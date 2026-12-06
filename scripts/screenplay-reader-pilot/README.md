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

## Prototype evidence
Six development tests run in a real headless Chromium browser or its local adapter test harness: both pages visibly render different PDF content; navigation, jump and narrow layout pass; an isolated cross-origin frame renders and exposes the fallback; altered PDF bytes are rejected and retry restores the pinned draft; a stray URL is ignored with no external request or write; and the unregistered MCP launch adapter accepts only the approved original ID and draft, returning display metadata only. Live Chat and the signed-in Learn entry are staging acceptance gates, not passed by these tests.
