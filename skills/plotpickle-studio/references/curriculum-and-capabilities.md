# LEARN and Connected Services

## Current curriculum

Use the authenticated `studio_list_lessons` response to browse published lessons.
Follow pagination where available. Calculate lesson and topic totals only from a
complete, verified published inventory using stable lesson and topic identities.
Count each lesson once. Use `studio_get_lesson` to read the selected lesson by its
stable ID. Preserve its source and attribution. Keep drafts and proposals outside
published totals. The original 81 lessons and 12 topics are historical counts.
If the live catalogue is older than the verified packaged inventory or is unavailable, offer packaged lessons in chat and label the inventory scope. Show counts as unavailable if neither source provides a complete inventory. Screenplay Study is a learner topic and an Elara craft reference.

## Capability registry

Connected Services presents PlotPickle Studio and ChatGPT Space as the two
creator-facing connections. Display other capabilities in the registry separately,
using read-only checks and evidence from the current conversation.

| Stable ID | Capability | Readiness evidence and next action |
|---|---|---|
| studio | PlotPickle Studio | Verify `studio_get_core` and session authorization. Reconnect Studio if the host explicitly reports a disconnection. |
| studio-space | PlotPickle Studio Space | Confirm authenticated Studio catalogue access with `studio_list_projects`. |
| chatgpt-space | ChatGPT Space | Check whether the host exposes the file or Space capability for this conversation. |
| github | GitHub | Check current tool availability and repository authorization for development work. |
| plugin-creator | Plugin Creator | Check current tool availability and edit permission on the selected plugin. |
| sites | Sites | Check Site tools and editor access to the existing Site when website changes are requested. |
| create-image | Create Image | Check image creation availability without starting a generation. |
| project | Work in a Project | Check current project context using host evidence. |
| chrome | Chrome | Check whether an authorized Chrome connection is available. |

Use available, disconnected, permission required, unsupported, or confirmed not
installed only with evidence for that state. Otherwise show unknown. Scope
evidence to this conversation. Optional capabilities require their own permission
and the user's requested action before any writes, uploads or spending.

## Optional ChatGPT plugins

**Available in this chat.** List an optional plugin when ChatGPT exposes its
relevant tool in this conversation or explicitly reports availability. Mark it
connected only with current authorization evidence. If evidence is missing for a
plugin the user names, show **Availability unverified**. The account-wide list
of installed plugins is managed in ChatGPT.

**Complementary Plugins.** This is an optional guide, not an install checklist.
Explain why a creator might choose a plugin before suggesting any connection:

- **Modem:** Organize feedback, bug reports, or feature requests from testers.
- **Google Docs:** Collaborate on a pitch treatment or share a draft for review.
- **Google Drive:** Keep reference files and exports in storage you choose to
  share. It is separate from PlotPickle Studio Space, not additional Studio
  storage or automatic sync. Docs actions can use the Google Drive connection
  where the host supports them.

Only in a Chat response, display **✓ Connected for [specific capability] in
this chat** when trusted host evidence confirms authorization for that
provider, exact capability and current conversation. Use **Available here**
when the compatible tool is exposed but authorization is unverified, and
**Not verified here** when no scoped evidence is available. Use **Connect in
ChatGPT** only if the host explicitly requests authorization. The
[display policy](../scripts/optional_plugin_status.py) illustrates this
decision; it does not discover connections. A successful Modem docs lookup
does not authorize filing feedback. Do not infer status from a provider name,
old conversation, or the user's statement, and never probe or call a provider
automatically when presenting this guide. The public website and static Studio
panels are informational only and do not display connection badges.

**Use another plugin.** Guide the user to ChatGPT’s `@` or `+` selector in the
same conversation when supported. Elara can prepare a brief and check whether
the selected plugin exposes the needed capability. Opening Connected Services
or preparing a brief is read-only. A handoff requires an explicit request,
a compatible tool and applicable authorization. Review any returned output
before making a project change. Core Studio workflows require no optional plugin.
