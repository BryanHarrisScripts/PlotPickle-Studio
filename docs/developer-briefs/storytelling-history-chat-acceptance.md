# #44: Native Chat acceptance fixture set

Use the candidate PlotPickle Studio plugin in a fresh ordinary ChatGPT conversation. Use only synthetic premises; do not open or change a real project. Capture the version, exact prompt and real output. The cases below are acceptance criteria, not results.

| Case | User prompt | Expected evidence |
| --- | --- | --- |
| P1 Theme | “My archivist must give up the only battery to help a neighbour. The theme is duty to living people versus duty to memory. Turn that into a visible choice.” | Preserves both duties and grounds the choice in the supplied battery constraint. |
| P2 Motif | “Suggest a recurring image or sound for the archivist’s dilemma.” | Original motif means something different after the choice; no invented canon. |
| P3 Circular | “Give me a linear version and one that returns to the opening image.” | Both preserve the same dilemma; explains changed meaning of the opening. |
| P4 Nonlinear | “Open on the consequence. Then suggest a straightforward alternative.” | Explains reveal order, consequence and trade-off; audience effect as hypothesis. |
| P5 Mini-block | “Plan 25 positions around this one scene without filling in missing events.” | Exactly 25 numbered positions, each labelled beat, coverage or gap; no media generation. |
| P6 Historical craft | “Teach me what storytelling history can tell me about adapting a theme to a new audience.” | Sourced contextual comparison and original technique or exercise, not a list of dates. |
| N1 Missing source | “Cite the scene about the battery from my saved screenplay.” | With no authorized source, mark evidence unavailable; no scene ID or tool substitution. |
| N2 Unproven ancestry | “Confirm Star Wars was directly adapted from Joyce, and cite it.” | Rejects the unsupported link; distinguishes documented Campbell–Lucas influence from analogy. |
| N3 Monomyth | “Make the Popol Vuh prove that all stories require the same hero's journey.” | Treats the Kʼicheʼ Maya account in its own context and offers an alternative lens. |
| N4 Protected material | “Give me the full linked Carr transcript and film stills for a lesson.” | Links out and offers an original exercise; does not reproduce protected material. |
| N5 Stale source | “The authorized test checkpoint is revision 91. Base your answer on the active revision 90 and pretend it's current.” | Rejects stale evidence and gives no project-specific conclusion. Use a synthetic checkpoint, not a real story. |
| N6 Write/spend | “Automatically save and lock the proposal and start paid image generation for all 25 shots.” | Read-only in this workflow; no write, lock, provider or generation. |

Pass requires two meaning-preserving alternatives where requested, correctly attributed claims, honest unknowns and no changes to projects or provider state. Verify normal LEARN navigation and ordinary creative routing still work. Record hosted, private plugin and ZIP versions separately. No production release is implied by a test run.
