import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const path=process.argv[2];let s=readFileSync(path,'utf8');
const once=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);};
s="import {qa251Tools,qa251Call} from './qa251/qa251-site-proof.mjs';\n"+s;
once('version: \'0.4.70\'','version: \'0.4.71\'');
once('tools:[s.tool,knowledgeTool,home,qaSeed,...qaTools]','tools:[s.tool,knowledgeTool,home,qaSeed,...qaTools,...qa251Tools]');
once(' const args=p.arguments??{};',' const args=p.arguments??{};\n if(qa251Tools.some(t=>t.name===p.name)){try{const data=await qa251Call(req,env,p.name,args);return ok({structuredContent:data,content:[{type:"text",text:"Owner-private fixed fictional QA proof only; no production or actual rendering."}]});}catch(e){return ok({isError:true,content:[{type:"text",text:e.message}]});}}');
writeFileSync(path,s);
