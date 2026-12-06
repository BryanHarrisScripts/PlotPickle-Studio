# WC-07: authenticated Chat system health

The standalone plugin could read its installed version in ChatGPT but did not expose the production Site tool. The existing Sites app can serve the authenticated Studio core version. Bind that existing app in the private Plugin Creator package via `.app.json` and `extensions.com.openai.apps`; do not create a second server or broaden OAuth scopes. Preserve the existing portable and desktop MCP files. Keep the account app binding out of the public install ZIP.

Acceptance: select only the private production Studio plugin in fresh signed-in ChatGPT; run `/systemhealth` and verify a real `studio_get_core` call. Match the returned version to the production release, and retain independently verified ZIP, website and hosted evidence. Missing live access is not a pass. No story changes. WC-02 clean-account installation remains a separate test.

Rollback: use the prior private plugin release, hosted Sites revision 85, and immutable 2.0.92 release ZIP. No data migration.
