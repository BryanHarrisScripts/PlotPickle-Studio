// Shared by the native reader and the read-only validation paths. No storage,
// account, media or model calls. Keep this function self-contained for the panel.
export function indexScreenplay(passages) {
  if (!Array.isArray(passages) || passages.length === 0 || passages.length > 25000) {
    throw Error('Choose a screenplay containing 1 to 25,000 paragraphs.');
  }
  const scenes = [], seen = new Set();
  let group;
  for (const p of passages) {
    if (!p || typeof p.id !== 'string' || !p.id.trim() || p.id.length > 200 ||
        seen.has(p.id) || typeof p.text !== 'string' || !p.text.trim()) {
      throw Error('Each paragraph needs text and a distinct source ID.');
    }
    seen.add(p.id);
    const heading = /^scene[ -]?heading$/i.test(p.type);
    const scene = typeof p.sceneId === 'string' && p.sceneId.trim() ? p.sceneId : null;
    // Source allocation can split a single heading, action and line of dialogue
    // across different blocks. Never use that allocation as a shot address.
    if (!group || heading || (scene && group.scene && group.scene !== scene) ||
        (scene && !group.scene && group.passages[0].type !== 'heading')) {
      group = {scene, label: heading ? p.text : scene || 'Opening pages', passages: []};
      scenes.push(group);
    }
    if (scene && !group.scene) group.scene=scene;
    const coordinate = Number.isInteger(p.blockNumber) && p.blockNumber >= 1 && p.blockNumber <= 24 &&
      Number.isInteger(p.miniBlockNumber) && p.miniBlockNumber >= 1 && p.miniBlockNumber <= 4
      ? {block: p.blockNumber, miniBlock: p.miniBlockNumber} : null;
    group.passages.push({id: p.id, type: heading ? 'heading' : String(p.type || 'action'),
      text: p.text, coordinate});
  }
  return scenes;
}

// A proposed link is descriptive only. Shot placement, registry edits and
// approval are independent choices. Never infer placement from paragraph slots.
export function proposeSourceLink(group, index, sourceSha256, imageSha256, placement='') {
  const sha=/^[a-f0-9]{64}$/;
  const first=group?.passages?.[0], chosen=group?.passages?.[index];
  if (!first || !chosen || !Number.isInteger(index) ||
      !sha.test(sourceSha256) || !sha.test(imageSha256)) throw Error('Review the selected source and picture again.');
  const selected=first.type==='heading' && first.id!==chosen.id ? [first,chosen] : [chosen];
  const slot=placement.trim().toUpperCase();
  if (slot && !/^B(0[1-9]|1[0-9]|2[0-4])-MB0[1-4]-S(0[1-9]|1[0-9]|2[0-5])$/.test(slot)) {
    throw Error('Use B01-MB01-S01 through B24-MB04-S25, or leave the destination blank.');
  }
  return {sourceSha256,imageSha256,passages:selected.map(p=>({id:p.id,sourceSlot:p.coordinate})),
    proposedDestination:slot||null, status:'proposal-only'};
}

export function readDraftPpf(ppf, index = indexScreenplay) {
  if (!ppf || typeof ppf.id !== 'string' || !ppf.id.trim() || ppf.id.length > 200 ||
      typeof ppf.title !== 'string' || !ppf.title.trim() || ppf.title.length > 512 ||
      !Number.isSafeInteger(ppf.revision) || ppf.revision < 0 ||
      (ppf.assetRegistry !== undefined && !Array.isArray(ppf.assetRegistry?.assets))) {
    throw Error('Choose the original PlotPickle project file or open your screenplay instead.');
  }
  return {title: ppf.title, projectId: ppf.id, revision: ppf.revision,
    scenes: index(ppf.sourceEvidence?.screenplay?.passages)};
}

// Never return the successful import shape for a draft. In particular, this
// result is not a catalog ID, a store receipt, an approval or permission to open.
export async function previewUnboundSource({ppf, files, sourceHash, current, refresh}) {
  const draft = readDraftPpf(ppf);
  if (!Array.isArray(files) || files.length > 31 ||
      files.some(f => typeof f?.name !== 'string' || !f.name.trim() ||
        f.name.length > 255 || typeof f.base64 !== 'string' || !f.base64.trim() ||
        Object.keys(f).some(k => !['name','base64'].includes(k))) ||
      files.reduce((n,f)=>n+f.base64.length,0)>32*1024*1024) {
    throw Error('Select the screenplay alone or choose original picture files.');
  }
  const latest = await refresh();
  if (latest.revision !== current.revision ||
      latest.project?.id !== current.project?.id ||
      latest.project?.ppfSha256 !== current.project?.ppfSha256) {
    throw Error('The active story changed. Refresh before reviewing the screenplay.');
  }
  const first = draft.scenes.find(s => s.passages.some(p => p.type === 'heading')) || draft.scenes[0];
  return {
    schema: 'plotpickle.screenplay-preview.v1', status: 'draft-only', readOnly: true,
    readyForImport: false, nativePpfModified: false, studioRevision: current.revision,
    selectedSource: {id: draft.projectId, title: draft.title, revision: draft.revision, sha256: sourceHash},
    passageCount: ppf.sourceEvidence.screenplay.passages.length,
    firstScene: {heading: first.label.slice(0, 300), passageCount: first.passages.length,
      passages: first.passages.slice(0, 25).map(({id, type, coordinate}) => ({id, type, coordinate}))},
    // No unbound visual is decoded, stored or certified by a source preview.
    unverifiedFileCount: files.length, shotMappingVerified: false,
    message: files.length
      ? 'Screenplay ready to read. Pictures are unverified. Choose a scene and preview a link in Open existing screenplay. Nothing was attached.'
      : 'Screenplay ready to read. No picture is required. Open existing screenplay to review scenes without closing the active story.'
  };
}
