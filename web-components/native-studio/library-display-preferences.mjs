// Private, reversible Library display metadata. Never modifies original catalogue,
// project, registry, PPF, media, timeline, approval, or storage lifecycle records.
const groupKinds=['studio','source-reference'];
const locations=[null,'plotpickle','chatgpt'];
const visibilities=['visible','archived','hidden'];
const schema='plotpickle-library-display-v1';
const isObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,fields)=>isObject(v)&&Object.keys(v).sort().join(',')===[...fields].sort().join(',');
const validId=id=>typeof id==='string'&&id.trim()===id&&id.length>0&&id.length<=240&&!/[\u0000-\u001f\u007f]/.test(id);
const idKey=(kind,id)=>JSON.stringify([kind,id]);
const key=uid=>'studio-library-display/v1/'+encodeURIComponent(uid)+'/preferences.json';
const own=(entry)=>({
 kind:entry.kind,id:entry.id,alias:entry.alias,location:entry.location,visibility:entry.visibility
});
function normalize(entry){
 if(!exact(entry,['kind','id','alias','location','visibility'])||!groupKinds.includes(entry.kind)||!validId(entry.id)||
    typeof entry.alias!=='string'||entry.alias.length>120||/[\u0000-\u001f\u007f]/.test(entry.alias)||
    !locations.includes(entry.location)||!visibilities.includes(entry.visibility))throw Error('Invalid exact Library display preference');
 return {...own(entry),alias:entry.alias.trim()};
}
export function exactCatalogueIds(catalogue){
 if(!Array.isArray(catalogue?.projects)||!Array.isArray(catalogue?.availableStories))throw Error('Original account catalogue unavailable');
 const ids=new Set(),add=(kind,id)=>{if(validId(id))ids.add(idKey(kind,id))};
 for(const p of catalogue.projects)add('studio',p.catalogId);
 for(const row of catalogue.availableStories){
  if(row.entryType==='source-reference')add('source-reference',row.entryId);
  if(row.entryType==='studio'){
   for(const ref of row.sourceReferences??[])add('source-reference',ref.registryEntryId);
   add('source-reference',row.registryEntryId);
  }
 }
 return ids;
}
function validateRecord(record){
 if(!exact(record,['schema','revision','entries'])||record.schema!==schema||!Number.isSafeInteger(record.revision)||record.revision<0||!Array.isArray(record.entries)||record.entries.length>3000)throw Error('Private Library preferences need recovery; nothing changed');
 const entries=record.entries.map(normalize);
 if(new Set(entries.map(e=>idKey(e.kind,e.id))).size!==entries.length)throw Error('Duplicate display preference; nothing changed');
 return {schema,revision:record.revision,entries};
}
async function readRecord(bucket,uid){
 const obj=await bucket.get(key(uid));
 if(!obj)return {record:{schema,revision:0,entries:[]},etag:null};
 if(!obj.etag)throw Error('Display preference storage is unavailable; nothing changed');
 return {record:validateRecord(await obj.json()),etag:obj.etag};
}
const response=(record,ids)=>({preferenceRevision:record.revision,preferences:record.entries.filter(e=>ids.has(idKey(e.kind,e.id))),originalCatalogueModified:false,nativePpfModified:false,mediaModified:false});
const fields={
 kind:{type:'string',enum:groupKinds},id:{type:'string',minLength:1,maxLength:240},
 alias:{type:'string',maxLength:120},location:{enum:locations},
 visibility:{type:'string',enum:visibilities},expectedRevision:{type:'integer',minimum:0},confirmed:{type:'boolean',const:true}
};
export const libraryDisplayTools=[
 {name:'studio_native_read_library_preferences',title:'Read my private Library display preferences',description:'Read only the signed-in account’s display classifications and aliases for current exact catalogue or registry entries. No project, source or media changes.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}},
 {name:'studio_native_update_library_preference',title:'Save private Library display preference',description:'Explicitly change one exact entry’s display alias, location classification or visibility. Reversible display metadata only; never move, delete, archive, import or modify the original story or source. Changing the display classification does not change readiness.',inputSchema:{type:'object',properties:fields,required:Object.keys(fields),additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},_meta:{ui:{visibility:['app']}}}
];
export async function handleLibraryDisplay({name,args,uid,bucket,callOriginal}){
 if(!uid||!bucket)throw Error('Signed-in private Library storage required');
 const ids=exactCatalogueIds(await callOriginal('studio_list_projects'));
 if(name===libraryDisplayTools[0].name){
  if(!exact(args,[]))throw Error('Read preferences accepts no arguments');
  return response((await readRecord(bucket,uid)).record,ids);
 }
 if(name!==libraryDisplayTools[1].name||!exact(args,Object.keys(fields))||args.confirmed!==true||!Number.isSafeInteger(args.expectedRevision)||args.expectedRevision<0)throw Error('Explicit exact display preference and confirmation required');
 const {expectedRevision,confirmed,...raw}=args,entry=normalize(raw),id=idKey(entry.kind,entry.id);
 if(!ids.has(id))throw Error('Exact entry no longer available; refresh Library. Nothing changed');
 const {record,etag}=await readRecord(bucket,uid);
 if(record.revision!==expectedRevision)throw Error('Display preferences changed; refresh before saving');
 const entries=record.entries.filter(e=>idKey(e.kind,e.id)!==id);
 if(entry.alias||entry.location!==null||entry.visibility!=='visible')entries.push(entry);
 const next=validateRecord({schema,revision:record.revision+1,entries});
 // Verify that the exact identity still belongs to this account before committing.
 const freshIds=exactCatalogueIds(await callOriginal('studio_list_projects'));
 if(!freshIds.has(id))throw Error('Exact entry changed; refresh Library. Nothing changed');
 const serialized=JSON.stringify(next),stored=await bucket.put(key(uid),serialized,{httpMetadata:{contentType:'application/json',cacheControl:'private,no-store'},onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'}});
 if(!stored)throw Error('Concurrent display update; refresh Library before retrying');
 const reopened=await readRecord(bucket,uid);
 if(JSON.stringify(reopened.record)!==serialized)throw Error('Display preference readback not confirmed; refresh Library');
 return {...response(reopened.record,freshIds),readbackVerified:true};
}

// Native sandbox controller. It is serialized into the existing panel; does not
// use localStorage, model context, composer, or any project operation.
export function createLibraryDisplayController(api){
 let filter='plotpickle',manage=false,page=null,catalogue=null,record=null,pending=false,busy=false,error='',notice='',epoch=0;
 const attached=new WeakSet(),views=['Library','Storyboard'];
 const current=(id,cat)=>id===epoch&&catalogue===cat&&views.includes(page);
 const valid=data=>Number.isSafeInteger(data?.preferenceRevision)&&data.preferenceRevision>=0&&Array.isArray(data.preferences)&&data.originalCatalogueModified===false&&data.nativePpfModified===false&&data.mediaModified===false;
 const show=()=>{if(views.includes(page))api.render(page)};
 function options(cat,requestedPage){
  if(!cat)return {filter,manage,preferences:[],ready:false};
  if(requestedPage!==page||catalogue!==cat||pending||!record)return {filter,manage,preferences:[],ready:false,error:catalogue===cat&&requestedPage===page?error:''};
  return {filter,manage,preferences:record.preferences,ready:true,notice,busy};
 }
 async function load(cat,id){
  pending=true;error='';record=null;
  try{
   const host=api.host();
   if(typeof host?.callServerTool!=='function')throw Error('Private display connection unavailable');
   const out=await host.callServerTool({name:'studio_native_read_library_preferences',arguments:{}});
   if(out?.isError||!valid(out?.structuredContent))throw Error('Private display preferences unavailable; refresh stories to retry.');
   if(current(id,cat)){record=out.structuredContent;notice='';}
  }catch(e){if(current(id,cat))error=e.message;}
  finally{if(current(id,cat)){pending=false;show();}}
 }
 function mount(root,name,cat){
  if(!views.includes(name)){if(page!==name){epoch++;page=name;catalogue=null;record=null;pending=false;busy=false;manage=false;}return;}
  const changed=page!==name||catalogue!==cat;
  if(changed){epoch++;page=name;catalogue=cat;record=null;busy=false;pending=false;error='';notice='';if(cat)void load(cat,epoch);}
  if(attached.has(root))return;
  attached.add(root);
  root.addEventListener('click',async event=>{
   const b=event.target.closest?.('button');if(!b||!views.includes(page))return;
   const requested=b.dataset.ppLibraryFilter;
   if(['all','plotpickle','chatgpt'].includes(requested)){
    event.preventDefault();if(busy)return;
    filter=requested;manage=false;notice='';show();root.querySelector('[data-pp-library-filter="'+requested+'"]')?.focus();return;
   }
   if(b.hasAttribute('data-pp-library-manage')){
    event.preventDefault();if(busy)return;manage=!manage;notice='';show();root.querySelector('[data-pp-library-manage]')?.focus();return;
   }
   if(!b.hasAttribute('data-pp-library-save')&&!b.hasAttribute('data-pp-library-restore'))return;
   event.preventDefault();if(busy||!record)return;
   const row=b.closest('[data-pp-pref-kind]');if(!row)return;
   const cat=catalogue,id=epoch,restore=b.hasAttribute('data-pp-library-restore');
   const loc=restore?'':row.querySelector('[data-pp-pref-location]')?.value??'';
   const args={kind:row.dataset.ppPrefKind,id:row.dataset.ppPrefId,alias:restore?'':row.querySelector('[data-pp-pref-alias]')?.value??'',location:loc||null,
    visibility:restore?'visible':row.querySelector('[data-pp-pref-visibility]')?.value??'visible',expectedRevision:record.preferenceRevision,confirmed:true};
   busy=true;b.disabled=true;
   const status=root.querySelector('#ppLibraryDisplayStatus');if(status)status.textContent='Saving private display preference only…';
   try{
    const out=await api.host().callServerTool({name:'studio_native_update_library_preference',arguments:args}),data=out?.structuredContent;
    if(out?.isError||!valid(data)||data.readbackVerified!==true||data.preferenceRevision!==args.expectedRevision+1)throw Error(out?.content?.[0]?.text||'Display preference save not confirmed. Refresh stories before retrying.');
    if(current(id,cat)){record=data;notice='Display preference saved and verified. Original story and media unchanged.';}
   }catch(e){if(current(id,cat))notice=e.message;}
   finally{if(current(id,cat)){busy=false;show();}}
  });
 }
 return {options,mount};
}
