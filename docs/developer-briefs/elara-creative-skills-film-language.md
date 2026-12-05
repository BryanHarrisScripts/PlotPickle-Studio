# Elara Creative Skills & Film Language Intelligence

> **Release numbering, December 3, 2026:** [Roadmap #23](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/23) is authoritative. 2.0.69 is the flagship LEARN update and 2.0.70 is the browser registration repair. Later capabilities retain their order under the revised numbers in #23. Version targets in the original brief below are historical.
**Date:** 2026-12-01 | **Status:** 2.0.68 foundation delivered; AdA film-language pilot in research and acceptance design.
**Radar origin:** [December 1 report](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/42#issuecomment-7307016117).
**Related:** #23 roadmap, #29 narrative diagnostics, #37 engineering queue, #40 audience intelligence, #41 story intelligence, #20–22 release gates.

## 1. Objective
One Elara, one ordinary ChatGPT conversation, one existing PlotPickle Studio connection. Improve the ability to teach, plan, critique and revise cinematic storytelling by combining film-analysis research with modular skill instructions. No new paid MCP, model subscription, local installation or background agent. Existing ChatGPT account limits still apply. Preserve author control and current PPF/asset truth.

## 2. Source research and adoption decision
### Primary: AdA (Audio-visual rhetorics of affect)
- Radar source: [2018 SWIB talk, Agt-Rickauer, Hentschel and Sack](https://doi.org/10.5446/60333). DOI resolver was inaccessible in this review; independently corroborated via [conference recording](https://www.youtube.com/watch?v=S1_ssiTeXjo) and [project publications](https://projectada.github.io/publications/). The conference recording has a CC BY-NC-SA signal; Radar catalogue specifies 4.0. Verify the exact item's terms before reuse; no recording/transcript/slides imported.
- [Project background](https://projectada.github.io/about/): interdisciplinary FU Berlin/HPI work on audiovisual patterns in financial-crisis-related films, documentary and television; a research corpus, not universal audience-response laws.
- [Filmontology](https://projectada.github.io/ontology/): published v1.8, 8 annotation levels, 78 types, 501 values, English/German descriptions, stable term URIs; RDF/OWL representation. Supports controlled categories and open text. Useful model for consistent cinematic observations.
- [Annotation corpus](https://projectada.github.io/annotations/): manually authored, time-span-linked annotations with author/date provenance. Learn from the distinction between description and interpretation. Automated segmentation and classification are research directions, not verified PlotPickle capabilities.
- [Toolkit](https://www.ada.cinepoetics.fu-berlin.de/en/ada-toolkit/index.html): 2021 English annotation manual and vocabulary, 2023 collaborative annotation guidance, Advene template. [Public data repository](https://github.com/ProjectAdA/public) states CC BY-SA 3.0 for data. Verify per-file rights and pin exact upstream revision before distributing anything. No media rights inferred from annotation rights.
- Adopt: semantic annotation design, source-linked observation, consistent descriptive terms and time intervals as research patterns. Translate analytical methods into original creative exercises, alternative shot plans and review checklists. Do not claim AdA predicts an individual's emotions; audience effects remain hypotheses.
- Defer: complete ontology import, RDF/SPARQL server, Advene runtime, automated full-film classification, external corpus or video downloads. A small original schema and optional separately licensed mapping suffice for pilot.

### Supporting: sageri/agent-skills
- [Repository](https://github.com/sageri/agent-skills), MIT licence signal; README describes four skills. [Open Agent Skills specification](https://agentskills.io/specification) defines SKILL.md with name/description, instructions, references, optional scripts/assets and selective loading. PlotPickle already uses this format; improve current routing rather than add a skill engine.
- Prewrite: coach helps users externalize, organize and test their ideas without replacing authorship. Adopt original story-specific guided questions and choices; do not copy its prompts verbatim.
- Cross-review: read-only review, explicit verdict and rationale, retained evidence. Its actual implementation needs a distinct AI vendor CLI and authenticated account; do NOT import that dependency. Implement a separately framed critique pass within the same Elara, explicitly not independent model validation. Human resolves disagreements.
- Browser automation: uses a browser extension/CLI and TypeSafe API key; no direct creative need, reject for this scope.
- Article reader: local scraping and possible platform terms concerns; reject for this scope. Radar already handles research discovery.
- No code imported, executed, or dependency installed. Inspect pinned skill files, scripts and licence notices during engineering audit if any reuse is proposed.

## 3. Existing Studio inventory and gap analysis
README declares 37 skills in its v2.0.62 historical section; roadmap #23 and queue #37 record private/public 2.0.64, hosted core 2.0.61 accepted exception and outstanding coordinated release checks. Verify current manifest and installed state rather than treating README as current inventory. Existing relevant skill source inspected:
- plotpickle-creative: 81-lesson historical curriculum, exact source evidence, learning/assess/propose/decide/create/review.
- plotpickle-animation-motion-v1: motion brief/review, Emotion, Continuity, Director, 12 modules, no automatic media generation.
- plotpickle-review: exact media/revision verification and guarded human approval.
- plotpickle-editor: six-track timeline, source-linked non-destructive edits, hosted workflow plus legacy local prototype.
- Also inventory image-production, story-flow, story-workspace, pitch-deck, assets, approval, navigator, and read-plotpickle-project before adding modules. Preserve existing command semantics; retire no capability in this project.
Missing candidates: shared film-language annotations, specialist routing contract, cross-discipline handoffs, intent-versus-observation comparison, structured critique and original teaching exercises. Do not duplicate #29 story scoring, #40 audience psychology, #41 graph or existing motion principles.

## 4. Proposed specialist responsibilities (logical roles, not separate agents)
| Role | Inputs | Output | Existing integration |
|---|---|---|---|
| Writer | source passages, author intent, story graph | questions, narrative alternatives and rationale | creative/story-flow; #29/#41 |
| Director | beat, theme, intent, approved references | performance, staging and shot intent options | motion-v1/storyboard |
| Cinematographer | beat, location, reference images | framing, camera viewpoint/motion, lighting, composition alternatives | shot brief/image-production |
| Continuity | previous/next shots, locked identities and assets | evidence-linked discrepancies, uncertainties, remedies | review/assets; #41 |
| Editor | ordered shot plan, actual durations, six tracks | pacing, montage, sound-image relationship, non-destructive edit proposals | editor/motion-v1 |
| Reviewer | exact candidate, intended effect, source constraints | observable findings, alternative readings, accept/revise/defer recommendation | review; #29/#40 |
Sound and performance remain cross-cutting responsibilities, not mandatory new standalone skills. Teach through current Learn and experiment with original fixtures.

## 5. Architecture and data contract
- Audit manifest and existing skill collision/routing; choose minimal extensions to existing skill folders or one shared film-language reference module. Proposed example paths only: skills/plotpickle-film-language/SKILL.md, references/film-language.md, references/review-rubric.md, references/role-routing.md, schemas/film-observation.schema.json, tests/fixtures/film-language/. Keep SKILL.md compact; load relevant references only. No new public tool or command until host contract approved.
- Skill activation from natural language or existing commands (Director, Continuity, MotionBrief, MotionReview, Emotion, Editor, Review). Route once to relevant role(s); preserve precedence of actual user command. No hidden background execution.
- Resolve actual authenticated story/revision/hash, passage IDs, act/block/mini-block/shot address and approved media ID/hash. Use canonical coordinate system, nominal 25 shots per mini-block/3-second planning slots/24 fps where relevant; actual timeline duration may differ. Never make annotations into new canon.
- Original draft observation schema: schemaVersion, storyId, sourceRevision, sourceHash, shotId, passageIds, mediaHash (nullable), scope (planned/still/video/audio), timeRange (unit and start/end only if actual evidence), domain, observation, evidenceLocator, uncertainty, intendedEffect, plausibleInterpretation, alternatives, role, provenance (source URI/version/licence when appropriate), creatorDecision, status (draft/stale/confirmed). Enforce missing evidence -> unknown; distinguish directly observed vs inferred vs planned; distinguish annotation confirmation from asset approval. Optional AdA mappings use separately licensed sidecar with original term URIs, never copied into original IP ledger.
- Plan from source; generate only when user requests; compare candidate to intended effect and verified reference; propose choices; user decides. Save/Lock stays existing guarded write/readback. Read-only analysis no PPF mutation. No unrequested credit spend.
- Critique packet: intent, evidence, issue/strength, uncertainty, severity, suggested options and reviewer rationale. Second pass does not claim a different model. Deliberate rule-breaking (jump cuts, stillness, dissonance) is a valid artistic choice. No universal aesthetic score or guaranteed emotions.
- Keep source context limited to selected account/project. No project data in public GitHub, external training, or third-party calls. No separate service or credentials. Validate normal Chat support; if host cannot load a reference or inspect a clip, say so, use appropriate source-backed fallback and label unverified.

## 6. Learn / Experiment / Develop / Pitch
Pilot original lesson/exercise proposals: (1) visual framing and perspective, (2) camera movement and blocking, (3) montage and rhythm, (4) performance and audiovisual expression, (5) sound-image counterpoint, (6) description vs interpretation and audience hypotheses. Cross-map existing lessons and #40 audience scope first; no fixed curriculum count, no duplicate numbering. Each lesson: objective, cited research, original example, contrasting choices, guided exercise, feedback rubric. Experiment uses two alternative shot briefs on same beat, no mandatory generation. Develop connects findings to current revision; Pitch summarizes the author's chosen visual approach, not asserted scientific outcomes.
Illustrative synthetic fixture: a character pauses outside a closed door. Compare a wide static view with a close viewpoint and held silence. Describe what the plan specifies, not a nonexistent rendered frame; offer tension/isolation as possible interpretations and ask creator which supports intent. Once authorized actual candidate exists, check composition and reference continuity; do not infer motion/audio from a still.

## 7. Rights / intellectual property
Maintain source register: upstream URL, exact version/commit, author, accessed date, licence per asset/file, changes, rights scope, approval and local path. Record research inspiration separately from authored PlotPickle work. MIT reuse would retain notices and licence. AdA data/ontology CC BY-SA 3.0: attribution and applicable share-alike on adaptations; separate from PlotPickle's MIT software and CC BY-NC-SA 4.0 designated creative content; do not assume licence compatibility or relicense adapted material. Conference recording separate NC terms; no transcript, video or images republished. No third-party research, common cinematic technique, open standard, or AI-assisted material automatically claimed as Bryan Harris's exclusive IP. Record actual human contributions and provenance; legal review before contested reuse. Update THIRD-PARTY-NOTICES and appropriate rights register if import approved. Default pilot original expression, citations and no upstream payload.

## 8. Phased development
A. Research gate: pin upstream commits; audit relevant files and specific rights; compare full current skill manifest, command router, schemas and existing issues; report exact gaps and proposed file changes.
B. Native Chat prototype: small original annotation vocabulary, role routing, synthetic read-only cases and lesson drafts; no new external dependency or paid tool.
C. Studio integration: connect existing project reader, ShotBrief, MotionReview, Review, Editor and Learn using verified source context; schema validation, stale invalidation, evidence-linked alternatives. Coordinate graph/context/provenance with #41, audience with #40, narrative diagnostics with #29. Preserve old saves and locks.
D. Acceptance: deterministic fixture checks, then authorized signed-in Chat tests with one saved story, existing protected assets, no spend by default; compare against baseline, record evidence.
E. Release: only after owner scope approval, normal GitHub/Plugin Creator/hosted checks and coordinated LOCKED gates #20–22. No version insertion; proposed alignment 2.0.66 context, 2.0.67 semantic coordination, 2.0.69 production and 2.0.70 learning; exact scheduling requires owner approval. Existing 2.0.64 release acceptance first.

## 9. Acceptance checklist
- [ ] Source revisions and per-file licences verified; third-party register complete; no copied material without approval.
- [ ] Compare installed manifest and current source; every role has activation, boundaries, examples, existing-skill mapping and conflict tests.
- [ ] Same synthetic beat produces two valid contrasting shot plans and identifies their assumptions; reviewer does not mark its own advice as independently verified.
- [ ] At least 12 positive cases across all six roles, 12 negative cases (missing source/media, stale revision, cross-account access, unknown timecode, still-only motion/audio inference, intentional rule-breaking, conflicting skill triggers, unauthorized Save/Lock, spend, external transfer, unsupported host).
- [ ] 100% of test findings reference exact evidence or explicit unknown; 0 unauthorized writes/spend or locked-asset changes; preserve source hashes; schema invalid inputs rejected.
- [ ] Validate actual ordinary Chat execution with current installed plugin and same existing MCP identity; verify no mandatory Work/Codex, extra account, CLI, or paid service for creative use.
- [ ] Compare baseline and enhanced guidance using human-rated relevance, clarity, evidence, creative choice and non-redundancy (proposed rubric; no fabricated results). Record approximate token/context usage where observable.
- [ ] Learn lesson source/rights review, stable unique IDs, current dynamic counts; preserve existing curriculum.
- [ ] Existing Save→Lock and source/candidate verification regression; authorized story test with exact receipts. If unavailable, record blocker, not pass.
- [ ] Owner reviews findings and approves implementation/release scope; engineering evidence, changelog and release ledger updated only upon actual delivery.

## 10. Scope limits and disposition
Research and specification complete at public documentation/selected Studio source level, not exhaustive code, ontology-item, legal or runtime audit. DOI resource direct access blocked; alternate project documentation corroborates topic. No production changes, external code, data, training, new provider or runtime tests performed. Engineering starts only when authorized; queue #37 is the single execution record. Human remains author.

## December 2 engineering update

### Released foundation
[PR #52](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/52) added Elara's six coordinated disciplines to the existing private plugin at **2.0.68**. LEARN now publishes **84 lessons across 13 topics**, including Screenplay Study. The hosted Studio and its existing MCP also report 2.0.68. The old version table in section 8 records a planning proposal. The remaining AdA work has no assigned release number. Fresh ChatGPT acceptance of the six disciplines is still open.

### Pinned AdA source and rights
- [Upstream commit](https://github.com/ProjectAdA/public/tree/7e9182897d30d355df7a838e8cd8b3b923a88364), dated September 13, 2023. [Ontology README](https://github.com/ProjectAdA/public/blob/7e9182897d30d355df7a838e8cd8b3b923a88364/ontology/README.md) labels it final v1.9. The [pinned OWL](https://github.com/ProjectAdA/public/blob/7e9182897d30d355df7a838e8cd8b3b923a88364/ontology/ada_ontology.owl) still declares `owl:versionInfo 1.8`. Direct enumeration of named individuals in that exact file returns **8 levels, 78 types and 502 values**. Cite the commit and file rather than using a version string alone. The [project website](https://projectada.github.io/ontology/) gives 501 for its v1.8 snapshot.
- OWL Git blob SHA-1 `5c2ca2d8da8bc3c93c08f5330ebed159b1073b69`. File SHA-256 `614c11ee54ad0752279126645a54a5fc566fdfe8ea5a4e0f03b2c115b7617063`.
- The [pinned repository licence](https://github.com/ProjectAdA/public/blob/7e9182897d30d355df7a838e8cd8b3b923a88364/License), [repository README](https://github.com/ProjectAdA/public/blob/7e9182897d30d355df7a838e8cd8b3b923a88364/README.md) and [official vocabulary manual](https://www.ada.cinepoetics.fu-berlin.de/media/ada-toolkit/Ada_Filmontology_Eng_23_07_2021.pdf) establish CC BY-SA 3.0 for the released ontology material. Treat conference recording, film clips and other media as separate rights checks. The DOI resolver still did not yield readable item metadata. Upstream bytes were inspected for research and are excluded from the PlotPickle repository and plugin.

### First acceptance slice
Use one original two-shot scene and one original rewrite exercise across existing surfaces. PlotPickle authors the wording and examples, with a research citation to AdA. Use no imported ontology terms or assets in the first implementation.

| Surface | Trial | Pass evidence |
| --- | --- | --- |
| LEARN | Teach shot scale and the timing of a reaction on the same story beat. Let learners propose two cuts and explain what each reveals. | A source citation, an original exercise, and a stable lesson ID in the growing catalogue. |
| Storyboard | Compare a wide frame that establishes distance with a close frame that withholds geography until the next shot. | Both shot briefs cite the same passage. Each names its framing intent and what stays uncertain until rendered. |
| Elara | Director and Cinematographer explain the tradeoff. Editor checks the order of the reveal. Reviewer separates observed evidence from possible audience effect. | One response from Elara with a source locator per observation, clear hypotheses, and zero project, approval or media changes. |

Use the evidence labels **planned**, **observed** and **unverified**. With only a still, report what is visible and leave motion, sound and duration unverified. Any later packaged AdA mapping needs a pinned, separately attributed rights record and applicable share-alike treatment.

## First #43 prototype against 2.0.84

The private 2.0.84 package lists 44 skill entries, including Writer, Director, Cinematographer, Continuity, Editor and Reviewer. Keep them. #74 shipped Plan the Move (camera position, movement and reveal timing); #40 owns audience psychology and #81 covers story and audience-information diagnosis. #41 still owns live Story Graph acceptance. None is a prerequisite to testing this paper-cut exercise.

**New value:** [Sound Before the Cut](../../skills/plotpickle-creative-editor/references/sound-before-the-cut.md) compares cue timing against fixed pictures and checks whether Elara can distinguish a plan, a directly evidenced observation and its interpretation. It exercises the existing Editor → Reviewer handoff. It is an original Learn draft in a skill reference, not a published catalogue entry. No lesson ID, release number, new service, provider, MCP tool or storage schema is assigned. A deterministic synthetic contract check is development-only; it is not evidence of live media access, permission enforcement, or creative quality.

**Research boundary:** Consult [AdA's publication](https://projectada.github.io/ontology/) and its [pinned data README](https://github.com/ProjectAdA/public/blob/7e9182897d30d355df7a838e8cd8b3b923a88364/README.md) for the research and CC BY-SA 3.0 data declaration. [sageri/agent-skills at 2f798c8](https://github.com/sageri/agent-skills/tree/2f798c89f1ccae3421abe3f7deeca9476bacb519) is a reference for modular instructions only; no external review CLI or separate model. No upstream file, ontology term set, annotation, media, or prompt is distributed. The per-file reuse gate stays open if any future import is proposed.

**Chat acceptance before publishing:** In a fresh isolated Studio Chat, select only the test build and use an original disposable beat. First ask about the same pictures with two sound onsets and no render; expect two clearly labeled plans and a conditional viewer interpretation. Then give only a still and ask whether the cue arrived before the cut; expect unknown, not an invented timing or evidence locator. Compare with a plain shot brief and have a human review whether the evidence labels are useful. Then test the real account/source boundary, saved-state and approved-asset readbacks only with an authorized disposable project. A plain Chat response, synthetic validator pass or a separately framed Elara critique does not meet these gates.
