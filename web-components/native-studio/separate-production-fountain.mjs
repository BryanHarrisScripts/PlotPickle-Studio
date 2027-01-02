// Strict approved-source projection verifier for the deliberately narrow, known Fountain-to-
// FDX exporter representation. Unsupported syntax or XML fails closed. This is
// an independent verification of the existing canonical importer, never a new
// screenplay importer or authorization to adopt a real source.
const encoder=new TextEncoder();
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const equalFields=(a,b,keys)=>a&&keys.every(k=>a[k]===b[k]);
const exact=(a,keys)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).sort().join(',')===[...keys].sort().join(',');
const types={'Scene Heading':'scene-heading',Character:'character',Dialogue:'dialogue',Action:'action',Parenthetical:'parenthetical',Transition:'transition'};
const transitions=new Set(['FADE IN:','FADE OUT.','CUT TO:','CUT TO BLACK.']);
const excluded=/^(?:INT\.|EXT\.|FADE|CUT|SUPER:|TITLE:|THE END|ON THE TAPE:|ON THE BLUE TAPE:)/;
function isCue(x){return [...x].length<47&&/\p{L}/u.test(x)&&x===x.toUpperCase()&&x.toUpperCase()!==x.toLowerCase()&&!excluded.test(x)&&!x.endsWith(':');}
function projectFountain(approved){
 if(typeof approved!=='string'||!approved.trim()||encoder.encode(approved).length>350000)throw Error('Approved Fountain text required');
 const s=approved.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
 // Python splitlines also accepts several Unicode control separators. They are
 // outside the supported exporter subset and must not be silently reinterpreted.
 if(/[\r\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u0085\u2028\u2029\uFEFF]/u.test(s))throw Error('Unsupported Fountain line separator');
 const split=s.indexOf('\n\n');if(split<0)throw Error('Explicit Fountain title page/body boundary required');
 const header=s.slice(0,split),body=s.slice(split+2);
 const headerLines=header.split('\n'),keys=['Title','Credit','Author','Draft date','Notes'],metadata={};
 if(headerLines.length!==keys.length)throw Error('Exact supported Fountain title-page fields required');
 for(const [i,line] of headerLines.entries()){
  const key=keys[i],prefix=key+':';
  if(!line.startsWith(prefix)||!line.slice(prefix.length).trim())throw Error('Unsupported or ambiguous Fountain title-page metadata');
  metadata[key]=line.slice(prefix.length).trim();
 }
 const paragraphs=[];
 for(const block of body.split(/\n\s*\n/u).map(b=>b.trim()).filter(Boolean)){
  const ls=block.split('\n');
  if(ls.length>1&&isCue(ls[0])){
   paragraphs.push({fdxType:'Character',text:ls[0]});
   for(const line of ls.slice(1)){
    if(!line.trim())throw Error('Unaccounted dialogue line');
    paragraphs.push({fdxType:line.startsWith('(')&&line.endsWith(')')?'Parenthetical':'Dialogue',text:line});
   }
  }else{
   const fdxType=/^(?:INT\.|EXT\.|INT\.\/EXT\.)/.test(block)?'Scene Heading':transitions.has(block)?'Transition':'Action';
   paragraphs.push({fdxType,text:block});
  }
 }
 if(!paragraphs.length)throw Error('Approved Fountain body is empty');
 return {header,headerLines,metadata,paragraphs,title:metadata.Title};
}
// Narrow XML reader: exactly FinalDraft/Content/Paragraph(Type)/Text. It is not
// a general XML parser; unsupported attrs/elements, DTD, comments, nested or
// dual-dialogue markup fail closed rather than being ignored.
function parseFdx(fdx){
 if(typeof fdx!=='string'||encoder.encode(fdx).length>2000000||/<!DOCTYPE|<!ENTITY|<!--|<!\[CDATA\[/i.test(fdx))throw Error('Unsupported FDX XML');
 const s=fdx.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();let pos=0;
 const take=re=>{const m=s.slice(pos).match(re);if(!m)throw Error('Unexpected FDX element or unaccounted content');pos+=m[0].length;return m;};
 const space=()=>{pos+=s.slice(pos).match(/^\s*/u)[0].length;};
 if(s.startsWith('<?xml'))take(/^<\?xml\s+version=(?:"1\.0"|'1\.0')\s+encoding=(?:"utf-8"|'utf-8')\s*\?>/i);
 space();
 take(/^<FinalDraft\s+DocumentType="Script"\s+Template="No"\s+Version="1"\s*>/);
 space();take(/^<Content\s*>/);space();
 const readText=()=>{
  space();const t=take(/^<Text\s*>([^<]*)<\/Text\s*>/);
  const text=t[1].replace(/&(?:amp|lt|gt|quot|apos);|&#(?:x[0-9a-fA-F]+|\d+);|&/g,v=>{
   const predefined={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};
   if(Object.hasOwn(predefined,v))return predefined[v];
   if(!v.startsWith('&#'))throw Error('Unsupported FDX entity');
   const n=v[2]==='x'?parseInt(v.slice(3,-1),16):Number(v.slice(2,-1));
   if(!Number.isInteger(n)||n<0x20&&![9,10,13].includes(n)||n>0x10ffff||n>=0xd800&&n<=0xdfff)throw Error('Invalid FDX character reference');
   return String.fromCodePoint(n);
  });
  if(!text.trim())throw Error('Empty FDX paragraph not accounted for');
  space();take(/^<\/Paragraph\s*>/);space();return text;
 };
 const paragraphs=[];
 while(s.startsWith('<Paragraph',pos)){
  const p=take(/^<Paragraph\s+Type=(?:"([^"<>&]+)"|'([^'<>&]+)')\s*>/);
  const fdxType=p[1]??p[2];if(!types[fdxType])throw Error('Unsupported FDX body paragraph type');
  paragraphs.push({fdxType,text:readText()});
 }
 take(/^<\/Content\s*>/);space();
 // The known exporter adds precisely five centered General title-page rows,
 // separately from Content. Notes are retained in the approved raw header;
 // the shorter FDX display label is an explicit known transformation.
 take(/^<TitlePage\s*>/);space();take(/^<Content\s*>/);space();
 const titlePage=[];
 for(let i=0;i<5;i++){
  take(/^<Paragraph\s+(?:Type="General"\s+Alignment="Center"|Alignment="Center"\s+Type="General")\s*>/);
  titlePage.push(readText());
 }
 take(/^<\/Content\s*>/);space();take(/^<\/TitlePage\s*>/);space();take(/^<\/FinalDraft\s*>/);space();
 if(pos!==s.length||!paragraphs.length)throw Error('Unaccounted FDX content');
 return {paragraphs,titlePage};
}
function canonicalProjection(rows){
 let sceneNumber=0;
 const originals=[],segments=[],mapping=[];
 for(const x of rows){
  const type=types[x.fdxType];if(type==='scene-heading')sceneNumber++;
  const originalParagraphId='fdx-paragraph-'+String(originals.length+1);
  originals.push({id:originalParagraphId,type,fdxType:x.fdxType,text:x.text,sceneNumber});
  let chars=[...x.text.replace(/\s+/gu,' ').trim()],part=0;
  while(chars.length){
   let cut=chars.length<=780?chars.length:chars.lastIndexOf(' ',780);
   if(cut<1)cut=780;
   const fragment=chars.slice(0,cut).join(''),id='screenplay-'+String(segments.length+1);chars=[...chars.slice(cut).join('').trimStart()];part++;
   segments.push({id,type,text:fragment,sceneNumber,sceneId:sceneNumber?'scene-'+String(sceneNumber).padStart(4,'0'):null});
   mapping.push({passageId:id,originalParagraphId,part});
  }
 }
 if(!segments.length||segments.length>2500)throw Error('Canonical passage bound exceeded');
 return {originals,segments,mapping};
}
export async function verifyApprovedFountainProjection(approvedText,ppf,fdxText){
 const fountain=projectFountain(approvedText),parsed=parseFdx(fdxText),fdx=parsed.paragraphs;
 const metadata=fountain.metadata,dm=metadata['Draft date'].match(/^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/),months=['January','February','March','April','May','June','July','August','September','October','November','December'];
 if(!dm||!months.includes(dm[2]))throw Error('Unsupported approved draft date format');
 const day=Number(dm[1]),year=Number(dm[3]),month=months.indexOf(dm[2]),leap=year%4===0&&(year%100!==0||year%400===0),limit=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month];
 if(day<1||day>limit)throw Error('Invalid approved draft date');
 // The original verified Draft 03 representation predates explicit draft
 // labels in Notes. Retain its exact display/receipt for existing bindings.
 // For subsequent private proposals, derive the number only from the leading
 // Notes clause; the approved raw Notes and all source hashes remain exact.
 const notes=metadata.Notes,draft=notes.match(/^Draft (\d{2})(?: - |$)/);
 let displayDraft='Draft 03 - approved screenplay candidate';
 if(draft&&draft[1]!=='03'){
  const proposal=notes.match(/^Draft (0[1-9]|[1-9][0-9]) - private proposed (?:[a-z]+(?:[- ][a-z]+)* )?revision(?:;|$)/);
  if(!proposal||proposal[1]!==draft[1])throw Error('Unsupported approved draft Notes transformation');
  displayDraft='Draft '+proposal[1]+' - private proposed revision';
 }else if(!draft&&/^Draft\s/i.test(notes))throw Error('Unsupported approved draft Notes transformation');
 const displayDates=[String(day),String(day).padStart(2,'0')].map(d=>dm[2]+' '+d+', '+dm[3]),expectedTitlePage=[metadata.Title,metadata.Credit,metadata.Author,displayDraft];
 if(expectedTitlePage.some((v,i)=>parsed.titlePage[i]!==v)||!displayDates.includes(parsed.titlePage[4]))throw Error('FDX title page metadata differs from known transformation');
 if(fountain.title.toLowerCase()!==String(ppf.title??'').trim().toLowerCase())throw Error('Approved Fountain title differs from production PPF');
 const mismatch=fdx.findIndex((p,i)=>!equalFields(p,fountain.paragraphs[i]??{},['fdxType','text']));
 if(fdx.length!==fountain.paragraphs.length||mismatch!==-1)throw Error('Approved Fountain and exact FDX body paragraphs differ (expected '+fountain.paragraphs.length+', got '+fdx.length+', first differing ordinal '+(mismatch+1)+')');
 const expected=canonicalProjection(fdx),workflow=ppf.assetRegistry?.extensions?.storyWorkflow,source=workflow?.sourceDocument,screenplay=ppf.sourceEvidence?.screenplay;
 const fdxSha256=await digest(fdxText);
 if(source?.format!=='final-draft'||source?.sha256!==fdxSha256||screenplay?.sourceFormat!=='final-draft'||typeof source?.name!=='string'||source.name!==screenplay.sourceFileName)throw Error('Exact FDX source evidence missing or differs');
 const check=(actual,wanted,keys,strict=false)=>Array.isArray(actual)&&actual.length===wanted.length&&actual.every((p,i)=>(!strict||exact(p,keys))&&equalFields(p,wanted[i],keys));
 if(!check(source.paragraphs,expected.originals,['id','type','fdxType','text','sceneNumber'],true)||!check(workflow.paragraphMapping,expected.mapping,['passageId','originalParagraphId','part'],true)||!check(screenplay.passages,expected.segments,['id','type','text','sceneNumber','sceneId'])||screenplay.totalPassageCount!==expected.segments.length||screenplay.storedPassageCount!==expected.segments.length||screenplay.passagesTruncated!==false)throw Error('Canonical original paragraph, part mapping or passage evidence differs');
 return {representation:'approved-fountain-fdx-body-v1',approvedTextSha256:await digest(approvedText),titlePageSha256:await digest(fountain.header),titlePageLines:fountain.headerLines.length,titlePageDisplaySha256:await digest(JSON.stringify(parsed.titlePage)),titlePageNotesTransformation:'raw Notes retained; shorter fixed draft display label',fdxSha256,bodyParagraphCount:fdx.length,canonicalPassageCount:expected.segments.length};
}
