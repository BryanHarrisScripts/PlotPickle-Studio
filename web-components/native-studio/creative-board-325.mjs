import {readDraftPpf} from './screenplay-source.mjs';
// In-memory projection from independently reopened accepted source; never the
// original intake or a second story store. Called only inside scoped handler.
export function projectCreativeBoard(binding,state){
 const p=binding.acceptedPin,doc=JSON.parse(state.sourceDocument),draft=readDraftPpf(doc),raw=doc.sourceEvidence.screenplay;
 if(draft.projectId!==p.projectId||draft.revision!==p.sourceRevision||state.sourceDocument!==binding.acceptedSourceText)throw Error('Accepted source projection differs');
 const ids=new Map(raw.passages.map(x=>[x.id,x]));if(ids.size!==raw.passages.length)throw Error('Duplicate source passage');
 const scenes=draft.scenes.map(g=>({id:g.passages[0].id,heading:g.passages[0].type==='heading'?g.label:null,rows:g.passages.map(x=>({id:x.id,type:x.type,text:x.text,page:Number.isInteger(ids.get(x.id)?.page)&&ids.get(x.id).page>=0&&ids.get(x.id).page<=500?ids.get(x.id).page:null,block:x.coordinate?.block??null})),blocks:[...new Set(g.passages.map(x=>x.coordinate?.block).filter(Boolean))],speakers:[...new Set(g.passages.filter(x=>x.type==='character').map(x=>x.text.trim()))]}));
 const blocks=Array.from({length:24},(_,i)=>{const n=i+1,records=(doc.structure?.blocks??[]).filter(x=>x.number===n);if(records.length>1)throw Error('Duplicate source block');const b=records[0];return {number:n,act:Math.ceil(n/6),sequence:Math.ceil(n/2),title:typeof b?.title==='string'?b.title:null,sceneIds:scenes.filter(x=>x.blocks.includes(n)).map(x=>x.id)};});
 const model={pin:p,scenes,blocks,numberedPages:Number.isInteger(raw.numberedPages)&&raw.numberedPages>0&&raw.numberedPages<=500?raw.numberedPages:null,speakers:[...new Set(scenes.flatMap(x=>x.speakers))],duration:null};
 if(new TextEncoder().encode(JSON.stringify(model)).length>600000)throw Error('Source board exceeds bounded review size; use existing manual screenplay.');return model;
}
