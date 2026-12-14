---
name: plotpickle-caden
description: Use when a PlotPickle writer asks to narrate a storyboard using Caden or pastes the Studio Storyboard prompt. Render a private rough cut from the selected images and screenplay, using the provided Caden preset in an available private cloud runtime.
---

# Narrate using Caden

One preset, one rough cut. This skill is a recipe and cloud runner, not a hosted MCP rendering service. Installing the plugin or subscribing to Plus does not enable cloud execution in a chat by itself.

1. Preflight before reading or moving private files. Require a private cloud execution tool that can read this packaged skill's scripts and assets, run Linux Python/PyTorch CPU and FFmpeg, and return a private file to the requester. Use Caden only. If any capability is missing, say which one and point the user to the same prompt in ChatGPT Work with cloud execution, if available to them. Do not switch voices, run locally, sign up for a provider, use a paid API, or simulate an MP4.
2. Use only the user's explicitly selected source revision and ordered original stills. Verify project, revision, shot numbers and actual image bytes using the existing PlotPickle source checks. If the connected Studio does not deliver those bytes, ask for the selected original stills or a verified portable export in this chat. Never use a thumbnail, another storyboard, guesses or unsupported dialogue. Do not regenerate stills. Follow the existing Studio prompt for narration content. Start with 3–5 shots unless the user requests another range.
3. Create one job capsule in the private cloud workspace and synthesize offline after acquiring public dependencies. Read [the runner reference](references/runner.md) for exact pins, format and tests. Do not send user media or text to model registries or any third-party service. Do not change the screenplay, Storyboard, approval, or Save/Lock. Keep artwork and script evidence private.
4. Only after success, attach the actual MP4 from this session. Report the source revision and included shot range. A silent mockup, narration script, existing demo, tool setup, or play link that was not created for this user does not count. Keep credits with public playback if separately requested.

Caden is a stock-derived synthetic voice, not Bryan Dot, Bryan Harris, or a ChatGPT call voice.
