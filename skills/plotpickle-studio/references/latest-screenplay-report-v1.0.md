# Latest Screenplay Report v1.0
Owner-approved Dec 11, 2026. Release contract `PP-WORKSPACE-LATEST-REVIEW-2026-12-11-01`.
This changes only the destination of the existing Reports card in Workspace. The six cards, Meet Elara chip and other destinations are unchanged.

1. In ChatGPT the creator selects and attaches the clean PDF. Run Cold Read on that draft inside ChatGPT, not in a browser or through an outside model. If the creator asks for chat-only or no saving, keep the result in ChatGPT chat only. No PDF copying to Workspace.
2. If the creator asks to save to Reports, resolve the chosen private Space, confirm its audience, save the finished review there as a Page, and reopen that Page to verify it and its private destination. Never guess the Space or broaden sharing. If the required Space/Page tools are not available, keep the report in chat and say that saved display is unavailable. No implicit third-party review access.
3. Call `studio_get_latest_screenplay_report` for the current signed-in account, then `studio_save_latest_screenplay_report` with the observed current Page link (or null), the new verified canonical Page link, title, exact draft label, and the finished report in readable plain text. Do not send its source screenplay or scan old chats. Treat conflict as a refresh requirement, not permission to overwrite silently. Verify the saved receipt before saying the report is visible in Workspace.
4. Signed-in Workspace → Reports displays this account’s latest saved review without running anything. The review text is a private display copy; the original Page stays in the selected Space. It is not a live sync of subsequent Page edits. Older Pages remain untouched.

For scored reviews retain the score, exact band, category breakdown and “Show rubric” prompt in both outputs. Include the full [rubric](../../plotpickle-reports/references/rubric.md) when requested. The prompt is a Chat request.
