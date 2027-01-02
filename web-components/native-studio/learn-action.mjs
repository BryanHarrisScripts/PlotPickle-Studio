import graph from './knowledge-data.mjs';
import {selectKnowledge} from './knowledge-retrieval.mjs';
import {projectNativeWorkspace} from './native-engine-projection.mjs';

const stages=['Design','Develop','Make','Edit','Share'];
const address={projectId:{type:'string'},sourceRevision:{type:'integer'},expectedRevision:{type:'integer'},
 ppfSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},block:{type:'integer',minimum:1,maximum:24},
 miniBlock:{type:['integer','null'],minimum:1,maximum:4},confirmed:{const:true,type:'boolean'}};
export const knowledgeTool={
 name:'studio_learn_in_action',title:'Learn in Action',
 description:'Find relevant published craft lessons, practices and study evidence for Elara, including the optional behavioral-design and learning-method reference when relevant. Use a short craft question. The optional reference ID corresponds to the bundled plotpickle-creative/references/behavioral-design-storytelling-reference.md; read the relevant section before applying. The optional editorial attention reference corresponds to plotpickle-creative/references/editorial-attention-reference.md; use it only for a relevant editorial decision, not a retention checklist. The optional action-line cinematic-decision reference is bundled at plotpickle-creative/references/action-lines-to-cinematic-decisions.md; use relevant source evidence before proposing creative choices. The optional opening-title and musical-identity reference is bundled at plotpickle-creative/references/opening-titles-and-musical-identity.md; read the relevant section only for the title decision, not as audio generation or existing title approval. Only include a story address when the creator explicitly requests that exact scope. Retrieval alone does not establish use.',
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
 inputSchema:{type:'object',additionalProperties:false,required:['query','stage'],properties:{
  query:{type:'string',minLength:1,maxLength:600},stage:{enum:stages,type:'string'},
  scope:{type:'object',additionalProperties:false,required:Object.keys(address),properties:address}}}
};
export async function learnAction(args,callOriginal){
 const {query,stage,scope}=args;
 if(!stages.includes(stage)||Object.keys(args).some(k=>!['query','stage','scope'].includes(k)))throw Error('Invalid request');
 const result=selectKnowledge(graph,{query,stage,limit:2});
 delete result.query;
 if(scope===undefined)return result;
 const fail=()=>{throw Error('Reopen the selected story and confirm the current block.')};
 if(!scope||scope.confirmed!==true||Object.keys(scope).length!==Object.keys(address).length||
    !Object.keys(address).every(k=>Object.hasOwn(scope,k)))fail();
 const {block,miniBlock,expectedRevision,projectId,ppfSha256,sourceRevision}=scope;
 if(!Number.isSafeInteger(expectedRevision)||!Number.isSafeInteger(sourceRevision)||!Number.isInteger(block)||block<1||block>24||
   !(miniBlock===null||Number.isInteger(miniBlock)&&miniBlock>=1&&miniBlock<=4))fail();
 try{
  const current=await callOriginal('studio_get_state');
  if(current.revision!==expectedRevision)fail();
  const w=await projectNativeWorkspace(current,scope);
  const passages=[...w.pages,...w.unpagedPassages].filter(p=>p.block===block&&(miniBlock===null||p.mini===miniBlock));
  if(!passages.length)fail();
  result.context={projectId,ppfSha256,sourceRevision,expectedRevision,block,miniBlock,passageCount:passages.length};
 }catch{fail()}
 return result;
}
