/** Pure image-content geometry, in CSS pixels. The guide is clipped to the actual preview box. */
export function compositionImageBounds(boxW,boxH,naturalW,naturalH,fit='contain'){
 if(![boxW,boxH,naturalW,naturalH].every(v=>Number.isFinite(v)&&v>0))return null;
 if(fit==='fill')return {x:0,y:0,width:boxW,height:boxH};
 const ratio=fit==='cover'?Math.max(boxW/naturalW,boxH/naturalH):fit==='none'?1:fit==='scale-down'?Math.min(1,boxW/naturalW,boxH/naturalH):Math.min(boxW/naturalW,boxH/naturalH);
 const width=naturalW*ratio,height=naturalH*ratio;
 return {x:(boxW-width)/2,y:(boxH-height)/2,width,height};
}
/** Coordinates normalized to actual, decoded image, not viewport. Guides are suggestions, not content analysis. */
export function compositionPaths(mode){
 if(mode==='thirds')return 'M .333333 0 V 1 M .666667 0 V 1 M 0 .333333 H 1 M 0 .666667 H 1 M .485 .5 H .515 M .5 .485 V .515';
 if(mode==='perspective')return 'M 0 0 L .5 .5 M 1 0 L .5 .5 M 0 1 L .5 .5 M 1 1 L .5 .5 M 0 .5 H 1 M .485 .5 H .515 M .5 .485 V .515';
 return '';
}
/** Browser-only view state; no host, storage, media generation, markings, project edits or network interfaces. */
export function createCompositionGuide(bounds,paths){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let key='',src='',mode='off',dispose=()=>{};
 function clear(){dispose();dispose=()=>{};key='';src='';mode='off';}
 function frame(nextSrc,shot,identity){
  const nextKey=String(identity??'');
  nextSrc=typeof nextSrc==='string'?nextSrc:'';
  if(nextKey!==key||nextSrc!==src){mode='off';key=nextKey;src=nextSrc;}
  if(!src)mode='off';
  const image=src?'<div class="pp-composition-stage"><img class="shot-preview" src="'+esc(src)+'" alt="Selected shot '+esc(shot)+' review thumbnail"><div class="pp-composition-clip" aria-hidden="true"><svg hidden focusable="false" aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none"><path class="pp-composition-outline" vector-effect="non-scaling-stroke" fill="none"/><path class="pp-composition-line" vector-effect="non-scaling-stroke" fill="none"/></svg></div></div>':'';
  return '<div data-pp-composition>'+image+'<div class="pp-composition-controls"><label for="ppCompositionMode">Composition guides</label><select id="ppCompositionMode" aria-describedby="ppCompositionDescription" disabled><option value="off">Off</option><option value="thirds">Center / thirds</option><option value="perspective">One-point perspective</option></select><button type="button" data-pp-composition-reset disabled>Reset to Off</button></div><p id="ppCompositionDescription" class="dim">Preview only. Center / thirds marks thirds and the center; one-point shows a sample horizon and diagonal convergence. The guide does not detect an actual vanishing point, grade the framing, change the image or affect Save, Lock or export.</p><p class="dim" role="status" data-pp-composition-status>'+(src?'Waiting for decoded review thumbnail.':'Image unavailable — guides disabled.')+'</p></div>';
 }
 function mount(root,view){
  dispose();dispose=()=>{};
  if(view!=='Storyboard'){clear();return;}
  const card=root?.querySelector('[data-pp-composition]');
  if(!card){clear();return;}
  const img=card.querySelector('img.shot-preview'),svg=card.querySelector('svg'),clip=card.querySelector('.pp-composition-clip'),choice=card.querySelector('#ppCompositionMode'),reset=card.querySelector('[data-pp-composition-reset]'),status=card.querySelector('[data-pp-composition-status]');
  if(!img||!svg||!clip)return;
  const pathEls=Array.from(svg.querySelectorAll('path'));
  let observer=null,active=true;
  function paint(){
   if(!active||!card.isConnected)return;
   const b=img.complete?bounds(img.getBoundingClientRect().width,img.getBoundingClientRect().height,img.naturalWidth,img.naturalHeight,getComputedStyle(img).objectFit):null;
   choice.disabled=reset.disabled=!b;
   if(!b){svg.setAttribute('hidden','');svg.style.display='none';if(img.complete&&!(img.naturalWidth>0)){mode='off';choice.value='off';}status.textContent='Image unavailable or waiting for decode — guides disabled.';return;}
   choice.value=mode;
   const p=paths(mode);
   if(!p){svg.setAttribute('hidden','');svg.style.display='none';status.textContent='Off — unannotated review thumbnail.';return;}
   svg.style.left=b.x+'px';svg.style.top=b.y+'px';svg.style.width=b.width+'px';svg.style.height=b.height+'px';
   for(const el of pathEls)el.setAttribute('d',p);
   svg.removeAttribute('hidden');svg.style.display='block';
   status.textContent=mode==='thirds'?'Center / thirds — optional preview geometry.':'One-point perspective — illustrative center convergence, not detected scene geometry.';
  }
  function select(){mode=['off','thirds','perspective'].includes(choice.value)?choice.value:'off';paint();}
  function off(){mode='off';paint();}
  choice.addEventListener('change',select);reset.addEventListener('click',off);img.addEventListener('load',paint);img.addEventListener('error',paint);
  if(typeof ResizeObserver==='function'){observer=new ResizeObserver(paint);observer.observe(img);}
  window.addEventListener('resize',paint);paint();
  dispose=()=>{active=false;observer?.disconnect();window.removeEventListener('resize',paint);choice.removeEventListener('change',select);reset.removeEventListener('click',off);img.removeEventListener('load',paint);img.removeEventListener('error',paint);};
 }
 return {frame,mount,clear};
}
export const compositionGuideStyles='.pp-composition-stage{position:relative;overflow:hidden;border-radius:8px}.pp-composition-stage .shot-preview{display:block;width:100%;object-position:center}.pp-composition-clip{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit}.pp-composition-clip svg{position:absolute;overflow:hidden;pointer-events:none}.pp-composition-clip svg[hidden]{display:none!important}.pp-composition-outline{stroke:#111;stroke-width:2.8px}.pp-composition-line{stroke:#fff;stroke-width:1px}.pp-composition-controls{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px}.pp-composition-controls label{font-weight:600}.pp-composition-controls select,.pp-composition-controls button{min-height:44px;min-width:0;max-width:100%}.pp-composition-controls :focus-visible{outline:2px solid currentColor;outline-offset:3px}@media(max-width:520px){.pp-composition-controls{align-items:stretch}.pp-composition-controls label{width:100%}.pp-composition-controls select,.pp-composition-controls button{flex:1 1 150px}}@media(forced-colors:active){.pp-composition-line{stroke:HighlightText}.pp-composition-outline{stroke:CanvasText}}';
/** Inject only the exact selected-image card, existing render hook, and main navigation reset. */
export function augmentCompositionGuides(html){
 const one=(from,to)=>{if(html.split(from).length!==2)throw Error('Composition guide anchor changed: '+from.slice(0,80));html=html.replace(from,()=>to);};
 const image=`(s?'<img class="shot-preview" src="'+Te(s.thumbnail)+'" alt="Selected shot '+xt(n.shot)+' review thumbnail">':"")`;
 one(image,`__ppComposition.frame(s?.thumbnail,xt(n.shot),JSON.stringify([e.pin.projectId,e.pin.ppfSha256,e.pin.sourceRevision,e.pin.studioRevision,t.block,t.miniBlock,n.shot,n.sha256]))`);
 one('__ppWorkflow.mount(J,e,ne,G);return','__ppComposition.mount(F("#workSurface"),ne);__ppWorkflow.mount(J,e,ne,G);return');
 one('Ir(),SP()','__ppComposition.clear(),Ir(),SP()');
 const inject='const __ppComposition=('+createCompositionGuide.toString()+')(('+compositionImageBounds.toString()+'),('+compositionPaths.toString()+'));';
 one('nc("Home");if(window.parent',inject+'nc("Home");if(window.parent');
 one('</head>','<style id="pp-composition-style">'+compositionGuideStyles+'</style></head>');
 return html;
}
