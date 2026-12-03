import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const directory = 'education/screenplays/';
export const repository = 'BryanHarrisScripts/PlotPickle-Studio';

export function inventory(tree, revision) {
  if (!/^[0-9a-f]{40}$/.test(revision)) throw Error('Use an exact source revision');
  const files = [];
  const seen = new Set();
  for (const row of tree.split('\0').filter(Boolean)) {
    const match = /^(100644|100755) blob ([0-9a-f]{40})\t([\s\S]+)$/.exec(row);
    if (!match) continue;
    const [, , blob, path] = match;
    if (!path.startsWith(directory) || !/\.pdf$/i.test(path)) continue;
    if (/[\p{Cc}]/u.test(path) || seen.has(path)) throw Error('Unexpected or duplicate path');
    seen.add(path);
    const filename = path.split('/').at(-1);
    const titleFromFilename = filename.replace(/\.pdf$/i, '').replace(/\s+\[[0-9a-f]{8,64}\]$/i, '').replaceAll('_',' ').trim();
    if (!titleFromFilename) throw Error('Empty filename title');
    files.push({path, blob, titleFromFilename});
  }
  files.sort((a,b)=>a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  if (!files.length) throw Error('No PDF paths at the pinned revision');
  return {schemaVersion:1, repository, directory, revision, count:files.length, semantics:'GitHub tree presence only; filename titles are not verified credits or draft identifiers.', files};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [revision, output, flag] = process.argv.slice(2);
  if (!/^[0-9a-f]{40}$/.test(revision??'') || !output || ![undefined,'--check','--check-current'].includes(flag)) throw Error('Usage: build-pdf-inventory.mjs COMMIT OUTPUT [--check|--check-current]');
  // Tree only: this never reads, fetches or opens the PDF blobs.
  const tree = execFileSync('git',['ls-tree','-rz',flag==='--check-current'?'HEAD':revision,'--',directory],{encoding:'utf8',maxBuffer:4_000_000});
  const data = inventory(tree, revision);
  const serialized = JSON.stringify(data,null,2)+'\n';
  if (flag==='--check'||flag==='--check-current') {
    if(readFileSync(output,'utf8')!==serialized) throw Error('PDF inventory differs from pinned GitHub source');
  } else writeFileSync(output,serialized);
  console.log(data.count+' screenplay PDFs indexed from '+data.revision);
}
