# Pacing Preview production handoff

**Proposed 2.0.89. Tested candidate, not approved for deployment or published.** Scope: #107 / #108 only. Pacing Preview runs in Studio Workspace on Storyboard and Editor Timeline. No change to Chat/MCP tools, Structural Score (#106), the 120-page benchmark, saved data, locks, or the six-track cut.

## Test evidence

- Nine focused Node tests and eight existing Studio regression suites passed.
- In an isolated browser replay of an authenticated, saved snapshot, selecting a shot in Mini-Block 3 and entering Review → Editor kept the breadcrumb, active Mini-Block indicator and Pacing Preview on Mini-Block 3. Returning through Mini-Block 1 updated all three. The positive and negative cue controls behaved as expected. The actual saved source, Studio and Timeline checkpoint was unchanged.
- The candidate package uses the existing OAuth endpoint and scopes and the PDF-free v2.0.88 source baseline. The 2.0.89 ZIP, checksum, manifest versions and local README release links passed offline release sync. The production website and worker were built separately with the same version and tested locally. This does not establish live hosted sign-in.
- No private story data, QA harness credentials, or assets are part of this change.

## On authorization

1. Pin the exact approved PR head. Retest signed-in Studio on an owner-only hosted preview and confirm the new panel and the existing Storyboard/Editor entry points. Verify no saved writes. Confirm the expected release number is still available.
2. Freeze the exact PDF-free source and ZIP digest; lock one new ledger entry only after explicit approval and preservation checks. Commit the release README and notes beside the source. Do not add an auto-publish workflow before approval.
3. Publish and verify the ZIP bytes and checksum first, then promote the tested hosted Site/MCP and update the existing private plugin in Plugin Creator without replacing its identity or OAuth config. Read back their versions, both website download links and the GitHub tag; run the coordinated release verification and update the health log. Close #107 only after these checks pass.

Rollback baseline: 2.0.88 GitHub ZIP, existing Plugin Creator release and hosted Site revision 80. No migration or restoration of user data is required.
