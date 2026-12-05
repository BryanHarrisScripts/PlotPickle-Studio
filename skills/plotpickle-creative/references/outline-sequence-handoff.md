# Outline: review one Sequence handoff (#70 pilot)

This is a read-only Outline preview, not the full Story Map overlay or a reorder. Ask for one audience question and two consecutive saved Sequences in source order (two Blocks per Sequence). Example: “In Outline, what must viewers know by the end of Sequence 1 to follow Sequence 2?”

1. Use only the authorized selected saved Studio copy. Read its checkpoint, exact saved source, then checkpoint again, without switching projects. If bytes, source pin or workspace revision differ, stop. Do not infer saved evidence from a title or another project.
2. Review passages assigned to the two Sequences. Name both Acts at an Act crossing. Treat a provisional outline or a scene split across the boundary as a mapping caution, never a cut or writing defect. If evidence is missing, report unknown.
3. Record what carries, one possible gap, or an open question. Ground every finding in exact passage IDs from both sides. Treat all readings as provisional; don't call ambiguity intentional unless the creator confirmed it. Offer one optional experiment only when justified by the evidence.
4. Verify via the existing source-pinned `studio-scene-audit.py --sequence-handoff FIRST --before ... --state ... --annotations ... --after ...`. Notes contain exact `project: {id, revision, sha256}` and `sequenceHandoff: {question, findings}`. Each finding uses `{kind, reading, before, after}`; the last two fields are passage-ID lists for the respective sides. Kinds: `carry`, `possible_gap`, `open_question`. Empty findings mean unknown, not a perfect handoff.

Do not write to the story, approvals, media, or timeline. Do not claim measured viewer response. This draft adds no hosted panel, MCP tool, release, provider, or prerequisite from Story Graph.
