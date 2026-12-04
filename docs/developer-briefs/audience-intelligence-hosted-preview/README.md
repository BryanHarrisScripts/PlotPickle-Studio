# Audience Intelligence: hosted pilot handoff

This directory holds a replayable patch for the separate existing PlotPickle Site source, not a second runtime. It adapts the existing authenticated `studio_get_lesson` and `studio_list_lessons` tools. It does not add a tool name or change the tool schema, connect a provider, open a project, track progress or publish a catalogue lesson.

Apply to the verified 2.0.74 Site source: put `audience-pilot-preview.mjs` in `worker/studio/`, put the test in `tests/`, and apply `studio-worker.patch` from the Site root. The markdown payloads are copied from the exact Elara pilot lesson and review references in this PR; regenerate when those references change.

Run `node --test tests/hosted-audience-pilot-preview.test.mjs tests/hosted-studio-connected-services.test.mjs`. The 13 isolated tests passed, including exact preview, unchanged 85/14 totals, authentication, malformed arguments, and existing lesson compatibility.

After a coordinated production deployment, use the existing authenticated Studio connection, not the local Codex test:
1. Use `studio_list_lessons` and verify 85 published lessons, 14 published topics, and a separately labelled draft preview.
2. Use `studio_get_lesson` with topic `audience-psychology` and lessonId `audience-information-gap`; verify the title, source attribution, draft label, and no project reads/writes.
3. In fresh ordinary Chat, select production PlotPickle Studio and ask Elara to teach the title with its source. Then ask for an audience review of a new fictional excerpt. Confirm real tool usage and evidence-linked review without pasted lesson or review instructions. If the direct tool works but natural-language routing fails, record that split.
4. Verify the coordinated version and download checksum separately. Do not mark the wider #40 acceptance checklist complete.
