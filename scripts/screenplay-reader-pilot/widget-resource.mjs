// Source-only adapter for the future hosted MCP integration. This does not register a tool.
// The production origin is fixed by PlotPickle, never taken from a tool argument.
const production = 'https://plotpickle.com';
const normalPath = '/learn/screenplay-reader/the-second-chime/';
export function readerUi({ deploymentOrigin = production, localTest = false } = {}) {
  const origin = new URL(deploymentOrigin);
  if (deploymentOrigin !== origin.origin || (origin.origin !== production &&
      !(localTest && origin.protocol === 'http:' && origin.hostname === '127.0.0.1' && origin.port))) {
    throw Error('Unsupported reader origin');
  }
  const target = new URL(normalPath, origin).href;
  const embedded = target + '?embedded=1';
  return {
    uri: 'ui://plotpickle/screenplay-reader-v1.html',
    mimeType: 'text/html;profile=mcp-app',
    _meta: { ui: { csp: { frameDomains: [origin.origin], resourceDomains: [origin.origin] }, prefersBorder: true } },
    text: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PlotPickle Screenplay Reader</title><link rel="stylesheet" href="${target}reader.css"><script type="module" src="${target}widget-questions.mjs"></script><main class="reader-widget"><p><a href="${target}" target="_blank" rel="noopener noreferrer">Open reader in Studio Workspace</a></p><section id="chat-questions" aria-label="Questions for Elara" hidden></section><iframe data-reader title="The Second Chime screenplay reader" src="${embedded}" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer"></iframe></main></html>`
  };
}

const original = Object.freeze({ id: 'the-second-chime', draft: 'Original study draft v1' });

export const readerTool = Object.freeze({
  name: 'studio_open_screenplay_reader',
  description: 'Open the read-only study reader for the bundled original The Second Chime. Does not change a project or open third-party titles.',
  inputSchema: {
    type: 'object', required: ['id', 'draft'], additionalProperties: false,
    properties: { id: { const: original.id, type: 'string' }, draft: { const: original.draft, type: 'string' } }
  },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { resourceUri: readerUi().uri } }
});

export function openScreenplayReader(args) {
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      Object.keys(args).length !== 2 || args.id !== original.id || args.draft !== original.draft) {
    return { isError: true, content: [{type:'text', text:'Only The Second Chime, Original study draft v1, is available in this reader.'}] };
  }
  return {
    content: [{type:'text', text:'The read-only panel is ready for The Second Chime. If the panel does not appear, use the Studio Workspace URL.'}],
    structuredContent: { ...original, workspaceUrl: new URL(normalPath, production).href }
  };
}
