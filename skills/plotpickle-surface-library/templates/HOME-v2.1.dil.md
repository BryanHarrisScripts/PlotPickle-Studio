# HOME — owner-approved six-item navigation

This is a **reference DIL template**, not a second hosted application or runtime widget. Follow the native Studio contract and `references/home-navigation.v2.json` (historical HOME.md is not current). Read authorized state only when needed before inserting contextual real data. Six local selections follow the v1.2 Home amendment. A template alone does not prove installed rendering. `GenUI.issueNewTurn` is invoked only on an actual button click; it is not a storage operation.

```jsx
{@body const [selected,setSelected]=DIL.useState("elara")}
<box theme="dark" background="#100d18" padding={3} radius="xl" gap={3}>
  <row align="center" justify="between">
    <col gap="0"><text weight="semibold">PLOTPICKLE</text><text color="#c1a4e8" size="2xs">STUDIO</text></col>
    <text size="xs">HOME</text>
  </row>
  <text size="xs" color="#bda6eb">YOUR CREATIVE WORKSPACE</text>
  <title size="2xl">What will you create today?</title>
  <text>Your story. Your decisions. Your cut.</text>
  <text color="#c7b7d8" size="sm">Elara works with you right here in ChatGPT.</text>
  <grid minChildWidth={210} gap={3}>
    <grid-item><pressable onClick={()=>setSelected("elara")} background="#241d31" padding={3} radius="lg"><bold>1 · Elara</bold>
Your creative partner for ideas and collaboration.</pressable></grid-item>
    <grid-item><pressable onClick={()=>setSelected("learn")} background="#241d31" padding={3} radius="lg"><bold>2 · Learn</bold>
Explore the published storytelling curriculum.</pressable></grid-item>
    <grid-item><pressable onClick={()=>setSelected("storyboard")} background="#241d31" padding={3} radius="lg"><bold>3 · Storyboard</bold>
Resume a selected story.</pressable></grid-item>
    <grid-item><pressable onClick={()=>setSelected("library")} background="#241d31" padding={3} radius="lg"><bold>4 · Library</bold>
Your private Studio catalogue.</pressable></grid-item>
    <grid-item><pressable onClick={()=>setSelected("services")} background="#241d31" padding={3} radius="lg"><bold>5 · Plugins</bold>
Creative tools and integrations.</pressable></grid-item>
    <grid-item><pressable onClick={()=>setSelected("reports")} background="#241d31" padding={3} radius="lg"><bold>6 · Reports</bold>
Screenplay review and first-reader notes.</pressable></grid-item>
  </grid>
  <box background="#1d1727" padding={3} radius="lg" gap={2}>
    <text size="xs" color="#c2a7f2">SELECTED WORKSPACE</text>
    {#if selected==="elara"}
      <title size="md">Meet Elara</title><text size="sm">Start a REEL film or ONCE life story, or develop an idea together.</text><button onClick={()=>GenUI.issueNewTurn("Elara, let's chat in PlotPickle Studio.")}>Meet Elara</button>
    {:else if selected==="learn"}
      <title size="md">Learn</title><text size="sm">Browse the canonical storytelling curriculum.</text><button onClick={()=>GenUI.issueNewTurn("Elara, show PlotPickle's current published lessons grouped by topic.")}>Explore lessons</button>
    {:else if selected==="storyboard"}
      <title size="md">Storyboard</title><text size="sm">Resume the explicitly selected story; otherwise choose one in Library.</text><button onClick={()=>GenUI.issueNewTurn("Elara, open Storyboard for the selected story without switching projects. If none is loaded, offer Library selection.")}>Resume Storyboard</button>
    {:else if selected==="library"}
      <title size="md">Library</title><text size="sm">Read my authenticated private Studio catalogue. Do not switch projects.</text><button onClick={()=>GenUI.issueNewTurn("Elara, show my private Studio catalogue and separate source references without switching projects.")}>View stories</button>
    {:else if selected==="reports"}
      <title size="md">Reports</title><text size="sm">Choose a saved story explicitly or attach the exact screenplay to request a review. Opening Reports runs nothing.</text><button onClick={()=>GenUI.issueNewTurn("PlotPickle Studio: Open Reports. Offer a review of an explicitly selected saved story or attached exact screenplay. Do not switch projects, run a report, or save yet.")}>Open Reports</button>
    {:else}
      <title size="md">Plugins</title><text size="sm">Check Studio connections and explore optional plugins.</text><button onClick={()=>GenUI.issueNewTurn("Elara, open Connected Services. Show verified plugins available in this chat and optional suggestions.")}>Check services</button><button onClick={()=>GenUI.issueNewTurn("Elara, show how to choose a compatible plugin using ChatGPT in this conversation.")}>Use another plugin</button>
    {/if}
  </box>
  <text size="xs" color="#aaa0b5">One conversation · One Elara · No automatic project switch</text>
</box>
```

The approved original logo file stays in the plugin at `assets/branding-locked/studio-logo-approved.png`. A text wordmark is a fallback, not a byte-identical replacement. Continue Creating appears only with verified currently loaded state. Do not hardcode private story examples here.

## Branded chat HOME

Render this fallback only when the authenticated native Home cannot be rendered or its interaction is unavailable. The approved hosted logo may be displayed where the host supports Markdown images. Keep the heading and link visible even when the image is unavailable. When the host provides in-chat action rows, show the six choices as stacked clickable rows in the same order. Each row sends the existing in-chat navigation request for that choice, such as `PlotPickle Studio: Open Meet Elara`. Offer replies by number or name as well. Use the Markdown list below when those action rows are unavailable. The web link opens the Studio workspace and sits below the six chat choices.

```markdown
![PlotPickle Studio logo](https://plotpickle.avairis.chatgpt.site/assets/studio-logo-approved.png)

**PlotPickle Studio · HOME**

Your story. Your decisions. Your cut.

1. **Elara**
2. **Learn**
3. **Storyboard**
4. **Library**
5. **Plugins**
6. **Reports**

Reply with a number or name to continue here.

[Studio website](https://plotpickle.com/) (authorized installation only)
```

Use the existing route for the selected choice. Mention the active project only when current signed-in state verifies it. HOME is read-only. An embedded panel remains available on request.
