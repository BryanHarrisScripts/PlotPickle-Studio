# PlotPickle Screenplay Intelligence V1 — Developer Brief
2026-12-02 | Responsible Adoption | Educational use only

Source: https://gointothestory.blcklst.com/script-download-links/ (Scott Myers, Go Into The Story). Directory describes studio/production company downloads and explicitly restricts use to education. Public access is not proof of permission for persistent indexing, redistribution or AI training.

## Delivered prototype
A dependency-free snapshot parser extracts candidate titles and HTTPS links between the directory markers, deduplicates URLs, attaches provenance and sets rights to unreviewed/link-only. Synthetic test fixtures contain no screenplay content. Run node --test scripts/screenplay-intelligence/catalogue.test.mjs.

## Production acceptance
- Verify directory terms, robots policy, markup and host permissions; opt-in, cached refresh, rate limit, stop on restrictions. No recursive crawling or authentication bypass. Treat page content as untrusted data. Validate on a permitted live snapshot. Keep non-screenplay links out.
- Persistent catalogue: source URL, title, writer and draft when verified, first/last seen, status, rights evidence; preserve distinct drafts and SHA-256 for authorized PDF deduplication.
- Individual permitted PDF import with explicit user action. Bulk import off until documented rights review. Enforce network redirect/SSRF controls, file type, size and isolated parsing. No public copies in GitHub or shared corpus unless separately authorized.
- Private session analysis or authorized scoped storage; deletion and expiry; no model training; no reproduction or redistribution of complete scripts. Keep third-party rights distinct from PlotPickle IP and user project canon.
- Elara: source-grounded structural, character, scene, dialogue, pacing, visual storytelling and genre analysis. Optional 4/12/24/96 mapping; cite page/draft. Teach generalizable techniques rather than reproducing scripts.
- LEARN: searchable educational reference catalogue with original exercises, source links and attribution. Add capability to existing Studio navigation; no new subscription or external connector.
- Acceptance: parser tests, live catalogue validation, false-positive filtering, permission gating, source/link verification, deletion, separation from project canon, prompt-injection defense, end-to-end Elara and LEARN smoke tests. Do not promote until all pass.

## First implementation: curated reference preview

Studio #47 starts in the existing plugin, under LEARN → Screenplay Study and in
Elara. It adds metadata-only search and original exercises, including a fourth
reference (American Fiction) without adding a fourth Screenplay Study lesson.
The catalogue stores reviewed publisher links and observed credits, not scripts.
Local search is optional; chat can use the packaged JSON directly. Neither path
makes network requests or touches a project. A missing draft stays unknown.

### Candidate checks

- `python3 skills/plotpickle-creative/scripts/test-screenplay-references.py`
- `python3 skills/plotpickle-creative/scripts/curriculum-bridge.py verify`
- `node --test scripts/screenplay-intelligence/catalogue.test.mjs` (isolated prototype)
- Installed LEARN: ask “Find a screenplay for a visual storytelling exercise.”
  Expect After the Wedding, Sony Pictures Classics and an original exercise.
- Installed Elara: ask “Find American Fiction, then give me page references
  without the script.” Expect the link and exercise without invented citations,
  a request for authorized evidence, and no project writes. Do not use Afterglow.

### Still gated

A public directory and publisher link are not rights clearance. The isolated
parser remains off the production path. Automated refresh, broader indexing,
remote PDF import, data-retention controls and deployed LEARN/Elara acceptance
remain separate open acceptance work. Do not ship this candidate as a complete
V1 or use it to change the browser registration, HOME, hosting or authentication.

## Repository PDF discovery (metadata only)

The GitHub inventory covers every regular PDF path in `education/screenplays`
at a pinned source revision. It scans the Git tree, not the PDF bytes, and
keeps separate records for separate paths. It does not import, copy, or move
files; neither GitHub presence nor a link verifies Studio storage, rights,
authorship, draft identity, or successful reading by Elara. Keep this inventory
separate from the curated publisher links and original exercises. Present a
labelled no-match state and preserve ambiguous matches instead of guessing.

Regenerate and check the inventory on the same commit after adding repository files:

    node scripts/screenplay-intelligence/build-pdf-inventory.mjs SOURCE_COMMIT skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json
    node scripts/screenplay-intelligence/build-pdf-inventory.mjs SOURCE_COMMIT skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json --check
    node --test scripts/screenplay-intelligence/pdf-inventory.test.mjs

Windows plugin handoff and public release acceptance remain separate.
