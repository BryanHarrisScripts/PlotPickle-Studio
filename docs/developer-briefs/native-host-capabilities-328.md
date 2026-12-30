# #328: Native host capability gate
Verified against the actual packaged 3.1.27 MCP worker with synthetic identity and storage denied: tools/list returned 124 registered tools and zero voice-named tools. No VoiceCaster list/catalogue, official preview, exact stock ID selection/assignment, Sound speech or continuation route is exposed there. The current conversation tool registry also exposed no Sound/VoiceCaster tools. Do not fabricate stock IDs, search results, previews or persistence; #323 remains open. Existing unsent Sound handoff is not the finished feature.

The existing bundled MCP Apps SDK has createSamplingMessage, which sends sampling/createMessage only when the host advertises its sampling capability. PlotPickle's app wrapper previously omitted the method. The #328 candidate exposes it conditionally and requests one source-pinned text proposal only after Ask Elara; no external provider/API key, conversation auto-send or tool invocation. Source and exact section revision are reread before sampling, after response and before explicitly applying; malformed, cross-story, stale, unlinked, incomplete, technical-boilerplate or unsupported responses do not populate a field. The response is editable and separate from the original form until explicit Apply; Save remains a separate existing guarded action.

The real ChatGPT host sampling advertisement and genuine model completion have NOT been verified. The local browser contract fixture deliberately returns a labeled synthetic result to validate UI routing, source checks and absence of saved writes; it is not a model invocation or proof of deployment. If the actual host does not advertise sampling, the app reports blocked and makes no request. Do not declare #325 direct field generation complete until a private fictional host returns a genuine sample.

Primary protocol references:
- https://apps.extensions.modelcontextprotocol.io/api/interfaces/app.McpUiHostCapabilities.html
- https://modelcontextprotocol.io/specification/2025-06-18/client/sampling
- https://developers.openai.com/plugins/build/chatgpt-ui
