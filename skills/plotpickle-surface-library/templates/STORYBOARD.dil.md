# STORYBOARD — signed-in Workspace launch

Use the verified Studio handoff; there is no substitute Chat editor.

```jsx
<box gap={3}>
  <row align="center" justify="between"><text size="xs">HOME / STORYBOARD</text><button size="sm" variant="outline" onClick={()=>GenUI.issueNewTurn("Home")}>Back</button></row>
  <title size="xl">Storyboard</title>
  <text>Develop · Make · Edit · Share</text>
  <button onClick={()=>GenUI.issueNewTurn("Open PlotPickle Storyboard using the authenticated tool and show the exact Workspace handoff. Do not change the project.")}>Open Storyboard</button>
</box>
```
