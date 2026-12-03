// Experimental read-only projection. The host, not the prompt, supplies grants
// and the resolver. This module has no persistence, I/O, or provider calls.
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal:true});
const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  typeof value === 'string' ? encoder.encode(value) : value)),
  b => b.toString(16).padStart(2,'0')).join('');
const id = value => typeof value === 'string' && value.length <= 256 && value.trim() === value && value.length > 0;
const positive = value => Number.isSafeInteger(value) && value > 0;
const sceneLink = new Set(['setup', 'development', 'payoff']);
const relationship = new Set(['family', 'ally', 'rival', 'mentor', 'other', 'accusation']);
const prose = new Set(['action', 'dialogue', 'parenthetical', 'character', 'scene-heading', 'transition']);

export class GraphError extends Error {
  constructor(code) { super(code); this.code = code; }
}
function require(ok, code) { if (!ok) throw new GraphError(code); }
const normalize = text => text.normalize('NFC').trim().replace(/\s+/gu, ' ');
const order = (a,b) => a.id < b.id ? -1 : Number(a.id > b.id);
const samePin = (a,b) => a?.id === b.id && a?.revision === b.revision && a?.sha256 === b.sha256;
const key = async (kind, ...parts) => kind + ':' + await hash(JSON.stringify(parts));
function rowId(value) { require(id(value), 'INVALID_ANNOTATION'); return value; }

export async function readStoryGraph({ projectId, revision, sha256, annotations },
  { principal, authorizedProjects, resolveSource, verifiedReviews = new Set() }) {
  // Never resolve a project or disclose its existence before the trusted grant.
  require(id(principal) && authorizedProjects instanceof Set &&
    authorizedProjects.has(projectId), 'NOT_AUTHORIZED');
  require(id(projectId) && positive(revision) && typeof sha256 === 'string' &&
    /^[a-f0-9]{64}$/.test(sha256), 'INVALID_SOURCE_PIN');
  const pin = { id: projectId, revision, sha256 };
  const source = await resolveSource({ principal, projectId, revision });
  require(source?.principal === principal, 'NOT_AUTHORIZED');
  require(source.bytes instanceof Uint8Array, 'SOURCE_UNAVAILABLE');
  require(await hash(source.bytes) === sha256, 'STALE_SOURCE');
  let pp;
  try { pp = JSON.parse(decoder.decode(source.bytes)); } catch { throw new GraphError('INVALID_SOURCE'); }
  if (pp?.format === 'plotpickle-explicit-project-export' && pp.version === 1) pp = pp.project;
  require(pp?.format === '2.0-foundation', 'INVALID_SOURCE');
  require(pp?.id === projectId && pp.revision === revision, 'STALE_SOURCE');
  const rows = pp.sourceEvidence?.screenplay?.passages;
  require(rows == null || Array.isArray(rows), 'INVALID_PASSAGES');

  const passages = new Map(), scenes = new Map(), numbers = new Map();
  const cues = new Map(), appearances = new Map();
  let unplaced = 0;
  for (const row of rows ?? []) {
    require(id(row?.id) && typeof row.text === 'string' && !passages.has(row.id), 'INVALID_PASSAGES');
    const placed = id(row.sceneId) && positive(row.sceneNumber);
    require(placed || (row.sceneId == null && [null, undefined, 0].includes(row.sceneNumber)), 'INVALID_SCENE');
    passages.set(row.id, placed ? row : null);
    if (!placed) { unplaced++; continue; }
    const sid = await key('scene', projectId, row.sceneId);
    require((scenes.get(sid)?.sceneNumber ?? row.sceneNumber) === row.sceneNumber &&
      (numbers.get(row.sceneNumber) ?? sid) === sid, 'AMBIGUOUS_SCENE');
    numbers.set(row.sceneNumber, sid);
    const scene = scenes.get(sid) ?? { id:sid, type:'scene', sceneId:row.sceneId, sceneNumber:row.sceneNumber, passageIds:[] };
    scene.passageIds.push(row.id);
    scenes.set(sid, scene);
    if (row.type !== 'character' || !normalize(row.text)) continue;
    // Exact cue identity; no automatic merging of aliases or distinct people.
    const label = normalize(row.text);
    const cid = await key('character-cue', projectId, label);
    cues.set(cid, { id:cid, type:'character', basis:'screenplay-cue', label, identity:'unconfirmed' });
    const eid = await key('appears-in', cid, sid);
    const link = appearances.get(eid) ?? { id:eid, type:'appears-in', from:cid, to:sid,
      status:'observed', scope:'character-cue-only', sceneId:row.sceneId, passageIds:[] };
    link.passageIds.push(row.id);
    appearances.set(eid, link);
  }

  const threads = new Map(), links = [...appearances.values()], seen = new Set();
  if (annotations != null) {
    require(samePin(annotations.source, pin), 'STALE_ANNOTATIONS');
    require(Array.isArray(annotations.threads) && Array.isArray(annotations.links), 'INVALID_ANNOTATION');
    for (const row of annotations.threads) {
      require(id(row?.id) && id(row?.label) && !threads.has(row.id), 'INVALID_ANNOTATION');
      threads.set(row.id, { id:await key('thread', projectId, row.id), type:'thread', label:row.label, status:'draft' });
    }
    for (const row of annotations.links) {
      const annotationId = rowId(row?.id);
      require(!seen.has(annotationId), 'INVALID_ANNOTATION');
      seen.add(annotationId);
      const sid = await key('scene', projectId, rowId(row.sceneId));
      require(scenes.has(sid) && Array.isArray(row.passageIds) && row.passageIds.length > 0 &&
        new Set(row.passageIds).size === row.passageIds.length &&
        row.passageIds.every(p => passages.get(p)?.sceneId === row.sceneId && prose.has(passages.get(p)?.type)),
      'UNBOUND_EVIDENCE');
      const evidence = [...row.passageIds].sort();
      const threadLink = sceneLink.has(row.type) || row.type === 'thread-involvement';
      const from = threadLink ? threads.get(row.from)?.id : cues.get(row.from)?.id;
      const to = sceneLink.has(row.type) ? sid : cues.get(row.to)?.id;
      require(from && to && from !== to && (threadLink || relationship.has(row.type)),
        'INVALID_ANNOTATION');
      // A review must be bound to the exact revision and claim, not a caller-supplied flag.
      const reviewKey = await key('review', principal, projectId, revision, sha256, annotationId,
        row.type, from, to, row.sceneId, evidence, threads.get(row.from)?.label ?? null);
      const hasNonSpeechEvidence = evidence.some(p => passages.get(p)?.type === 'action');
      const isClaim = row.type === 'accusation' || !hasNonSpeechEvidence;
      links.push({ id:await key('annotation', projectId, annotationId), type:row.type, from, to,
        sceneId:row.sceneId, passageIds:evidence, reviewKey,
        status:isClaim ? 'reported-claim' : verifiedReviews.has(reviewKey) ? 'creator-confirmed' : 'inferred' });
    }
  }
  for (const thread of threads.values()) {
    const payoff = links.filter(link => link.from === thread.id && link.type === 'payoff');
    thread.payoff = payoff.some(l => l.status === 'creator-confirmed') ? 'confirmed' :
      payoff.some(l => l.status === 'inferred') ? 'candidate' : 'not-evidenced-in-this-revision';
  }
  return { schema:'plotpickle.story-knowledge-graph.preview.v1', source:pin, mode:'read-only',
    state:scenes.size ? 'source-bound' : 'unknown',
    unplacedPassages:unplaced, identityResolution:'exact-cues-only',
    nodes:[...scenes.values(), ...cues.values(), ...threads.values()].sort(order),
    links:links.sort(order).map(l => ({ ...l, source:pin })) };
}

// Lookups never use an earlier graph as evidence for a different source pin.
export function lookupStoryGraph(graph, pin, { type, label }) {
  require(samePin(graph?.source, pin), 'STALE_GRAPH');
  require(['thread', 'character'].includes(type) && id(label), 'INVALID_QUERY');
  const matches = graph.nodes.filter(n => n.type === type &&
    normalize(n.label).toLowerCase() === normalize(label).toLowerCase());
  if (matches.length !== 1) return {
    status: matches.length ? 'ambiguous' : 'unknown', source: graph.source, matches
  };
  const [match] = matches;
  const links = graph.links.filter(l => l.from === match.id || l.to === match.id);
  const sceneById = new Map(graph.nodes.filter(n => n.type === 'scene').map(n => [n.sceneId,n]));
  const nodeById = new Map(graph.nodes.map(n => [n.id,n]));
  const related = links.filter(l => l.type === 'thread-involvement' || relationship.has(l.type))
    .map(l => ({ node:nodeById.get(l.from === match.id ? l.to : l.from), linkId:l.id, status:l.status }));
  return { status:links.length ? 'evidenced' : 'unknown', source:graph.source, match, related,
    scenes:[...new Set(links.map(l => l.sceneId))].map(s => sceneById.get(s))
      .sort((a,b) => a.sceneNumber - b.sceneNumber)
      .map(s => ({ sceneId:s.sceneId, sceneNumber:s.sceneNumber })),
    links };
}
