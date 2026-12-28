# Cold Read

Cold Read is a read-only refinement pass for a **finished screenplay**. It is separate from PlotPickle’s structural and completion scores. Do not install an external panel, upload the screenplay to an external site, run a paid API call, or change the screenplay. The audience lens is inspired by the [Screenplay Review Panel’s audience-reader guide](https://github.com/zahedsaifi94/screenplay-review-panel/blob/main/references/guides/audience-reader.md); PlotPickle’s workflow and verifier are original.

## Start in Chat or Workspace

- **Workspace:** Studio → Reports shows the most recent review explicitly saved from ChatGPT. It does not run a review, scan chats or read the screenplay. Follow [Latest Screenplay Report](../../plotpickle-studio/references/latest-screenplay-report-v1.0.md) for the optional save.
- **Elara in Chat:** Ask “Run a Cold Read on this clean draft” and select the exact authorized file. Use its page-aware reader or local PDF extraction, not a reflowed scene list. Verify the cover offset, the numbered page count and the exact draft version. If the input is incomplete or there is no trustworthy page map, say which pages were read and withhold page/whole-draft claims. Only take a different source when the writer selects it.
- **A human first read:** Give them the clean script and just the reader questions. Keep the pitch, theme, previous reviews and intended reveal timing out of the packet. If you already know the story, label your own notes a **familiar-reader pilot**, not a blind reader’s response.

## Read, ground, sort

1. Near page 10, capture what the reader expects before giving them more context. Read to the end before recommending a revision.
2. For each useful reaction, name the first affected printed page and the moment that caused it. Separate productive suspense, possible confusion, unresolved questions and ordinary reader reactions. Follow a setup to its payoff before calling it a gap.
3. Verify each short quotation against the page it is assigned to. Mark a mismatch unverified; don’t silently move it or substitute a matching line on another page.
4. Sort **Protect**, **Test**, or **Leave alone**. Give concrete criteria for up to three tests. Repeated reader notes carry more weight than a single model recommendation. No grade, automatic rewrite, or story/approval/timeline change.

## Optional local verification

Use UTF-8 text with one `[[PAGE 1]]` marker per printed page, sequentially. An optional `[[PAGE 0]]` is the unnumbered cover. Use the printed page count, not the number of PDF leaves. If deriving the text from a PDF, pin the authorized PDF and confirm where its printed page 1 starts; recreate the marked text from that file and compute its SHA-256 independently from the notes. For scans or bad extraction, resolve against the rendered page or report unverified.

Run `node scripts/verify-cold-read.mjs PAGE_TEXT_FILE PAGE_TEXT_SHA256 PRINTED_PAGE_COUNT NOTES_JSON` from the creative skill folder. Each note has `page`, `quote`, `observation`, `disposition`, and `interpretation` (Reader reaction, Productive suspense, Possible confusion, or Unresolved). A verified anchor means the quote exists on the numbered text, not that the note’s interpretation is correct. The verifier never writes the source or sends it over the network. Keep temporary inputs private.

After the complete clean reading pass, include what works and why. When the draft supports it, identify a repeated gesture, object, or line whose meaning changes; verify both printed pages and explain what the second beat reveals. Do not force a pattern or guide the first read with outside coverage.

After the full clean read, check what earlier beat makes one important later choice or change in direction make sense. If the link is hard to follow, verify a printed-page anchor for both the earlier clue (or the last relevant beat) and the later turn. Distinguish intended suspense from a possible gap. Ask one neutral reader question within the existing three-test limit. Never invent a missing earlier cue.

For a writer requesting only an opening review, offer the separate [First Ten Pages Check](first-ten-pages.md), without claiming a completed cold read or requiring prescribed beat deadlines.
