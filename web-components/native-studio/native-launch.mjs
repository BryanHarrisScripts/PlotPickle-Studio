// All legacy Studio entry commands converge on one native workspace. The
// public marketing website is deliberately not a Studio entry command.
const routes={
 home:{page:'Home'},learn:{page:'Learn'},reel:{page:'Elara',intent:'REEL'},once:{page:'Elara',intent:'ONCE'},
 services:{page:'Plugins'},records:{page:'Records'},storyboard:{page:'Storyboard',view:'Story'},
 map:{page:'Storyboard',view:'Structure'},grid:{page:'Storyboard',view:'Storyboard'},editor:{page:'Storyboard',view:'Editor'}
};
export function nativeLaunch(name,args={}){
 if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Invalid native launch');
 let surface;
 if(name==='open_studio_surface'){
  if(Object.keys(args).some(x=>x!=='surface'))throw Error('Unexpected native launch argument');
  surface=args.surface??'home';if(surface==='editor')throw Error('Use the existing review/editor entry tool');
 }else if(['open_chat_home','open_studio_home','open_studio_review_editor','open_storyboard_workspace'].includes(name)){
  if(Object.keys(args).length)throw Error('Unexpected native launch argument');
  surface=name==='open_studio_review_editor'?'editor':name==='open_storyboard_workspace'?'grid':'home';
 }else throw Error('Unknown Studio entry command');
 if(!Object.hasOwn(routes,surface))throw Error('Unknown Studio surface');
 return {integrationMode:'production',releaseTarget:'3.0.0',surface,...routes[surface]};
}
export function safeNativeRoute(value){
 if(value?.integrationMode!=='production'||value.releaseTarget!=='3.0.0'||!Object.hasOwn(routes,value.surface))return null;
 const x=routes[value.surface];return value.page===x.page&&value.view===x.view&&value.intent===x.intent?x:null;
}
