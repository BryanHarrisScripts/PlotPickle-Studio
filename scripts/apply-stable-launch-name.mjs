// Apply the hosted Studio v68 change to the next release before locking its inputs.
// Run from the repository root after advancing the release version.
import {readFileSync,writeFileSync} from 'node:fs';
import {STUDIO_RELEASE} from '../web-components/native-studio/release.mjs';
const path=new URL('../web-components/native-studio/native-registration.mjs',import.meta.url);
const source=readFileSync(path,'utf8');
if (STUDIO_RELEASE==='3.1.37') throw Error('Keep published 3.1.37 immutable. Advance the release before staging.');
if ((source.match(/title:studioTitle/g)??[]).length!==2) throw Error('Expected two versioned launch names. Check whether the fix has already been applied.');
writeFileSync(path,source.replaceAll('title:studioTitle','title:brand'));
