// All legacy Studio entry commands converge on one native workspace. The
// public marketing website is deliberately not a Studio entry command.
const routes={
 home:{page:'Home'},learn:{page:'Learn'},reel:{page:'Elara',intent:'REEL'},once:{page:'Elara',intent:'ONCE'},
 services:{page:'Plugins'},records:{page:'Records'},storyboard:{page:'Storyboard',view:'StoryMap'},
 map:{page:'Storyboard',view:'StoryMap'},grid:{page:'Storyboard',view:'Storyboard'},editor:{page:'Storyboard',view:'Editor'}
};
// Only facts already supplied by the writer in the current conversation.
// These fields are display hints, never source identity, authority or storage.
export function conversationHint(hint) {
 if (!hint || typeof hint !== 'object' || Array.isArray(hint) ||
     Object.keys(hint).some(k=>!['title','lastDecision','next'].includes(k))) return null;
 const out={};
 for (const [k,max] of [['title',140],['lastDecision',300],['next',200]]) {
  if (k!=='title' && hint[k]===undefined) continue;
  const v=hint[k];
  if (typeof v!=='string' || !v.trim() || v.length>max || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)) return null;
  out[k]=v.trim();
 }
 return out;
}
export function nativeLaunch(name,args={}){
 if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Invalid native launch');
 let surface;
 if(name==='open_studio_surface'){
  if(Object.keys(args).some(x=>x!=='surface'&&x!=='resume'))throw Error('Unexpected native launch argument');
  surface=args.surface??'home';if(surface==='editor')throw Error('Use the existing review/editor entry tool');
 }else if(['open_chat_home','open_studio_home','open_studio_review_editor','open_storyboard_workspace'].includes(name)){
  if(Object.keys(args).length)throw Error('Unexpected native launch argument');
  surface=name==='open_studio_review_editor'?'editor':name==='open_storyboard_workspace'?'grid':'home';
 }else throw Error('Unknown Studio entry command');
 if(typeof surface!=='string'||!Object.hasOwn(routes,surface))throw Error('Unknown Studio surface');
 const resume=surface==='reel' && conversationHint(args.resume);
 if(Object.hasOwn(args,'resume')&&!resume)throw Error('Use only a title and short conversation notes with REEL');
 return {...(resume?{resume}:{}),integrationMode:'production',releaseTarget:'3.1.56',surface,...routes[surface]};
}
export function safeNativeRoute(value){
 if(value?.integrationMode!=='production'||value.releaseTarget!=='3.1.56'||!Object.hasOwn(routes,value.surface))return null;
 const x=routes[value.surface];return value.page===x.page&&value.view===x.view&&value.intent===x.intent?x:null;
}
