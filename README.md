<p align="left">
  <img src="assets/studio-logo.png" alt="PlotPickle Studio" width="320">
</p>

# PlotPickle Studio

**Develop your screenplay through conversation.** PlotPickle Studio is an open-source film school and storytelling workspace. Bring Elara an idea, a scene or a draft. Talk through what’s working, try an alternative, and decide what belongs in your story.

**Quick install:** [Install with Elara](#install-with-elara) · [Install from ZIP](#install-from-zip) · [Release history](CHANGELOG.md)

**Quick links:** [Website](https://plotpickle.com) · [Open Studio in ChatGPT](https://plotpickle.com/) · [Legacy browser workspace](https://plotpickle.com/studio) · [Downloads](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases)

### Build a Story Through Conversation

If you can select `@PlotPickle Studio` in ChatGPT, start in Chat. If you don’t see it or the Studio panels don’t open, sign in to Studio Workspace. ([Studio Workspace](https://plotpickle.com/studio))

Bring Elara a rough idea, a scene that isn’t working, or a story choice you’re stuck on. Work it out together: talk through the options, use a PlotPickle Learn lesson to see how each choice might land with the audience, and capture what you decide as a beat in your outline. Use those beats to draft pages, then come back to the conversation when you want to revise.

**Try asking:** “Help me find what’s missing from my opening scene.” With a saved Studio story explicitly selected, ask about a saved beat and then say, “Show me that beat in Studio.” Elara can link to the exact saved beat when verified; an unsaved idea stays in Chat.

**Try the Actor Pass:** Ask Elara to check what a character wants, what they’re trying not to show, and what changes their tactic. Try one playable adjustment before rewriting.

**Choose where to start:**

- **Elara in Chat:** In ChatGPT, select `@PlotPickle Studio` and ask to open **Home**. Stay in the conversation to brainstorm, get feedback, or work through a lesson. The plugin reaches Studio tools through hosted MCP. Available panels depend on your ChatGPT account and where you’re using it.
- **Elara in Workspace:** Open Studio in your browser and sign in. Use the visual workspace to compare storyboard shots, review assets, or edit the timeline. It reaches the same Studio backend through the Sites Web API; you don't need to invoke the plugin to open the workspace. ([Studio Workspace](https://plotpickle.com/studio))

**Save and pick up later:** Reopen the same chat to pick up the discussion. To continue the story itself, save your progress in Studio or keep the latest PlotPickle Project File (PPF). Reopen a saved Studio story from **Library / Your Stories**, or attach the latest PPF in ChatGPT and ask Elara to continue from that version.

#### A Common Story Language

PlotPickle gives you and Elara a shared way to talk about where things happen in your story: **4 Acts → 12 Sequences → 24 Blocks → 96 Mini-Blocks**. Each Block breaks into four Mini-Blocks, so you can work on a single beat without losing sight of the whole story. ([Bryan Harris’s 24 Blocks credit](#24-blocks-creator-credit))

When you talk about Block 9, you’re both looking at the same part of the outline. You can use a PlotPickle Learn lesson to test when a piece of backstory should surface, how a character’s choice advances their arc, or what the audience should know before a reveal. Then you can carry that decision into the screenplay or storyboard.

#### First completed feature screenplay

**Keep the Lights On**, written by Bryan Harris, is the first feature screenplay completed with the PlotPickle Studio plugin. Bryan used the 24-Block workflow to develop the story from outline to a complete 108-page screenplay. The screenplay and project files remain private.

### Open-source plugin

PlotPickle Studio is an open-source project available for personal installation and community testing through ChatGPT’s **Plugins → Personal** area. This repository provides source code, documentation and downloadable releases. Access depends on ChatGPT account permissions and the Studio connection. Published material is governed by its applicable licence.

PlotPickle Studio is a storytelling learning and creative development plugin for students, hobbyists and independent storytellers. Work with Elara, your creative collaborator, to learn the craft, experiment visually through trial and error, and develop a better story.

The goal is not to produce a perfect movie. It is to help you explore what works, refine your creative vision and build a compelling pitch package for a book, comic book, short story, feature-length film or episodic series.

- **Learn** — explore an expanding library of storytelling and creative development lessons.
- **Experiment** — visualize ideas, characters, worlds and scenes; compare alternatives through trial and error.
- **Develop** — refine narrative, structure, dialogue, pacing and visual continuity with Elara.
- **Pitch** — assemble written, illustrated or cinematic materials that communicate your story and creative vision.

<p align="center">
  <img src="assets/plotpickle-creative-workflow.svg" alt="PlotPickle Studio: learn, experiment, develop and pitch; the creative process is iterative and the creator retains control" width="100%">
</p>

## Community

The PlotPickle Slack community is a place to meet other storytellers, swap pitch feedback, and talk about what you’re making. Joining is optional. Studio projects are not shared with Slack. ([PlotPickle Slack community](https://join.slack.com/t/plotpicklestudio/shared_invite/zt-4jeulmp4h-fV7f8ix5PKn29pmDnYA2Zg))

## Surface sitemap

Start the creative conversation with Elara in ChatGPT. Open the saved story in Studio Workspace when you want to see, review or edit it. Both connect to the same Studio backend; not every chat action is available directly in Workspace.

Choose **REEL** to develop a fictional story or **ONCE** to explore personal memories and life stories. Both encourage learning by doing. The curriculum and Elara's creative guidance can expand as storytelling techniques, research and AI capabilities evolve.

### Elara in Chat

In a regular ChatGPT conversation, select `@PlotPickle Studio` and ask to open **Home**. Chat reaches Studio through hosted MCP. Whether an interactive panel opens depends on your ChatGPT account and client. If the cards don’t appear, open Studio Workspace and sign in. ([Studio Workspace](https://plotpickle.com/studio))

```text
ELARA IN CHAT · @PlotPickle Studio
├── HOME · Skin V2
│   ├── 1. Elara · talk through the creative work; Meet Elara remains a shortcut
│   ├── 2. Learn · topics and lessons
│   ├── 3. Storyboard · opens grouped views in signed-in Studio
│   │   └── Narrate using Caden · select shots and paste the Caden prompt for a private MP4 when cloud rendering is available
│   ├── 4. Library · open a saved Studio copy or select files in ChatGPT
│   ├── 5. Plugins · PlotPickle Studio and ChatGPT Space
│   └── 6. Reports · attach a clean screenplay PDF and request a review in ChatGPT
└── ASK ELARA ABOUT YOUR SAVED STORY
    ├── Outline · discuss the story in chat; open Workspace for the visual panel
    ├── Story Map / Shot Grid · story structure and 25 positions per Mini-Block
    ├── Review / Editor · request the shot-review and six-track editor panel
    │   └── Pitch Edit · part of the editor workflow
    └── System Records · inspect your private Studio inventory
```

**Play with narration** runs in Workspace, not in the Chat panel. You do not need another plugin.

### Elara in Workspace

[Open Studio](https://plotpickle.com/studio) and sign in. Home stays empty until you select a saved story by title in **Library**. **REEL** and **ONCE** are in **Elara**, not in the loaded Storyboard.

```text
ELARA IN WORKSPACE · plotpickle.com/studio
├── HOME · Skin V2
│   ├── 1. Elara · choose REEL or ONCE, or talk through a story idea
│   ├── 2. Learn · browse topics and lessons
│   ├── 3. Storyboard · opens tools for a loaded story
│   ├── 4. Library · select a saved story by title
│   ├── 5. Plugins · view connected Studio services
│   └── 6. Reports · open the latest saved review
└── STORYBOARD · after selecting a saved story
    ├── Develop · Story (optional First Read), Structure, Bible, Treatment, Screenplay
    ├── Make · Characters, World, Storyboard, Motion, Posters
    ├── Edit · Editor, Voices, Foley, Music
    └── Share · Pitch
```

Existing saved links remain available: [Beat Sheet / Story Map](https://plotpickle.com/studio?surface=map) · [Shot Grid / Image Review](https://plotpickle.com/studio?surface=grid) · [Beat Sheet](https://plotpickle.com/studio?surface=outline).

The selected story and its saved revision are shown in Workspace. Screenplay has Previous and Next controls. Shot review keeps the selected Beat, Prompt, or Continuity information up front, with supporting details available on demand. First Read is optional under Story. Existing Treatment, Beat Sheet, and production references remain accessible. The Block picture draft changes registered still hold lengths with its own Undo, without changing the old timeline. Use the separate project-wide Editor or browser-only silent MP4 cutter for their existing workflows. Native ChatGPT views use the same authenticated engine; a prepared question remains unsent until the creator chooses. The hosted Workspace is a fallback.

<a name="plotpickle-studio-architecture--workflow"></a>

![PlotPickle Studio workflow: contributors build and release through Codex, GitHub, Plugin Creator, and Sites. Storytellers choose Elara in Chat via hosted MCP or Elara in Workspace via the Sites Web API. Both reach the same Studio backend.](assets/plotpickle-studio-architecture-workflow.webp)

The private plugin update, hosted Studio deployment, and public ZIP are separate release steps. You don’t need GitHub or any of the optional tools to use Studio. For contributors, a Dot can check the backend through MCP, but verifying that the installed plugin or its panels work takes a separate ChatGPT test with the plugin selected.

## Developer architecture

PlotPickle separates its creative core from the infrastructure that runs it. The aim is portability through host-specific integrations, not dependence on a particular model or platform. The current implementation has limitations; other potential hosts remain untested.

The architecture includes two complementary feedback loops: the creator learns through visual experimentation, while PlotPickle can improve through reviewed research, open-source discovery (OSS Radar), optional feedback and tested releases. System improvements are proposals until reviewed and approved; private stories are not automatically collected for training or used to change the system.

<p align="center">
  <img src="assets/plotpickle-developer-architecture.svg" alt="PlotPickle developer architecture: creative core, host adapters, AI infrastructure, optional tools and two feedback loops for human learning and reviewed system evolution" width="100%">
</p>

[Workspace Reports](https://plotpickle.com/studio/reports) shows the latest review you chose to save there, with a link to its private ChatGPT Space Page. An attached screenplay is read in ChatGPT, not uploaded to Workspace. Opening Reports does not run a review or change a story.

<a name="current-release-versions"></a>

## Coordinated release versions

| Surface | Version | Scope |
| --- | --- | --- |
| Private ChatGPT plugin | **3.0.0** | Native Studio and Elara in one ChatGPT workspace; Creator Control and 49 skills |
| Hosted Workspace | **3.0.0** | Original hosted fallback; Develop, Make, Edit, Share remain available. |
| MCP connection | **3.0.0** | One authenticated Studio backend; all existing operations preserved. |

Ask Elara for a scored screenplay review in ChatGPT. The headline shows the score out of 100 and its band. Ask **Show rubric** for all six criteria, weights, grading examples and five bands. Placement uses the exact weighted score before rounding. For example, 8.575 gives **86/100 · SOLID PICK** and 8.600 gives **86/100 · STRONG PICK**. [Read the rubric](skills/plotpickle-reports/references/rubric.md).

Scored reports give up to five page-linked revision notes in **Try → Listen for → Keep or leave alone** format. One major payoff is checked for its setup, the choice that makes it possible, and the consequence. This is a reader test, not a new deduction. Existing scores and saved reviews are not changed.

Load a saved story from **Library**, then choose a Storyboard surface in Develop, Make, Edit or Share. Use Working on to select the act, sequence, block or mini-block. Treatment contains prose and authored beats; Screenplay reads the selected source.

In ChatGPT, ask Elara to open PlotPickle Studio. The same native workspace shows the six-card Home, navigation and selected story surface, with the actual ChatGPT conversation alongside. Use the authenticated hosted fallback only if the native app cannot open. The GitHub ZIP is the original personal-plugin package using the existing Studio connection; it does not bundle the new private app binding or screenplays.

**Caden II table reads:** In ChatGPT Work with PlotPickle Studio selected, ask for a Caden II read of one scene. Get a private WAV with distinct stock voices, rendered on cloud CPU. In Studio, see **Edit → Voices → Caden II · Table Read** for the prompt. Original Caden narration stays separate.

**Try Learn coaching:** In ChatGPT with PlotPickle Studio selected, ask “Coach me through Hold or Cut? Don’t choose for me.” Elara helps you try and compare one choice at a time, without grading, rewriting or opening your project. Ask “Coach me through Earn the ending,” “Challenge the obvious,” or “Reverse the question” for the new exercises.


### Cloud browser launch and installation status

The private cloud app is operational in ChatGPT web for the owner: its native Studio Home, project selection, source-pinned screenplay and storyboard, and 49 skills have been verified. The website's **Open Studio** link opens that native app for an account that already has access. The legacy browser workspace remains available at [plotpickle.com/studio](https://plotpickle.com/studio).

**New personal accounts:** the published v3.0.0 ZIP is the original portable personal-plugin package. It retains its original Studio connection and checksum; importing it does **not** provision the new private cloud app or establish browser access. A recipient needs authorization for any included app. A Site-hosted private plugin cannot be made available to another personal account simply by sharing its link or ZIP. A separate, account-owned cloud installation path still needs acceptance testing, so do not assume browser-only installation or a marketplace listing. See [OpenAI's Sites plugin hosting guidance](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) and [plugin import guidance](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt).

No creator project data, private account binding, migration receipt, or Library media is part of a public download. No new paid API or separate subscription is required for the verified owner-side path.

## Public downloads

Download the plug-in ZIP and its matching checksum from the release's Assets. The separately generated GitHub source archives are not installable plugin packages.

| Release surface | Version | Scope |
| --- | --- | --- |
| Private PlotPickle Studio plugin | **3.0.0** | Verified owner cloud app; new-account distribution pending |
| Hosted PlotPickle Studio and MCP | **3.0.0** | One native ChatGPT Studio app with hosted fallback. |
| Public GitHub ZIP | **3.0.0** | [Download the ZIP](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.0/PlotPickle-Studio-3.0.0.zip) · [SHA-256](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.0/SHA256SUMS.txt) |

[View release history](CHANGELOG.md)

## Installation

Sign in to ChatGPT with the account you want to use. Setup depends on account permissions and access to the Studio connection. ([ChatGPT](https://chatgpt.com/))

### Install with Elara

Open your Dot in ChatGPT (called Elara in this guide) and paste the prompt below. Elara can help you find and verify the official ZIP, install it privately, and check that it opens. You may need to complete some steps yourself.

```text
Help me install PlotPickle Studio as a personal ChatGPT plugin. Use the official release:
https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.0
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

### Install from ZIP

If PlotPickle Studio is already listed under **Plugins → Personal → Created by you**, skip to step 5.

1. Download the plugin ZIP from **Assets** on the latest published release, not GitHub’s automatically generated source-code ZIP. ([GitHub Releases](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases))
2. Compare the ZIP’s SHA-256 checksum with the checksum supplied with the release.
3. In ChatGPT, open **Plugins → Add** and select **Plugin Creator**, if available. Install it if prompted.
4. Attach the downloaded ZIP in a Plugin Creator conversation and ask it to create PlotPickle Studio as a personal plugin.
5. Open **Plugins → Personal** and select **PlotPickle Studio** under **Created by you**. Choose **Install plugin** or **+**, if shown. Review the permissions and follow the sign-in prompts to authorize the Studio connection if asked.
6. Start a fresh ChatGPT conversation. Type `@PlotPickle Studio`, select the plugin, and ask **Open Studio HOME**.

The v2.0.57 and v2.0.58 releases are superseded by v2.0.59. The archived v2.0.55 ZIP uses a retired Studio connection and should not be used for new installations. Check GitHub Releases for future updates. ([GitHub Releases](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.0))

The current downloadable package uses the existing Studio connection. The latest published release includes the package version and checksum. Ordinary Chat verification of exact approved-reference delivery and Save → Lock is pending post-install testing. Connected Services lists PlotPickle Studio and ChatGPT Space; optional providers are managed through their own ChatGPT plugins. Save → Lock is designed to verify the exact PPF and original image in the private Studio working copy. Read the release notes for checks that ran and any remaining host-specific limits. Setup depends on account permissions and access to the Studio connection. ([Public ZIP release v3.0.0](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.0))

[OpenAI’s plugin installation and setup instructions](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)

The version archive covers release packaging and verification. ([RELEASES.md](RELEASES.md))

## Credits and sources

<a name="24-blocks-creator-credit"></a>

- **Bryan Harris** created PlotPickle’s 24 Blocks story structure, the framework behind the Studio Story Map.
- **Dylan Tarre**: PlotPickle’s Animation & Motion Intelligence V1 adapts selected material from Animation Principles Skill Marketplace under MIT. The foundational animation principles are credited to **Frank Thomas and Ollie Johnston**, authors of *The Illusion of Life: Disney Animation*. Third-Party Notices gives the licence text and scope of the adaptation. ([Animation Principles Skill Marketplace](https://github.com/dylantarre/animation-principles) · [Third-Party Notices](THIRD-PARTY-NOTICES.md))
- **Tuan Le**: “A Masterclass On The Psychology Behind Addictive Storytelling” inspired the five-stage framework in the Audience Intelligence proposal. This is a planning credit, not a shipped feature or permission to reproduce the article or its visuals. The proposal separately lists research candidates for review before lesson publication. ([Tuan Le’s article](https://x.com/tuanle/status/2127094045239566601) · [Audience Intelligence proposal](docs/developer-briefs/audience-intelligence.md))

For each new adaptation or research-backed lesson, name the creator or authors, link the original source, and say what PlotPickle used. Keep required copyright and licence notices in Third-Party Notices; put claim-level citations and limitations with the relevant lesson or feature. Listing a research reference does not mean PlotPickle bundles it or that its author endorses PlotPickle. ([Third-Party Notices](THIRD-PARTY-NOTICES.md))

## Licensing

**Open Technology** — MIT-licensed designated software may be used, modified and redistributed for personal or commercial purposes, subject to preserving the copyright and licence notices. ([Open Technology](docs/licensing/OPEN-TECHNOLOGY.md))

**Shared Creativity** — designated creative and educational works are licensed under CC BY-NC-SA 4.0: sharing and adaptation are permitted for noncommercial purposes with attribution and the same licence for adaptations. ([Shared Creativity](docs/licensing/SHARED-CREATIVITY.md))

The licence supplied with each published file or release governs that material. User stories remain under their creators’ chosen terms.

**The human remains the author.**

> **Using PlotPickle with your Dot.** If your Dot can access your installed PlotPickle Studio plugin, ask it to open a Learn lesson and talk through how it applies to your screenplay. Your Dot uses the current published lessons from Studio. Your screenplay and Story Bible stay separate from the shared curriculum and aren’t part of the plugin download.

## Animate an existing storyboard still with Vela

In your personal PlotPickle Chat with private cloud execution available, select a saved shot and ask: **“Vela, animate this storyboard shot.”** Vela makes a short silent motion preview from the exact still. The downloadable ZIP includes the workflow and runner, not the model weights or cloud compute. The runner verifies public dependencies on an available private Linux cloud executor; a fresh cache may take time. No paid API, marketplace listing, local Windows installation, or automatic change to your board. Caden narration and Studio's existing connection are separate.

## Narrate a storyboard with Caden

The bundled renderer was tested on cloud CPU with a three-shot fixture. A fresh personal Plus install in regular Chat was not tested.

In signed-in [Studio → Storyboard](https://plotpickle.com/studio?surface=storyboard), choose **Narration**, then **Hear Your Story with Caden** and copy the prompt. In a personal PlotPickle Chat, select a few existing shots and paste it to request a private MP4. The download includes the cloud-runner recipe and Caden preset, but does not give a Chat session compute it does not already have. Use only a session with access to your selected images and private cloud execution. If regular Chat cannot render, try the same prompt in ChatGPT Work with cloud execution, if available. There is no paid voice API, extra hosting service, or PC installation in the supported cloud workflow.
