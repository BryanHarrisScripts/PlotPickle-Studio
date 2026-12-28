import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {inventory} from '../../scripts/screenplay-intelligence/build-pdf-inventory.mjs';
import {studyProjection,studyResults,withStudyMenu} from './study-menu.mjs';
import panel from './native-panel.mjs';
import index from '../../skills/plotpickle-creative/data/educational-screenplay-inventory.v1.json' with {type:'json'};
const revision='62e1b831bc53bfbfe9034d4f26de2021e3cf46e6';
const root=fileURLToPath(new URL('../../',import.meta.url));
const menu=studyProjection(index);
const render=(q='',offset=0)=>studyResults(menu,q,offset,s=>s,(title,url)=>'<a href="'+url+'">'+title+'</a>');
test('Learn comes from the complete finder tree, including all 16 pages and both aliases',()=>{
  const tree=execFileSync('git',['ls-tree','-rz','HEAD','--',index.directory],{cwd:root,encoding:'utf8'});
  assert.deepEqual(index,inventory(tree,revision));
  assert.deepEqual(index,JSON.parse(readFileSync(root+'education/screenplay-inventory.v1.json')));
  assert.equal(menu.distinct,317);
  assert.ok(panel.includes(JSON.stringify(menu).replace(/</g,'\\u003c')));
  assert.ok(!panel.includes('72aeb3ba4a1b04a553fad82eaf2421eec3b2921e'));
  const paths=[];
  for(let p=0;p<16;p++){
    const html=render('',p*20);
    assert.equal(html.includes('Next results'),p<15);
    assert.equal(html.includes('Previous results'),p>0);
    paths.push(...Array.from(html.matchAll(/data-study-path="([^"]+)"/g),m=>m[1]));
  }
  assert.deepEqual(paths,menu.refs.map(r=>r.path));
  assert.deepEqual(paths.sort(),index.files.map(f=>f.path).sort());
  assert.equal(paths.length,318);
  for(const {path,blob} of index.files) assert.equal(menu.refs.find(r=>r.path===path).readerPath,'/learn/screenplay-reader/catalogue/'+blob+'/');
});
test('student title search preserves source and handles both apostrophes',()=>{
  for(const q of ['A Fantastic Woman','Film Stars Don\u2019t Die in Liverpool',"Film Stars Don't Die in Liverpool"]){
    const html=render(q);
    assert.match(html,/of 1 file name</);
    assert.ok(html.includes(q.replace("'",'\u2019')+'.pdf'));
    assert.match(html,/check access/);
  }
  const aliases=render('Elsinore');
  assert.equal(aliases.match(/data-study-path=/g).length,2);
  assert.equal(aliases.match(/<a href=/g).length,2);
  assert.equal(new Set(Array.from(aliases.matchAll(/href="([^"]+)"/g),m=>m[1])).size,1);
  assert.match(aliases,/Same file under 2 names/);
  assert.ok(panel.includes('https://plotpickle.com/learn/screenplay-reader/the-second-chime/'));
  assert.match(render('     '),/318 file names/);
  assert.match(render('!!!'),/Enter part/);
});
test('fail closed on malformed rows and prevent script injection',()=>{
  for(const patch of [{revision:'latest'},{count:12},{files:[...index.files.slice(1),index.files[1]]}]){
    assert.throws(()=>studyProjection({...index,...patch}));
  }
  assert.throws(()=>withStudyMenu('no markers',index));
  const hostile={...index,count:1,files:[{...index.files[0],titleFromFilename:'</script>'}]};
  assert.ok(!withStudyMenu('__STUDY_INDEX__ __STUDY_RESULTS__',hostile).includes('</script>'));
});

test('one click visible filename for every row; same alias reader and distinct revisions preserved',()=>{
 const html=render('30 Days of Night');const row=menu.refs.find(r=>r.title==='30 Days of Night');
 assert.ok(row);
 assert.ok(html.includes('<a href="https://plotpickle.com'+row.readerPath+'">'+row.path.split('/').pop()+'</a>'));
 assert.doesNotMatch(html,/<details|File names<\/summary/);
 assert.match(html,/flex-wrap:wrap/);assert.match(html,/overflow-wrap:anywhere/);
 const revisionRows={...menu,refs:[
  {title:'Fictional Film',path:'education/screenplays/Fictional Film draft 1.pdf',readerPath:'/learn/screenplay-reader/catalogue/'+'a'.repeat(40)+'/'},
  {title:'Fictional Film',path:'education/screenplays/Fictional Film draft 2.pdf',readerPath:'/learn/screenplay-reader/catalogue/'+'b'.repeat(40)+'/'}
 ],distinct:2};
 const result=studyResults(revisionRows,'Fictional Film',0,s=>s,(title,url)=>'<a href="'+url+'">'+title+'</a>');
 assert.equal(result.match(/data-study-path=/g).length,2);
 assert.equal(result.match(/<a href=/g).length,2);
 assert.match(result,/Fictional Film draft 1.pdf/);assert.match(result,/Fictional Film draft 2.pdf/);
 assert.doesNotMatch(result,/<details/);
 const long={...revisionRows,refs:[{...revisionRows.refs[0],path:'education/screenplays/'+'LongFilename'.repeat(14)+'.pdf'}]};
 assert.match(studyResults(long,'',0,s=>s,(title,url)=>title),/overflow-wrap:anywhere/);
});
