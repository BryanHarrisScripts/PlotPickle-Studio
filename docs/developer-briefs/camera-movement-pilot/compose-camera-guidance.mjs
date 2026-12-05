// Development-only read-side composition. Never calls a service or alters the graph.
const sha = /^[0-9a-f]{64}$/;
const sameSource = (a,b) => a?.id === b.id && a?.revision === b.revision && a?.sha256 === b.sha256;
const safeText = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 400;
const checkpoints = ['opening', 'midpoint', 'closing'];
export const lesson = 'skills/plotpickle-cinematographer/references/plan-the-move.md';

export function composeCameraGuidance({source, graph, shot, plan}) {
  if (!safeText(source?.id) || !Number.isSafeInteger(source.revision) || source.revision < 1 ||
      typeof source.sha256 !== 'string' || !sha.test(source.sha256)) throw new Error('INVALID_SOURCE');
  if (!graph?.source || !sameSource(graph.source,source)) throw new Error('STALE_GRAPH');
  if (!shot?.source || !sameSource(shot.source,source)) throw new Error('STALE_SHOT');
  if (!safeText(shot.id) || !safeText(shot.sceneId) || !safeText(shot.passageId)) throw new Error('INVALID_SHOT');
  const linked = graph.status === 'evidenced' && Array.isArray(graph.links) &&
    graph.links.some(x => x.sceneId === shot.sceneId && Array.isArray(x.passageIds) && x.passageIds.includes(shot.passageId));
  if (!linked) return {status:'unbound-evidence', lesson, projectMutated:false};

  if (!safeText(plan?.intent) || !Array.isArray(plan.checkpoints) || plan.checkpoints.length !== 3 ||
    plan.checkpoints.some((p,i) => p?.at !== checkpoints[i] || !safeText(p.viewerKnows) ||
      !safeText(p.characterKnows) || !['on-plan','off-plan','not-observable'].includes(p.verdict) ||
      (p.verdict === 'not-observable' ? p.observation != null : !safeText(p.observation)))) {
    throw new Error('INVALID_PLAN');
  }
  return {status:'proposal', lesson, projectMutated:false,
    source: {id:source.id, revision:source.revision, sha256:source.sha256},
    evidence: {sceneId:shot.sceneId, passageId:shot.passageId, shotId:shot.id},
    intendedAudienceEffect: {status:'hypothesis', text:plan.intent},
    checkpoints: plan.checkpoints.map(({at,viewerKnows,characterKnows,verdict,observation}) =>
      ({at,viewerKnows,characterKnows,verdict,observation:observation ?? null})),
    approval:'not-assessed'};
}
