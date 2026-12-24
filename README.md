<p align="left">
  <img src="assets/studio-logo.png" alt="PlotPickle Studio" width="320">
</p>

# PlotPickle Studio 3.0.1 — owner-verified, public developer preview

**Develop your screenplay through conversation.** PlotPickle Studio is an independent, open-source personal ChatGPT plugin for screenwriters, filmmaking students and independent storytellers. Work with Elara, your creative collaborator, to develop an idea, learn the craft, explore alternatives, make storyboards and assemble a pitch. Your story. Your decisions. Your cut.

**Start here:** [Using Studio](#using-studio) · [Installation](#installation) · [Downloads and checksums](#public-downloads) · [Creator control and privacy](#creator-control-and-privacy) · [Release history](CHANGELOG.md)

**Links:** [PlotPickle.com](https://plotpickle.com/) · [Open Studio for an authorized account](https://plotpickle.com/) · [GitHub Releases](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases) · [Legacy browser workspace](https://plotpickle.com/studio)

> **3.0.1 owner-verified / developer-preview scope:** The existing owner-private native Studio 3.0.1 is live; the six-card Home, native sidebar, 102-lesson curriculum and unchanged project catalogue were verified. The independently versioned private skill bundle is not the public package and must not be downgraded. A 3.0.1 portable legacy OAuth package candidate and a developer preview for provisioning your own private cloud app have been locally verified. A fresh independent Plus-account cloud installation has NOT been verified. The stable public release remains 3.0.0. Do not mistake the preview kit for a one-click plugin installer.

## What is PlotPickle?

PlotPickle combines a conversational creative partner, a film-school curriculum and a visual production workspace. It's intended to help a creator learn by doing, not to replace the writer or promise a finished movie.

- **Develop:** Work through premise, theme, character choices, structure, treatment, beats and screenplay pages.
- **Make:** Explore characters, worlds, storyboard images, motion and poster concepts.
- **Edit:** Assemble and review scoped picture, narration, dialogue, Foley and music tracks using existing or explicitly authorized media.
- **Share:** Prepare pitch material and reports that communicate your creative vision.
- **Learn:** Explore 102 lessons across 15 topics in the candidate archive (50 skill definitions). Historical 3.0.0 cloud kit includes 49 skills and 100 lessons; the installed private guidance 3.0.2 remains separate.

Bring Elara a rough idea, a scene that isn't working, or a story choice you're stuck on. Try asking: **“Help me find what's missing from my opening scene.”** Ask for coaching, a critique or alternatives. Decide what to keep before changing a draft.

<p align="center">
  <img src="assets/plotpickle-creative-workflow.svg" alt="Learn, Develop, Make, Edit and Pitch inside ChatGPT; Elara collaborates and the creator retains control." width="100%">
</p>

### The 24 Blocks method

A common story language connects **4 Acts → 12 Sequences → 24 Blocks → 96 Mini-Blocks**. Select a part of the screenplay without losing sight of the whole story, then review up to 25 storyboard shot positions for a Mini-Block. PlotPickle's 24 Blocks framework was created by Bryan Harris.

**Keep the Lights On**, by Bryan Harris, is the first feature screenplay completed using PlotPickle Studio. Its screenplay and project files remain private.

## Using Studio

If your account has an authorized native Studio installation, open **PlotPickle Studio** from the ChatGPT sidebar. Alternatively, select `@PlotPickle Studio` in ChatGPT and ask **Open Studio Home**. The interface combines a navigation column, the selected work surface and ChatGPT's own conversation with Elara. On small screens the menu collapses.

The single **native ChatGPT Studio sitemap** is:

```text
PLOTPICKLE STUDIO 3.0.1 · CHATGPT + ELARA
├── Home
│   ├── 1. Elara · creative conversation; REEL (fiction) or ONCE (personal stories)
│   ├── 2. Learn · lessons, screenplay study and coaching
│   ├── 3. Storyboard · resume a selected story
│   ├── 4. Library · saved stories and explicit project import
│   ├── 5. Plugins · connected and optional creative services
│   └── 6. Reports · run a review with Elara or reopen a saved review
├── Storyboard · after selecting a saved story
│   ├── Develop: Story (First Read), Structure, Bible, Treatment, Screenplay
│   ├── Make: Characters, Wardrobe, World, Storyboard, Motion, Posters
│   ├── Edit: Editor, Voices, Foley, Music
│   └── Share: Pitch
└── Elara · the native ChatGPT conversation alongside the workspace
```

Use **Working on** to choose the entire screenplay, act, sequence, block or mini-block. The selected title, source revision and scope help Elara stay grounded in the same material. The Storyboard can show exact source-linked images and verified saved originals. The Editor offers scoped picture assembly, trim, preview, audio candidate import and verified render/export workflows. Detached Library review copies are not automatically approved timeline tracks.

### Examples to try

- **Learn:** “Coach me through Hold or Cut? Don't choose for me.” Try the exercises *Challenge the obvious*, *Reverse the question* and *Earn the ending*.
- **Develop:** “Critique the dialogue in the selected scene. Don't rewrite it.” Ask for a Theme, Tone and Motif audit or a source-backed story review.
- **Make:** “Show me the selected shot's source, image and continuity notes.” Review its actual original before approving it.
- **Edit:** Open a verified motion clip or narration, choose a block or mini-block, and review the available picture and audio material. Use **Voices** for Caden narration or Caden II table reads; exact media and execution availability depend on the account and host.
- **Reports:** Ask for a First Read, screenplay review or project report. Use **Show rubric** for the scoring criteria and bands. [Read the rubric](skills/plotpickle-reports/references/rubric.md).

Optional media workflows such as Vela motion, Caden and Caden II use supported private cloud execution or user-connected services when available. **Sound** and **Creative Production** are optional plugins for media workflows; they are not required to develop a story. Review provider availability and any costs before a generation request. Existing verified media can be used without generating new media. No additional PlotPickle subscription is charged.

## Creator control and privacy

**The human remains the author.** Critique and coaching are read-only. Elara asks before offering an unsolicited rewrite, presents explicitly requested alternatives as unsaved proposals, and obtains separate authorization before applying a specific change to a saved screenplay or project. Save and Lock are separate from generating and previewing; a working-copy lock is not automatically proof of a native PPF approval. The exact saved source and original media must be verified before claiming an approval.

Each private story and its files belong to its creator. Keep the current PlotPickle Project File (PPF), screenplay and necessary source media in your authorized account or private storage. Open the saved project from **Library** or supply the exact PPF to continue. The library and account permissions determine which files can be read. The downloadable packages do not include the owner's private project data, Library media, account binding or migration receipt. PlotPickle does not itself change your ChatGPT data controls; review OpenAI's [Data Controls FAQ](https://help.openai.com/en/articles/7730893-data-controls-faq) for how ChatGPT handles submitted content.

<a name="current-release-versions"></a>

## Public downloads

**Unpublished 3.0.1 candidate:** coordinated stable release remains unpublished. The 3.0.1 public prerelease is intentionally experimental: the portable candidate includes 50 skills and 102 lessons with the existing OAuth MCP fallback only, not native cloud provisioning; the separate cloud developer preview is a source/setup kit and requires your own account and private Site. See [3.0.1 preview release evidence and scope](docs/developer-briefs/3.0.1-owner-preview.md). The historical stable downloads below remain unchanged. The explicit preview release gate passed and [3.0.1 developer preview](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.1-preview.1) is published as a prerelease, not latest stable.

| Public developer-preview assets | Download |
| --- | --- |
| 3.0.1 cloud setup kit (experimental, not a direct plugin install) | [Cloud preview ZIP](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/PlotPickle-Studio-3.0.1-cloud-install-kit-preview.zip) · [Preview SHA-256](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/SHA256SUMS-cloud-install-kit-preview.txt) |
| 3.0.1 portable legacy OAuth candidate (not cloud provisioning) | [Portable candidate ZIP](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/PlotPickle-Studio-3.0.1.zip) · [Portable SHA-256](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.1-preview.1/SHA256SUMS.txt) |

The first independent-account native install remains unverified. Do not use either preview file as proof of universal native launch.

Download stable assets from the [3.0.0 release](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.0), not GitHub's automatically generated source-code ZIP files. Choose the correct package for your purpose.

| Release surface | Version | Scope |
| --- | --- | --- |
| Private PlotPickle Studio plugin | **3.0.0** | Historical coordinated release baseline; the owner-private installed bundle has its own version history. Independent-account acceptance pending. |
| Hosted PlotPickle Studio and MCP | **3.0.0** | Historical coordinated release baseline; the existing owner-private native runtime is now separately verified at 3.0.1. Legacy fallback retained. |
| Public GitHub ZIP | **3.0.0** | Original portable plugin with legacy MCP connection: [Download the ZIP](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.0/PlotPickle-Studio-3.0.0.zip) · [SHA-256](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.0/SHA256SUMS.txt) |
| Cloud installation kit (preview) | **3.0.0** | Clean-start native runtime, 49 skills and independent setup instructions: [Download preview ZIP](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.0/PlotPickle-Studio-3.0.0-cloud-install-kit-preview.zip) · [Preview SHA-256](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/v3.0.0/SHA256SUMS-cloud-install-kit-preview.txt) |

The preview kit is **16.7 MB** with 417 entries. It was rebuilt from the current 3.0.0 runtime, reopened, checked against its per-file manifest, and verified after downloading from GitHub. Its local clean-start tests passed; this does not establish that a new personal account can provision and use the full app. The original published portable ZIP and its checksum are unchanged.

**December 24 source update:** [PR #210](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/210) adds the [sequence production board](skills/plotpickle-design/references/sequence-production-board.md) and [scoring understanding](skills/plotpickle-reports/references/scoring-understanding.md) references. The original private plugin received these as a **3.0.1 skill-only patch**; its Site runtime, six-choice Home, rubric arithmetic, lesson count and project data remain unchanged. The 3.0.0 download archives remain historical snapshots; the new references are available in the current GitHub source, not in those previously published ZIPs. This is not a new native app or a verified universal installer.

**December 24 design guidance update:** [PR #212](https://github.com/BryanHarrisScripts/PlotPickle-Studio/pull/212) retains Skin V1 and Skin V2, resolves conflicting older navigation rules, and adds [Studio Design](skills/plotpickle-studio-design/SKILL.md) as the 50th packaged skill. The original owner-private plugin was updated to **3.0.2** with all 50 definitions and both skins verified in the package; live discovery in a fresh ChatGPT session remains a separate check. At the time of that skill-only patch the native runtime and six-choice layout remained 3.0.0. The later owner-verified runtime 3.0.1 preserves the same source and approval safeguards. This is a skill-only patch; the previous downloadable ZIPs and checksums are unchanged. The current GitHub source includes the new skill and references.

## Installation

### Already installed?

In [ChatGPT](https://chatgpt.com/), select your authorized PlotPickle Studio from the sidebar or under **Plugins → Personal / Installed**. If the app is unavailable, check the plugin's connection and account permissions. The **Open Studio** button at PlotPickle.com opens the original authorized native app; it is not a universal installer or a link to another user's personally provisioned app. The [legacy browser workspace](https://plotpickle.com/studio) is a separate fallback, not proof that the native app installed correctly. Existing legacy links are retained for [Home](https://plotpickle.com/home), [Story Map](https://plotpickle.com/studio?surface=map), [Shot Grid](https://plotpickle.com/studio?surface=grid), and [Beat Sheet](https://plotpickle.com/studio?surface=outline).

### Clean cloud installation kit (preview)

For a new personal Plus account with ChatGPT Sites and Plugin Creator available, the intended path is to create a **separate, empty, owner-private Site and associated app**, not share the original creator's private app. The preview kit is a source/setup archive, **not a direct Plugin Creator upload**. Follow its included `README.md` in ChatGPT Work or Codex:

1. Download the **3.0.1 cloud installation kit preview ZIP** and matching preview checksum above, and verify the downloaded bytes. Choose historical 3.0.0 only if reproducing that earlier snapshot.
2. Extract the kit and use its README to provision a new private Site with its own storage and MCP capability. Configure the newly issued Site origin and build the runtime using the documented script. Publish it privately.
3. Install the newly generated associated plugin and use its own app identity to configure its native launcher. Add the matching preview overlay (49 skills in historical 3.0.0; 50 in 3.0.1) to the same canonical private plugin, preserving that account's generated binding.
4. In ChatGPT web, verify the Studio sidebar opens, the library starts empty, the matching kit’s skills are available, and the Home, Learn and Storyboard workflows work. Test privacy, explicit save/lock and media with original or synthetic test files before relying on the app for real work.

OpenAI's current [Sites plugin hosting guidance](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) explains that personal Site-hosted plugins cannot be directly shared with other personal accounts. [Plugin import guidance](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt) also explains that ZIP import does not grant access to included apps. The independently provisioned cloud flow remains experimental; no marketplace listing or new paid API is required by the proposed setup, and account capabilities may differ.

### Install with Elara

For help with the **preview**, paste the following into a ChatGPT Work conversation or your Dot that can use Sites and Plugin Creator:

```text
Help me test a clean, personal installation of PlotPickle Studio using the developer preview.
Use the cloud installation kit preview and its matching SHA-256 from:
https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v3.0.1-preview.1
Choose the exact preview asset, not the legacy portable plugin ZIP. Verify the checksum and follow the kit's README. Provision my own new private
Site and associated app, with empty storage. Do not connect to another person's
private Studio or import their files. Preserve my new App ID, add the matching skill overlay
and test the native browser sidebar launch and empty Library. Ask me before
finishing the publication/installation steps that require my approval. Do not
ask for passwords, charge a provider, submit to a marketplace or upgrade my plan.
Tell me what worked and what still needs testing; do not call a legacy browser
fallback a successful native installation.
```

### Install from ZIP (legacy portable package)

The original portable plugin ZIP is retained for existing compatible connections. It includes the raw hosted MCP configuration and does **not** create the new private cloud app or guarantee a ChatGPT web sidebar launcher. Some account configurations may label it Desktop only. For compatible accounts:

1. Download the original **PlotPickle-Studio-3.0.0.zip** and `SHA256SUMS.txt` from Assets, and verify the checksum.
2. Follow the available **Plugins → Add ZIP file** or Plugin Creator import workflow. Keep the plugin personal. Complete required connection permissions if prompted.
3. Choose the installed plugin in a fresh conversation and ask **Open Studio Home**. Verify the actual interface and account access before opening a story. If it cannot open natively, do not assume that installing the ZIP fixed the connection.

The supplied version and hash apply to the selected package only. Use the matching checksum, not the other archive's hash. See [release history](RELEASES.md) for historical versions and [OpenAI's installation instructions](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt).

<a name="plotpickle-studio-architecture--workflow"></a>

## Developer overview

Studio 3.0.0 introduced its existing authenticated Studio engine and native MCP resources into the ChatGPT workspace. Elara uses the same selected source and scope; the graphical workspace does not embed a second chatbot. The original hosted browser workspace is preserved as a fallback. GitHub source, downloadable packages, per-account cloud deployments and installed plugin versions are separately verified; a GitHub merge alone does not deploy a user's app.

The private release acceptance included all six Home choices and 15 story surfaces, mobile-width navigation, synthetic creator-control and save/lock tests, authenticated source preservation, and verified playback of 20 existing private media files in Motion, Voices, Editor and Pitch. Public preview setup remains a separate acceptance gate.

### Architecture and release workflow

![PlotPickle Studio 3.0.0 architecture and workflow: build and verify in GitHub; Sites and Plugin Creator release the authorized private app; creators use one native ChatGPT Studio, with independent cloud setup still in preview.](assets/plotpickle-studio-architecture-workflow.svg)

### Developer architecture

![PlotPickle Studio 3.0.0: human creative control, curated skill and curriculum evolution, native ChatGPT interface, account-scoped Site backend and optional authorized services.](assets/plotpickle-developer-architecture.svg)

For contributions, see [CONTRIBUTING.md](CONTRIBUTING.md), [release notes](RELEASE-NOTES.md) and the [native Studio components](web-components/native-studio/README.md). Private stories are not a shared development dataset. Proposed system improvements are reviewed and approved separately.

## Community

Meet other storytellers, share optional feedback, and discuss PlotPickle in the [Slack community](https://join.slack.com/t/plotpicklestudio/shared_invite/zt-4jeulmp4h-fV7f8ix5PKn29pmDnYA2Zg). Joining is optional; Studio projects aren't automatically shared with Slack. Developers and curious creators are welcome to inspect, clone and learn from the open-source repository.

## Credits and licensing

<a name="24-blocks-creator-credit"></a>

- **Bryan Harris** created PlotPickle's 24 Blocks story structure.
- **Dylan Tarre:** PlotPickle’s Animation & Motion Intelligence V1 adapts selected MIT-licensed material from [Animation Principles Skill Marketplace](https://github.com/dylantarre/animation-principles); animation principles credited to Frank Thomas and Ollie Johnston, authors of *The Illusion of Life: Disney Animation*.
- **Tuan Le:** [A Masterclass On The Psychology Behind Addictive Storytelling](https://x.com/tuanle/status/2127094045239566601) inspired the planning framework in the [Audience Intelligence proposal](docs/developer-briefs/audience-intelligence.md); this does not imply endorsement or permission to reproduce the source.

See the repository [LICENSE](LICENSE), [Open Technology](docs/licensing/OPEN-TECHNOLOGY.md), [Shared Creativity](docs/licensing/SHARED-CREATIVITY.md) and [Third-Party Notices](THIRD-PARTY-NOTICES.md). The licence supplied with a particular file or release governs it. Some designated software is MIT and designated creative material is CC BY-NC-SA 4.0; the repository includes the AGPLv3 licence. Creator-owned stories and third-party material are not automatically licensed for redistribution. Preserve notices and attribution.

**The human remains the author.**
