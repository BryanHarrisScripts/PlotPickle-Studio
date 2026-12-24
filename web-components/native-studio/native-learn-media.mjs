import {CLIPS} from './approved-learn-media.mjs';
import {LEARN_FRAMES} from './approved-learn-frame-manifest.mjs';
import {FRAME_BASE64} from './approved-learn-frames.mjs';
export const learnClipTool={name:'studio_native_learn_clip',title:'Read published Hold or Cut lesson clip',description:'Return exact existing public silent lesson A or B, no project access or generation.',inputSchema:{type:'object',properties:{variant:{type:'string',enum:['a','b']},sheet:{type:'integer',minimum:0,maximum:14}},required:['variant'],additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}};
export function readLearnClip(args){
 if(!args||Object.keys(args).some(k=>!['variant','sheet'].includes(k))||!Object.hasOwn(CLIPS,args.variant))throw Error('Select lesson version A or B');
 if(Object.hasOwn(args,'sheet')){
  const m=LEARN_FRAMES[args.variant],i=args.sheet;
  if(!Number.isInteger(i)||i<0||i>=m.sheets.length)throw Error('Select a valid original-derived frame sheet');
  return {...m.sheets[i],variant:args.variant,sourceSha256:m.sourceSha256,base64:FRAME_BASE64[args.variant][i]};
 }
 return CLIPS[args.variant];
}
