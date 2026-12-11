# Current PlotPickle Studio release notes

The live Workspace and private ChatGPT plugin are on **2.1.5**. In ChatGPT, attach a screenplay and request a review; save the finished report to a chosen private Space and to Workspace Reports when you want it there. Workspace displays the saved review without running it again.

The public **[2.1.5 ZIP and checksum](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v2.1.5)** align with the existing hosted and private versions. No screenplay, project asset, private report or private app binding is included. See the [version table](README.md#current-release-versions) and [changelog](CHANGELOG.md).

## Historical release note: PlotPickle Studio 2.0.62

The plugin package includes updated guidance for character and shot continuity. The repository includes the deterministic continuity resolver and its focused tests.

The website and Studio surfaces use version 2.0.62. The existing MCP connection stays on 2.0.61 and does not expose the staged shot-continuity tool. The owner requested post-install acceptance for exact approved-reference delivery to ChatGPT Images and persistence of Save → Lock in ordinary Chat. Local tests covered the resolver, the image preflight and postflight guard, and Save → Lock with independent readback on a Studio working-copy fixture.

The previous GitHub release is [v2.0.61](https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/v2.0.61). The hosted rollback point is Sites version 36, source commit `d7d18e9ee005c630099ffdfd1a6944762ec5d0ad`.

See [third-party notices](THIRD-PARTY-NOTICES.md) for attribution and the MIT licence.
