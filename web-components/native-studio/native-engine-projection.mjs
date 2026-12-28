import {verifyWorkingCopyRecord} from './first-image-draft.mjs';
// Project the original Studio state and exact portable PPF in memory.
// No secondary database or guessed screenplay/asset records.
const hash=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const string=x=>typeof x==='string'?x:'';
const lanes=['video','dialogue','action','foley','ambience','music'];
export async function projectNativeWorkspace(state,expected,verifiedWorkingCopies=new Set()) {
 if(!state?.project||typeof state.sourceDocument!=='string'||state.sourceDocument.length>2e6||!expected?.projectId||state.project.id!==expected.projectId||state.project.ppfSha256!==expected.ppfSha256||state.project.sourceRevision!==expected.sourceRevision||await hash(state.sourceDocument)!==expected.ppfSha256)throw Error('Exact original engine source required');
 const p=JSON.parse(state.sourceDocument);
 if(p.id!==expected.projectId||p.revision!==expected.sourceRevision||p.title!==state.project.title)throw Error('Original source identity differs');
 const script=p.sourceEvidence?.screenplay??{}, seen=new Set(),pages=[],unpagedPassages=[];
 for(const x of script.passages??[]){
  // Page extracts and explicitly unpaged passages are kept separately;
  // never invent page numbers or assign a passage to another scope.
  if(typeof x.id!=='string'||typeof x.text!=='string')continue;
  if(seen.has(x.id))throw Error('Duplicate source passage identifier');
  seen.add(x.id);
  const block=integer(x.blockNumber,1,24)?x.blockNumber:null,mini=block!==null&&integer(x.miniBlockNumber,1,4)?x.miniBlockNumber:null;
  if(integer(x.page,0,500))pages.push({id:x.id,page:x.page,text:x.text,block,mini});else unpagedPassages.push({id:x.id,text:x.text,type:string(x.type),block,mini});
 }
 const sourceBlocks=p.structure?.blocks??[];
 const blocks=Array.from({length:24},(_,i)=>{
  const number=i+1,matches=sourceBlocks.filter(x=>x.number===number);
  if(matches.length>1)throw Error('Duplicate source block');
  const b=matches[0],minis=Array.from({length:4},(_,j)=>{
   const number=j+1,matches=(b?.miniBlocks??[]).filter(x=>x.number===number);
   if(matches.length>1)throw Error('Duplicate source mini-block');
   const m=matches[0];return {number,sourcePresent:!!m,title:string(m?.title),note:string(m?.note),globalNumber:i*4+number};
  });
  return {number,sourcePresent:!!b,act:Math.ceil(number/6),sequence:Math.ceil(number/2),title:string(b?.title),note:string(b?.note),minis};
 });
 const shots=[],shotSeen=new Set();
 for(const x of state.shots??[]){
  const a=x.address;if(!integer(a?.block,1,24)||!integer(a?.miniBlock,1,4)||!integer(a?.shot,1,25)||!(/^[a-f0-9]{64}$/.test(x.sha256)) )throw Error('Invalid engine shot address or hash');
  const index=(a.block-1)*100+(a.miniBlock-1)*25+a.shot;
  if(shotSeen.has(index))throw Error('Duplicate original engine shot address');
  shotSeen.add(index);
  const orig=p.assetRegistry?.assets?.find(v=>v.id===x.assetId)?.variations?.find(v=>v.id===x.variationId);
  const working=x.origin==='studio-working-copy';
  if(working){verifyWorkingCopyRecord(state,x,p);if(!verifiedWorkingCopies.has(x.workingCopyId))throw Error('Working-copy original bytes not independently verified');}
  else if(!orig||orig.contentHash!=='sha256:'+x.sha256)throw Error('Shot did not match the raw source asset identity');
  shots.push({index,engineShot:x.shot,block:a.block,mini:a.miniBlock,shot:a.shot,label:string(x.label),sha256:x.sha256,width:x.width,height:x.height,origin:working?'studio-working-copy':'native-ppf',bytes:x.mediaVerified===true?x.bytes:orig?.bytes??0,passageIds:(x.passageIds??[]).filter(id=>seen.has(id)),prompt:string(x.prompt),beatStatus:working?'Studio working-copy image; native PPF asset not registered':'Read exact Studio beat for this shot',savedMarker:x.ppfSaved===true,verifiedNativeSave:x.nativePpfSaveVerified===true,verifiedNativeLock:x.nativePpfLockVerified===true,verifiedHumanApproval:x.humanApprovalVerified===true,storageVerified:x.mediaVerified===true});
 }
 const foundation={premise:string(p.foundations?.brief?.content),theme:'',world:string(p.world?.brief?.content),treatment:''};
 const timeline=state.timeline;
 if(timeline?.fps!==24||!lanes.every(l=>Array.isArray(timeline.tracks?.[l])))throw Error('Original six-track timeline unavailable');
 const audio=(state.audioAssets??[]).filter(a=>a.projectId===p.id&&a.ppfSha256===expected.ppfSha256&&a.mediaVerified===true&&shots.some(x=>x.engineShot===a.shot)).map(a=>{const shot=shots.find(x=>x.engineShot===a.shot);return {id:a.id,label:string(a.label),mime:a.mime,sha256:a.sha256,bytes:a.bytes,sampleRate:a.sampleRate,samples:a.samples,channels:a.channels,block:shot.block,mini:shot.mini,shot:shot.shot,engineShot:shot.engineShot,durationSeconds:a.durationSeconds};});
 const clips=Object.fromEntries(lanes.map(l=>[l,timeline.tracks[l].map(c=>({id:c.id,label:string(c.label),audioAssetId:c.audioAssetId??null,sha256:c.sha256??null,engineShot:c.sourceShot?.shot??null,startFrame:c.startFrame,durationFrames:c.durationFrames,sourceInFrame:c.sourceInFrame??0,gainDb:c.gainDb??0,muted:c.muted===true,reviewRequired:c.reviewRequired===true}))]));
 const counts={mappedShots:shots.filter(x=>x.origin==='native-ppf').length,workingCopyShots:shots.filter(x=>x.origin==='studio-working-copy').length,distinctImageHashes:new Set(shots.map(x=>x.sha256)).size,registeredMotion:(state.assets??[]).length,registeredAudio:(state.audioAssets??[]).length,approvedReferences:(state.referenceAssets??[]).length,registeredAssets:(p.assetRegistry?.assets??[]).length,verifiedNativeLocks:shots.filter(x=>x.verifiedNativeLock).length,verifiedHumanApprovals:shots.filter(x=>x.verifiedHumanApproval).length};
 return {source:{projectId:p.id,title:p.title,sourceRevision:p.revision,ppfSha256:expected.ppfSha256,studioRevision:state.revision,screenplayVersion:string(script.version),numberedPages:integer(script.numberedPages,0,500)?script.numberedPages:0,sourceUpdatedAt:string(p.updatedAt)},blocks,pages,unpagedPassages,shots,foundation,counts,audio,clips,timeline:{fps:timeline.fps,totalFrames:timeline.totalFrames,revision:timeline.revision,renderStatus:string(timeline.renderStatus),attachedRender:timeline.render&&timeline.renderStatus==='current'?{sha256:timeline.render.sha256,frames:timeline.render.frames,fps:timeline.render.fps,timelineRevision:timeline.render.timelineRevision,approval:timeline.render.approval}:null,tracks:Object.fromEntries(lanes.map(l=>[l,timeline.tracks[l].length]))}};
}
// QA's separate source copy may lack supplied media and production saved cut
// history. Preserve independently copied production metadata/media as such;
// verify the raw source projection before replacing the text/structure fields.
export function applyVerifiedSourceProjection(snapshot,workspace){
 if(!snapshot?.pin||!workspace?.source||snapshot.pin.projectId!==workspace.source.projectId||snapshot.pin.ppfSha256!==workspace.source.ppfSha256||snapshot.pin.sourceRevision!==workspace.source.sourceRevision)throw Error('QA snapshot and engine source differ');
 const checks=Object.fromEntries(workspace.pages.map(p=>[p.id,p]));
 if(snapshot.pages.length!==workspace.pages.length||snapshot.pages.some(p=>!checks[p.id]||['id','page','text','block','mini'].some(k=>p[k]!==checks[p.id][k])))throw Error('Source extracts differ from original engine copy');
 const shots=new Map(workspace.shots.map(s=>[s.index,s]));
 if(snapshot.shots.length!==shots.size||snapshot.shots.some(s=>shots.get(s.index)?.sha256!==s.sha256))throw Error('Source shot mappings differ');
 return {...snapshot,pages:workspace.pages,unpagedPassages:workspace.unpagedPassages??[],blocks:workspace.blocks,foundation:{...snapshot.foundation,premise:workspace.foundation.premise,world:workspace.foundation.world}};
}
