# LEARN and Connected Services

## Current curriculum

Use the authenticated `studio_list_lessons` response to browse published lessons.
Follow pagination where available. Calculate lesson and topic totals only from a
complete, verified published inventory using stable lesson and topic identities.
Count each lesson once. Use `studio_get_lesson` to read the selected lesson by its
stable ID. Preserve its source and attribution. Keep drafts and proposals outside
published totals. The original 81 lessons and 12 topics are historical counts.
If a live read fails, label any verified packaged inventory with its version and
scope. Show counts as unavailable if neither source provides a complete inventory.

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
