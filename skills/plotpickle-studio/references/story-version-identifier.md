# Story Version Identifier — 2.0 namespace

Derived display metadata, never a stored rename or a new source identity. Format: `2.0.r<Studio revision>.sr<source PPF revision>`. Both are nonnegative exact integers from the same authenticated record. Zero is valid; missing, invalid or unverified inputs produce "Story version unavailable". The fixed 2.0 namespace is not the plugin release number or MCP build version. For example a Studio revision 60 and source revision 91 displays `2.0.r60.sr91`, independent of the installed plugin version.

## Where to read and display

- Library / Your Stories: use each saved catalogue row's own studioRevision and sourceRevision; show the identifier next to its unchanged title. Never combine an active record with an archived row. Unverified source-only entries have no Studio label.
- Continue Story / project status / Story Map / Storyboard / Review / Editor: use studio_get_core (studioRevision + project.sourceRevision) or studio_get_state (revision + project.sourceRevision), from one current read. Editor timeline revision is not Studio revision.
- System Records: use each independently verified saved record's own revisions where present; no fallback guess.
- Keep existing locked UI hierarchy and actions; add only unobtrusive metadata beside project titles. Existing host-owned surfaces require separate implementation and render verification.
- Newly requested project-level export copies may include the label if supported by the applicable export contract. Do not rename existing files or alter canonical shot, reference, motion, Pitch Edit or manifest names. No new copies for display alone.

`scripts/story_version.py` is a pure formatter and JSON read-only CLI. Run with --kind core|catalog|state --record FILE, or deterministically format the same authenticated inputs in ordinary Chat when script execution is unavailable. No new storage, source write, project switching, approval or revision increment. Never replace exact project/catalogue IDs, SHA-256, expected-revision guards or readback with the label. Do not infer Library freshness from it.

Host-owned Sites/MCP UI remains independent: a packaged skill does not deploy a backend, change its identity or establish an interactive render. Owner-approved hosted core 2.0.61 compatibility exception remains.
