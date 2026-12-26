/** Self-contained browser helper. Serialize this function alone into native UI. */
export async function buildPrivateExportZip(pkg,expectedPin){
 const enc=new TextEncoder(),hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),MAX=12*1024*1024;
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...k].sort().join(',');
 const pin=['projectId','ppfSha256','sourceRevision','expectedRevision'],manifest=pkg?.manifest;
 if(!exact(expectedPin,pin)||typeof expectedPin.projectId!=='string'||!expectedPin.projectId||!hex(expectedPin.ppfSha256)||!Number.isSafeInteger(expectedPin.sourceRevision)||expectedPin.sourceRevision<0||!Number.isSafeInteger(expectedPin.expectedRevision)||expectedPin.expectedRevision<0||manifest?.schema!=='plotpickle.private-export.v1'||pin.some(k=>manifest.source?.[k]!==expectedPin[k])||!Number.isSafeInteger(manifest.source?.timelineRevision)||typeof manifest.source?.title!=='string'||pkg.privateDownloadOnly!==true||pkg.nativePpfModified!==false||manifest.sharing?.mode!=='local-private-download-only'||['publicShareApproved','remoteLink','passwordSupported','expirySupported','revocationSupported'].some(k=>manifest.sharing?.[k]!==false))throw Error('Exact private export source required');
 if(!exact(manifest,['schema','source','items','files','sharing'])||!exact(manifest.source,[...pin,'title','timelineRevision'])||!exact(manifest.sharing,['mode','publicShareApproved','remoteLink','passwordSupported','expirySupported','revocationSupported'])||!exact(pkg.download,['format','mime','delivery','hostSupportRequired','remoteSharing'])||pkg.download.format!=='zip'||pkg.download.mime!=='application/zip'||pkg.download.delivery!=='local-bytes-only'||pkg.download.hostSupportRequired!==true||pkg.download.remoteSharing!==false)throw Error('Private download capability metadata differs');
 if(!Array.isArray(manifest.items)||!Array.isArray(manifest.files)||!Array.isArray(pkg.files)||manifest.files.length!==pkg.files.length||pkg.files.length>10)throw Error('Export manifest/file inventory differs');
 if(manifest.items.length>10||new Set(manifest.items.map(i=>i.kind)).size!==manifest.items.length||manifest.items.some(i=>!['included','missing','not-approved','excluded'].includes(i.status)||!exact(i,i.status==='included'?['kind','label','status','reason','filename','mime','bytes','sha256','approval']:['kind','label','status','reason'])||typeof i.label!=='string'||typeof i.reason!=='string'||i.label.length>200||i.reason.length>600))throw Error('Export item status metadata differs');
 const entries=[],names=new Set();let size=0;
 const allowed=new Map([['pitch-reel-editorial-draft.mp4','video/mp4'],['screenplay-source-passages.json','application/json']]);
 for(const rec of manifest.files){
  if(!exact(rec,['name','mime','bytes','sha256'])||!allowed.has(rec.name)||allowed.get(rec.name)!==rec.mime||names.has(rec.name)||!Number.isSafeInteger(rec.bytes)||rec.bytes<1||!hex(rec.sha256))throw Error('Invalid package entry');
  const matches=pkg.files.filter(f=>f.name===rec.name);
  if(matches.length!==1)throw Error('Package file is missing or duplicated');
  const f=matches[0];
  if(!exact(f,['name','mime','bytes','sha256','base64'])||['mime','bytes','sha256'].some(k=>f[k]!==rec[k])||typeof f.base64!=='string'||f.base64.length!==Math.ceil(rec.bytes/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(f.base64))throw Error('Package original metadata differs');
  const items=manifest.items.filter(i=>i.status==='included'&&i.filename===rec.name);
  if(items.length!==1||['mime','bytes','sha256'].some(k=>items[0][k]!==rec[k])||items[0].approval!==(rec.mime==='video/mp4'?'editorial-draft-only':'source-evidence-only'))throw Error('Package approval status differs');
  const bytes=Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0));
  if(bytes.length!==rec.bytes||await digest(bytes)!==rec.sha256)throw Error('Package file hash differs: '+rec.name);
  size+=bytes.length;if(size>MAX)throw Error('Package exceeds private download byte limit');
  names.add(rec.name);entries.push({name:rec.name,bytes});
 }
 if(manifest.items.filter(i=>i.status==='included').length!==entries.length)throw Error('Included file inventory differs');
 const manifestBytes=enc.encode(JSON.stringify(manifest,null,2)+'\n');
 if(manifestBytes.length>128*1024)throw Error('Manifest exceeds bound');
 entries.unshift({name:'MANIFEST.json',bytes:manifestBytes});
 // Standard deterministic single-disk ZIP, STORE (no compression), UTF-8 names.
 const crc32=bytes=>{let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
 const fields=(n)=>{const b=new Uint8Array(n),v=new DataView(b.buffer);return {b,u16:(i,x)=>v.setUint16(i,x,true),u32:(i,x)=>v.setUint32(i,x,true)}};
 let off=0,centralSize=0;const parts=[],central=[];
 for(const e of entries){
  const name=enc.encode(e.name),crc=crc32(e.bytes),l=fields(30),c=fields(46);
  l.u32(0,0x04034b50);l.u16(4,20);l.u16(6,0x800);l.u16(12,33);l.u32(14,crc);l.u32(18,e.bytes.length);l.u32(22,e.bytes.length);l.u16(26,name.length);
  c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u16(14,33);c.u32(16,crc);c.u32(20,e.bytes.length);c.u32(24,e.bytes.length);c.u16(28,name.length);c.u32(42,off);
  parts.push(l.b,name,e.bytes);central.push(c.b,name);off+=l.b.length+name.length+e.bytes.length;centralSize+=c.b.length+name.length;
 }
 const end=fields(22);end.u32(0,0x06054b50);end.u16(8,entries.length);end.u16(10,entries.length);end.u32(12,centralSize);end.u32(16,off);
 const bytes=new Uint8Array(off+centralSize+end.b.length);let cursor=0;
 for(const part of [...parts,...central,end.b]){bytes.set(part,cursor);cursor+=part.length;}
 return {bytes,sha256:await digest(bytes),filename:'PlotPickle-private-export-rev'+String(expectedPin.sourceRevision).padStart(3,'0')+'.zip'};
}
