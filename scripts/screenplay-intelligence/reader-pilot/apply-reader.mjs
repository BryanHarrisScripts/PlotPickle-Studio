import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Development overlay for the existing Sites worker. No publish commands.
const directory=process.argv[2];
if(!directory)throw Error('Use: node apply-reader.mjs PATH_TO_STUDIO_WORKER');
const here=path.dirname(fileURLToPath(import.meta.url));
const f=name=>path.join(directory,name);
const read=name=>fs.readFileSync(f(name),'utf8');
const edit=(s,old,value)=>{
 if(s.split(old).length!==2)throw Error('Studio baseline changed: '+old.slice(0,100));
 return s.replace(old,()=>value);
};
let server=read('studio.mjs');
const publicHtml=/^const STUDIO_HTML=(("(?:\\.|[^"\\])*"))(\.replace.*)$/m;
const match=server.match(publicHtml);
if(!match)throw Error('Studio HTML baseline changed');
let html=JSON.parse(match[1]);
const start=html.indexOf('let referenceRequest=0;');
const end=html.indexOf("$('applicationPanel').addEventListener('keydown',event=>",start);
if(start<0 || end<0)throw Error('Screenplay Study region changed');
html=html.slice(0,start)+fs.readFileSync(path.join(here,'reader-ui.js'),'utf8')+html.slice(end);
html=edit(html,"if(b.dataset.screenplaySearch){await searchScreenplayReferences();return;}",
 "if(b.dataset.screenplaySearch){await searchScreenplayReferences(b.dataset.screenplaySearch,Number(b.dataset.offset||0));return;}");
html=edit(html,"+'</article></div>'+screenplayReferencePanel();", "+'</article></div>';\n panel.insertAdjacentHTML('afterbegin',screenplayReferencePanel());");
server=edit(server,match[1],JSON.stringify(html));
server=edit(server,"inputSchema:object({query:{type:'string',maxLength:160}}),annotations:readOnly},\n {name:'studio_list_lessons'",
 "inputSchema:object({query:{type:'string',maxLength:160},offset:{type:'integer',minimum:0}}),annotations:readOnly},\n {name:'studio_list_lessons'");
server=edit(server,"if(name==='studio_find_screenplay_references'){only(args,['query']);return screenplayReferences(args.query);}",
 "if(name==='studio_find_screenplay_references'){only(args,['query','offset']);return screenplayReferences(args.query,args.offset);}");
let ref=read('screenplay-references.mjs');
ref=edit(ref,"export function screenplayReferences(query = '') {","export function screenplayReferences(query = '', offset = 0) {");
ref=edit(ref,"const repository = tokens.length ? searchScreenplayInventory(inventory, query) : {indexedFiles:inventory.count,sourceRevision:inventory.revision,matchCount:null,references:[]};",
 "const repository = searchScreenplayInventory(inventory, query, offset);");
fs.writeFileSync(f('studio.mjs'),server);
fs.writeFileSync(f('screenplay-references.mjs'),ref);
fs.copyFileSync(path.join(here,'find-educational-screenplay.mjs'),f('find-educational-screenplay.mjs'));
