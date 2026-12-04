import { GraphError, lookupStoryGraph, readStoryGraph } from './story-knowledge-graph.mjs';

export const STORY_GRAPH_TOOL = {
  name:'studio_read_story_graph',
  title:'Story Knowledge Graph',
  description:'Read one character cue or plot thread from the signed-in active Studio snapshot. Use the exact project ID, source revision and PPF SHA-256 from Studio. Read-only; no project switch or approval.',
  inputSchema:{
    type:'object', additionalProperties:false,
    properties:{
      projectId:{type:'string',minLength:1,maxLength:256},
      sourceRevision:{type:'integer',minimum:1},
      ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},
      type:{type:'string',enum:['character','thread']},
      label:{type:'string',minLength:1,maxLength:256}
    }, required:['projectId','sourceRevision','ppfSha256','type','label']
  },
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}
};
const argsKeys=Object.keys(STORY_GRAPH_TOOL.inputSchema.properties);
const unavailable=()=>new GraphError('NO_AUTHORIZED_ACTIVE_SOURCE');

export async function readStudioStoryGraph(request,args,{loadActive,loadDraftAnnotations}) {
  // The caller is the Sites-authenticated Studio worker, not a public Node listener.
  const principal=request.headers.get('oai-authenticated-user-id');
  if(!principal) throw new GraphError('SIGN_IN_REQUIRED');
  if(!args || typeof args!=='object' || Array.isArray(args) ||
    Object.keys(args).length!==argsKeys.length || argsKeys.some(k=>!Object.hasOwn(args,k)) ||
    typeof args.projectId!=='string' || !args.projectId || args.projectId.length>256 ||
    !Number.isSafeInteger(args.sourceRevision) || args.sourceRevision<1 ||
    typeof args.ppfSha256!=='string' || !/^[a-f0-9]{64}$/.test(args.ppfSha256) ||
    !['character','thread'].includes(args.type) || typeof args.label!=='string' ||
    !args.label.trim() || args.label.length>256) throw new GraphError('INVALID_QUERY');

  // Only read the authenticated account's own active state. Tool arguments never
  // select storage keys, supply annotations, grant approvals, or change projects.
  const state=await loadActive(request);
  if(state?.project?.id!==args.projectId || typeof state.sourceDocument!=='string') throw unavailable();
  if(state.project.sourceRevision!==args.sourceRevision || state.project.ppfSha256!==args.ppfSha256)
    throw new GraphError('STALE_SOURCE');
  const bytes=new TextEncoder().encode(state.sourceDocument);
  if(bytes.byteLength>8*1024*1024) throw new GraphError('SOURCE_TOO_LARGE');
  const source={id:args.projectId,revision:args.sourceRevision,sha256:args.ppfSha256};
  const graph=await readStoryGraph({
    projectId:args.projectId, revision:args.sourceRevision, sha256:args.ppfSha256,
    annotations:loadDraftAnnotations ? await loadDraftAnnotations(request, source) : undefined
  },{
    principal, authorizedProjects:new Set([state.project.id]),
    resolveSource:async()=>({principal,bytes})
  });
  const result=lookupStoryGraph(graph,source,{type:args.type,label:args.label.trim()});
  const {links=[],scenes=[],related=[],...summary}=result;
  return {...summary,links:links.slice(0,100).map(({reviewKey,...link})=>link),
    scenes:scenes.slice(0,100),related:related.slice(0,100),
    totals:{scenes:scenes.length,links:links.length,related:related.length},
    truncated:Math.max(scenes.length,links.length,related.length)>100,
    evidenceScope:'Source passage references, not semantic proof', projectMutated:false};
}
