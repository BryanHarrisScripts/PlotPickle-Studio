# PlotPickle Studio

<p align="center">
  <img src="assets/studio-logo.png" alt="PlotPickle Studio" width="320">
</p>

**Your story. Your decisions. Your cut.**

**Open-source ChatGPT plugin**

PlotPickle Studio is an open-source project available for personal installation and community testing through ChatGPT’s **Plugins → Personal** area. This repository provides source code, documentation and downloadable releases. Access depends on ChatGPT account permissions and the Studio connection. Published material is governed by its applicable licence.

PlotPickle Studio is a storytelling learning and creative development plugin for students, hobbyists and independent storytellers. Work with Elara, your creative collaborator, to learn the craft, experiment visually through trial and error, and develop a better story.

The goal is not to produce a perfect movie. It is to help you explore what works, refine your creative vision and build a compelling pitch package for a book, comic book, short story, feature-length film or episodic series.

**[Website](https://plotpickle.com)** · [Studio HOME](https://plotpickle.com/home) · [Studio Editor](https://plotpickle.com/studio) · [Downloads](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases)

- **Learn** — explore an expanding library of storytelling and creative development lessons.
- **Experiment** — visualize ideas, characters, worlds and scenes; compare alternatives through trial and error.
- **Develop** — refine narrative, structure, dialogue, pacing and visual continuity with Elara.
- **Pitch** — assemble written, illustrated or cinematic materials that communicate your story and creative vision.

<p align="center">
  <img src="assets/plotpickle-creative-workflow.svg" alt="PlotPickle Studio: learn, experiment, develop and pitch; the creative process is iterative and the creator retains control" width="100%">
</p>

## Community

[Join the PlotPickle Slack community](https://join.slack.com/t/plotpicklestudio/shared_invite/zt-4jeulmp4h-fV7f8ix5PKn29pmDnYA2Zg) to meet other storytellers, swap pitch feedback, and talk about what you’re making. Joining is optional. Studio projects are not shared with Slack.

## A system that grows with you

Choose **REEL** to develop a fictional story or **ONCE** to explore personal memories and life stories. Both encourage learning by doing. The curriculum and Elara's creative guidance can expand as storytelling techniques, research and AI capabilities evolve.

## Demo: Jai and Kai's rooftop orbit

[![Nighttime rooftop overlooking the city, with Jai and Kai at the parapet. Click to open the MP4.](docs/demos/afterglow/Afterglow-Rooftop-Orbit-Poster.webp)](docs/demos/afterglow/Afterglow-Rooftop-Orbit-10s.mp4)

[Open the rooftop orbit MP4](docs/demos/afterglow/Afterglow-Rooftop-Orbit-10s.mp4) · [Download the MP4](https://raw.githubusercontent.com/BryanHarrisScripts/PlotPickle-Studio/main/docs/demos/afterglow/Afterglow-Rooftop-Orbit-10s.mp4) · 10 seconds · 16:9 · 24 fps · silent

This web copy shows the finished camera test from *Afterglow: Echoes of Sentience*. The demo video is public; the saved project and its source stills are not bundled. To try the workflow, open a fresh ChatGPT conversation with **@PlotPickle Studio** selected and open a saved project you can access. If you don't have Afterglow, substitute your own project, scene, and locked shot numbers. Rendering depends on the tools available in that conversation. Different references or tools can produce a different result.

<details>
<summary>Copy the 10-second orbit prompt</summary>

```text
Use the active saved project Afterglow: Echoes of Sentience, Block 1 / Mini-Block 2 / Scene 5. Find the original, full-resolution locked rooftop stills of Jai and Kai. Start with shots 15, 11, and 22 within the Mini-Block. Use shot 15 for the rooftop and skyline layout, and use the other angles to check character continuity. Verify the source revision and image IDs before using them. Do not use screenshots, earlier MP4s, or Blender stand-ins.

Plan a 10-second, 30-degree camera orbit from behind both characters toward a rear three-quarter view. Keep them still and looking out over the city. Preserve their faces where visible, clothing, spacing, and screen direction. Keep the parapet, warm lamps, and skyline fixed in space. The near parapet should shift against the distant skyline as the camera moves. No cuts, no dialogue, and no invented face reveal.

Before rendering, show me the source frames you can actually access, the start and end framing, and what geometry would need to be estimated. If you cannot create genuine depth or parallax from the available references and tools, say what is missing. Do not substitute a pan or zoom and call it an orbit. Wait for my approval before rendering.

After approval, export a separate 16:9, 24 fps MP4 at the highest practical resolution. Leave the saved project, locked stills, and timeline unchanged.
```

</details>

## Surface sitemap

Elara in Chat and Elara in Workspace share the same Studio backend. Start in Chat for conversation and guidance, or open the Workspace for visual review and editing. The two surfaces are not one-to-one.

### Elara in Chat

In a regular ChatGPT conversation, select `@PlotPickle Studio` and ask to open **Home**. Chat reaches Studio through the hosted MCP connection. The entries below show what you can ask for; whether a panel renders depends on your ChatGPT account and client.

```text
ELARA IN CHAT · @PlotPickle Studio
├── HOME · Skin V2
│   ├── 1. Meet Elara · creative collaboration in chat
│   ├── 2. Learn · published storytelling topics and lessons
│   ├── 3. Storyboard · REEL (film) or ONCE (personal story)
│   ├── 4. Library / Your Stories · private Studio project catalogue
│   │   └── Select source files in chat or import PPF/WebP from HOME
│   └── 5. Connected Services · PlotPickle Studio and ChatGPT Space
└── ASK ELARA
    ├── Outline · read-only guidance in chat; visual panel in Workspace
    ├── Story Map · request the whole-story structure
    ├── Shot Grid · request the 25 positions in a Mini-Block
    ├── Review / Editor · request the existing panel for shots and timeline
    │   └── Pitch Edit · part of the timeline workflow
    └── System Records · request the private Studio inventory
```

### Elara in Workspace

Open [Studio in your browser](https://plotpickle.com/studio) and sign in. The Workspace reaches Studio through the Sites Web API. You don’t need to launch the ChatGPT plugin.

```text
ELARA IN WORKSPACE · plotpickle.com/studio
├── HOME · Skin V2
│   ├── 1. Meet Elara · open Elara’s introduction
│   ├── 2. Learn · browse published topics and lessons
│   ├── 3. Storyboard · REEL (film) or ONCE (personal story)
│   ├── 4. Library / Your Stories · choose a saved Studio project
│   └── 5. Connected Services · view spaces and optional connections
└── WORKSPACE ENTRY POINTS
    ├── Outline · compare saved passages across two adjacent Sequences
    ├── Story Map · 4 Acts → 12 Sequences → 24 Blocks → 96 Mini-Blocks
    ├── Shot Grid · 25 planning positions per Mini-Block
    │   └── Compare for the audience · two saved stills and linked passages
    ├── Review / Editor · shot review and six-track timeline
    │   └── Pitch package and Handoff and Assets · existing tabs
    └── System Records · private Studio inventory from the footer
```

Open [Outline](https://plotpickle.com/studio?surface=outline) from a saved story under **Storyboard → Your Stories**, or choose **Open Outline** from [Story Map](https://plotpickle.com/studio?surface=map). Find **Compare for the audience** in the [Mini-Block Shot Grid](https://plotpickle.com/studio?surface=grid). Both comparison panels are read-only and browser-only in 2.0.85.


## PlotPickle Studio: Architecture & Workflow

*How we build it and how storytellers use it.*

![PlotPickle Studio workflow: contributors build and release through Codex, GitHub, Plugin Creator, and Sites. Storytellers choose Elara in Chat via hosted MCP or Elara in Workspace via the Sites Web API. Both reach the same Studio backend.](assets/plotpickle-studio-architecture-workflow.webp)

**Choose where to start:**

- **Elara in Chat:** In ChatGPT, select `@PlotPickle Studio` and ask to open **Home**. Stay in the conversation to brainstorm, get feedback, or work through a lesson. The plugin reaches Studio tools through hosted MCP. Available panels depend on your ChatGPT account and where you’re using it.
- **Elara in Workspace:** Open [Studio in your browser](https://plotpickle.com/studio) and sign in. Use the visual workspace to compare storyboard shots, review assets, or edit the timeline. It reaches the same Studio backend through the Sites Web API; you don't need to invoke the plugin to open the workspace.

The private plugin update, hosted Studio deployment, and public ZIP are separate release steps. You don’t need GitHub or any of the optional tools to use Studio. For contributors, a Dot can check the backend through MCP, but verifying that the installed plugin or its panels work takes a separate ChatGPT test with the plugin selected.

## Developer architecture

PlotPickle separates its creative core from the infrastructure that runs it. The aim is portability through host-specific integrations, not dependence on a particular model or platform. The current implementation has limitations; other potential hosts remain untested.

The architecture includes two complementary feedback loops: the creator learns through visual experimentation, while PlotPickle can improve through reviewed research, open-source discovery (OSS Radar), optional feedback and tested releases. System improvements are proposals until reviewed and approved; private stories are not automatically collected for training or used to change the system.

<p align="center">
  <img src="assets/plotpickle-developer-architecture.svg" alt="PlotPickle developer architecture: creative core, host adapters, AI infrastructure, optional tools and two feedback loops for human learning and reviewed system evolution" width="100%">
</p>

## Current release versions

| Surface | Version | Scope |
| --- | --- | --- |
| Private PlotPickle Studio plugin | **2.0.92** | Read-only Block audit fix; existing OAuth connection |
| Hosted PlotPickle Studio and MCP | **2.0.92** | Synchronized release; existing Workspace features and MCP tools |
| Public GitHub ZIP | **2.0.92** | [Download the ZIP](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v2.0.92/PlotPickle-Studio-2.0.92.zip) · [SHA-256](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v2.0.92/SHA256SUMS.txt) |

The [Story Knowledge Graph](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/59) reads the signed-in account’s active saved source. It gives exact scene and passage references when evidence exists, rejects stale revisions, and does not edit stories or infer canon. The existing ChatGPT plugin and browser Studio views share the same Sites backend. Post-release Codex check: 2.0.72 launched, but the graph tool was not exposed in Chat. This release does not change the deferred “Couldn’t open app” handoff. The 200 catalogue references stay link-only; the ZIP contains no screenplay PDFs.

**2.0.77 scope:** Open **Story Map → Audience Experience overlay** in hosted Studio or the existing embedded Studio view. Select any of the 24 Blocks, open one of the nine Audience Psychology lessons, and try qualitative marks for intended tone, intensity or curiosity. Marks are temporary and session-local; unmarked Blocks stay blank, and optional reference arcs are examples, not measurements. The release preserves all 94 lessons across 15 topics, the existing connection, and saved stories. [Issue #40](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/40) covers the curriculum and overlay; [#70](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/70) tracks the other integrations separately.

**2.0.74 scope:** The optional Complementary Plugins guide explains Modem, Google Docs and Drive. The website and Studio cards are informational. Chat may show a green check only for a specific connection it can verify in the current conversation. No provider is installed or embedded; actual cross-plugin asset transfer remains separate.

**2.0.92 scope:** A Story Map Block audit now counts passages before the first numbered scene separately instead of blocking the entire Block. This material is not treated as numbered-scene evidence. Saved stories and the edit stay unchanged. See [PR #114](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/114).

**2.0.91 scope:** HOME and poster guidance use the verified published Learn catalogue. If live counts are unavailable, the plugin labels verified packaged counts or leaves the numbers out. No lessons or topics changed. See [PR #112](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/112).

**2.0.90 scope:** In a signed-in ChatGPT conversation with **@PlotPickle Studio**, ask for the **Structural Score** for the selected saved story. It reports the original five-factor score and its evidence status. It does not change the story, replace the 24-block Story Completion dashboard, or affect Workspace Pacing Preview. See [PR #106](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/106).

**2.0.87 scope:** In [Studio in the browser](https://plotpickle.com/studio), go to **Learn → Find a screenplay**. Search by partial title or browse 200 existing references, then open the source link yourself. In a fresh Chat with **@PlotPickle Studio**, ask Elara about **The Second Chime, Original study draft v1** for read-only Q&A with page, scene, and passage citations. The original example is bundled as text; the 200 external titles are link-only and are not imported or analyzed. See [#47](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/47).

**2.0.86 scope:** In Learn → **Structure and 24 Blocks**, open **Same Words, Different Story**. Compare two orders of the same excerpts without rewriting a word. Choose ONCE for a personal story or REEL for a screenplay. Nothing is saved or rearranged. See [#99](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/99).

**2.0.85 scope:** In [Studio in the browser](https://plotpickle.com/studio), use **Outline** to compare saved passages across two adjacent Sequences, or **Mini-Block Storyboard → Storyboard: Compare for the audience** to inspect two verified saved stills and their source links. These are read-only, browser-first panels; embedded ChatGPT rendering remains deferred. This release does not add Editor, Revision, or Pitch work, new MCP tools, or saved writes. See [#70](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/70).

**2.0.84 scope:** Ask Elara for a read-only structural report card. It shows creator-confirmed completion per Block, an equal-weight average across all 24 Blocks, and a 120-page planning equivalent. Unreviewed work stays unknown or shown as a range. Draft coverage, evidence findings and completion are separate; no story quality grade or saved script/cut changes. See [#81](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/81).

**2.0.83 scope:** Ask Elara to compare reversing two adjacent saved Story Map Blocks. The read-only preview shows split scenes and cited dependencies that would be reversed without changing the saved script or cut. This release does not move material or assume a swap is safe. See [#81](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/81).

**2.0.82 scope:** Ask Elara what the audience learns and when in one saved Story Map Block. The read-only audit distinguishes clues, reveals, repeats, and payoffs; missing or conflicting evidence stays unknown. Three companion exercises are included in LEARN lessons 28, 58, and 88. No story edits, audience score, or new MCP tool. See [#81](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/81).

**2.0.81 scope:** Ask Elara to trace one character’s goals, choices and turning points in a selected saved Story Map Block. The read-only preview separates the character’s own words from another speaker’s claims and from interpretation. Proposed turning points cite saved actions before and after. Nothing becomes canon or changes the story. See [#81](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/81).

**2.0.80 scope:** Ask Elara to audit one of the 24 Story Map Blocks in your active saved story. The saved map determines which passages belong, even when a scene spans Blocks. Findings cite in-Block evidence and leave unobserved payoffs unknown. No scene-count limit, project writes, new MCP tools or score. See [#81](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/81).

**2.0.79 scope:** Scene Audit Preview uses the selected, saved Studio copy to cite causality and setup/payoff without changing the story. Ask Elara to audit one scene and name the active saved story. Exact source and Python execution are required; missing evidence stays unknown. No universal score, Story Graph rollout, or new provider. See [#29](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/29).

**2.0.78 scope:** Adds *Plan the Move: Who Knows What, When?* to Visual Storytelling. Compare horror and comedy treatments of a character entrance and review opening, midpoint, and closing frames. The Story Graph prototype remains development-only. See [#74](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/74).

## Public downloads

Download the ZIP and its matching SHA-256 checksum from [GitHub Releases](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/latest). Keep the public download tag separate from the private installed plugin and hosted runtime versions in `/systemhealth`. Browser launch and coordinated acceptance are tracked in the [engineering queue](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/37).

## Install in ChatGPT

1. Sign in to [ChatGPT](https://chatgpt.com/) with the account you want to use.
2. Open **Plugins → Personal**. Under **Created by you**, select **PlotPickle Studio** if it is already listed.
3. Select **Install plugin** or the **+** button if shown. If prompted to connect to Studio, review the permissions and follow the ChatGPT sign-in prompts.
4. Start a conversation, type `@PlotPickle Studio`, select the plugin, and ask **Open Studio HOME**.

### Set up from a ZIP

Download the latest published package from [GitHub Releases](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases). Setup depends on account permissions and Studio connection access.

1. Open the release page above and download the plugin ZIP from **Assets** (not GitHub's automatically generated source-code ZIP).
2. Compare the ZIP's SHA-256 checksum with the checksum supplied with the release.
3. In ChatGPT, open **Plugins → Add** and select **Plugin Creator**, if available. Install it if prompted.
4. Attach the downloaded ZIP in a Plugin Creator conversation and ask it to create PlotPickle Studio as a personal plugin.
5. Open **Plugins → Personal**, select PlotPickle Studio and install it. Review and authorize the Studio connection if prompted.
6. Start a conversation, select `@PlotPickle Studio` and ask **Open Studio HOME**.

### Install with Dot

If you use Dot in ChatGPT, paste the prompt below to get help downloading the official ZIP, installing it privately, and checking that it opens. Dot can guide you even when you need to complete a step yourself.

```text
Help me install PlotPickle Studio as a personal ChatGPT plugin. Use the official release:
https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/latest
Show me which plugin ZIP and SHA-256 checksum to download from Assets, not GitHub’s
“Source code” ZIP. Help me verify the checksum before installing.

Walk me through Plugins → Add → Upload an archive if I see it, or show me the Plugin
Creator route if that’s what my account offers. Keep it personal, not public. Tell me
when I need to take over to upload, sign in, or approve the Studio connection. Don’t
ask for my password or upgrade my plan.

Once it’s installed, help me select @PlotPickle Studio in a fresh ChatGPT conversation
and try “Open PlotPickle Studio HOME.” Don’t open or change a saved story. If it installs
but won’t launch, tell me which step failed and point me to the Studio browser workspace:
https://plotpickle.com/studio
The browser workspace is a separate option, not a successful plugin test.
```

The v2.0.57 and v2.0.58 releases are superseded by v2.0.59. The archived v2.0.55 ZIP uses a retired Studio connection and should not be used for new installations. For future updates, check [GitHub Releases](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/latest).

The current downloadable package uses the existing Studio connection. Check [the latest published release](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/latest) for the package version and checksum. Ordinary Chat verification of exact approved-reference delivery and Save → Lock is pending post-install testing. Connected Services lists PlotPickle Studio and ChatGPT Space; optional providers are managed through their own ChatGPT plugins. Save → Lock is designed to verify the exact PPF and original image in the private Studio working copy. Release notes report passing automated checks; signed-in production acceptance remains pending. Setup depends on account permissions and access to the Studio connection.

[OpenAI’s plugin installation and setup instructions](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)

For release packaging and verification, see [RELEASES.md](RELEASES.md).

## Credits and sources

- **Bryan Harris** created PlotPickle’s 24 Blocks story structure, the framework behind the Studio Story Map.
- **Dylan Tarre**: PlotPickle’s Animation & Motion Intelligence V1 adapts selected material from [Animation Principles Skill Marketplace](https://github.com/dylantarre/animation-principles) under MIT. The foundational animation principles are credited to **Frank Thomas and Ollie Johnston**, authors of *The Illusion of Life: Disney Animation*. See [Third-Party Notices](THIRD-PARTY-NOTICES.md) for licence text and the scope of the adaptation.
- **Tuan Le**: [“A Masterclass On The Psychology Behind Addictive Storytelling”](https://x.com/tuanle/status/2127094045239566601) inspired the five-stage framework in the [Audience Intelligence proposal](docs/developer-briefs/audience-intelligence.md). This is a planning credit, not a shipped feature or permission to reproduce the article or its visuals. The proposal separately lists research candidates for review before lesson publication.

For each new adaptation or research-backed lesson, name the creator or authors, link the original source, and say what PlotPickle used. Keep required copyright and licence notices in [Third-Party Notices](THIRD-PARTY-NOTICES.md); put claim-level citations and limitations with the relevant lesson or feature. Listing a research reference does not mean PlotPickle bundles it or that its author endorses PlotPickle.

## Licensing

**[Open Technology](docs/licensing/OPEN-TECHNOLOGY.md)** — MIT-licensed designated software may be used, modified and redistributed for personal or commercial purposes, subject to preserving the copyright and licence notices.

**[Shared Creativity](docs/licensing/SHARED-CREATIVITY.md)** — designated creative and educational works are licensed under CC BY-NC-SA 4.0: sharing and adaptation are permitted for noncommercial purposes with attribution and the same licence for adaptations.

The licence supplied with each published file or release governs that material. User stories remain under their creators’ chosen terms.

**The human remains the author.**
