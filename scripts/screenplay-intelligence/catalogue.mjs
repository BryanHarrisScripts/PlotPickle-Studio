// PlotPickle Screenplay Intelligence: educational metadata only.
// Accept a permitted HTML snapshot; no network requests or PDF downloads.
const SOURCE = 'https://gointothestory.blcklst.com/script-download-links/';
function decode(s) {
  const named = {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '};
  return s.replace(/<[^>]*>/g,'').replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi,m=>{
    const k=m.slice(1,-1).toLowerCase();
    if(Object.hasOwn(named,k)) return named[k];
    const n=k.startsWith('#x')?parseInt(k.slice(2),16):Number(k.slice(1));
    return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):m;
  }).replace(/\s+/g,' ').trim();
}
export function extractCatalogue(html, observedAt=new Date().toISOString()) {
  if(typeof html!=='string'||html.length>8_000_000) throw Error('Invalid snapshot');
  const start=html.search(/Here are active studio and production company links/i);
  const end=html.search(/THESE SCRIPTS ARE FOR EDUCATIONAL PURPOSES ONLY/i);
  if(start<0||end<=start) throw Error('Directory changed; review required');
  const records=[], seen=new Set();
  for(const m of html.slice(start,end).matchAll(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a\s*>/gi)){
    let url; try {url=new URL(decode(m[1]??m[2]));} catch {continue;}
    const title=decode(m[3]);
    if(url.protocol!=='https:'||url.username||url.password||!title||url.hostname==='gointothestory.blcklst.com'||url.hostname==='localhost'||title.includes('@')) continue;
    url.hash='';
    if(seen.has(url.href)) continue;
    seen.add(url.href);
    records.push({title,sourceUrl:url.href,sourceHost:url.hostname,directoryUrl:SOURCE,observedAt,rightsStatus:'unreviewed',access:'source-link-only',purpose:'education-only',copyright:'third-party',trainingAllowed:false,redistributionAllowed:false});
  }
  if(!records.length) throw Error('No eligible links; review required');
  return {schemaVersion:1,source:SOURCE,observedAt,records};
}
