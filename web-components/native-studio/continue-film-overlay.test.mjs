import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
import panel from './native-panel.mjs';
import {augmentNativePanel} from './wardrobe-native-overlay.mjs';
import {augmentIntegratedLearnPanel} from './integrated-learn-overlay.mjs';
import {planFilmSegments,checkFilmSegmentReceipt,installContinueFilm} from './continue-film-overlay.mjs';
const S='a'.repeat(64);
const picture=(id,startFrame,durationFrames)=>({id,kind:'image',sha256:S,startFrame,durationFrames,sourceInFrame:0,enabled:true});
test('exact 12600-frame segmented plan covers all frames and clips with no gaps, preserves audio sample offset across boundaries',()=>{
 const plan={fps:24,totalFrames:12600,tracks:{video:[picture('a',0,1440),picture('b',1440,11160)],dialogue:[{id:'voice',audioAssetId:'v',sha256:S,startFrame:1700,durationFrames:400,sourceInFrame:12,gainDb:-2}],action:[],foley:[],ambience:[],music:[]}};
 const rows=planFilmSegments(plan,75);
 assert.equal(rows.length,7);assert.equal(rows[0].startFrame,0);assert.equal(rows.at(-1).endFrameExclusive,12600);assert.equal(rows.reduce((n,x)=>n+x.frames,0),12600);
 assert.equal(rows[0].tracks.video[1].durationFrames,360);assert.equal(rows[1].tracks.video[0].sourceInFrame,0);
 assert.deepEqual(rows[0].tracks.dialogue.map(x=>[x.startFrame,x.durationFrames,x.sourceInFrame]),[[1700,100,12]]);
 assert.deepEqual(rows[1].tracks.dialogue.map(x=>[x.startFrame,x.durationFrames,x.sourceInFrame]),[[0,300,112]]);
 for(let i=1;i<rows.length;i++)assert.equal(rows[i-1].endFrameExclusive,rows[i].startFrame);
 for(const x of rows)assert.equal(x.status,'planned-not-rendered');
 assert.throws(()=>planFilmSegments({...plan,totalFrames:14401},75));
 assert.throws(()=>planFilmSegments({...plan,tracks:{video:[picture('a',0,72),picture('b',73,12527)]}},75),/contiguous/);
 assert.throws(()=>planFilmSegments(plan,15));
 const r={schema:'plotpickle.film-segment-receipt.v1',planFingerprint:S,index:1,startFrame:0,endFrameExclusive:1800,frames:1800,fps:24,fullDecode:true,sha256:'b'.repeat(64),bytes:12345,approval:'editorial-draft-only',nativeAttachmentClaimed:false};
 assert.deepEqual(checkFilmSegmentReceipt(r,rows[0],S),{structuralReceiptMatches:true,originalBytesVerified:false,nativeAttached:false});
 for(const extra of [{startFrame:1},{frames:1799},{fullDecode:false},{planFingerprint:'f'.repeat(64)},{nativeAttachmentClaimed:true}])assert.throws(()=>checkFilmSegmentReceipt({...r,...extra},rows[0],S));
});
test('Continue Film only inside Editor, no automatic write or rendering on mounting; approved menu preserves existing routes',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 for(const s of ['Continue Film','Review next Block','Review selected scene','Approve and save scene','Save verified checkpoint','Check film segments','Prepare full-film export','Authorize and register batch','Resume confirmed batch','Check last save','Resume approved save','studio_plan_scene_save','studio_authorize_scene_save','studio_find_scene_save','studio_advance_scene_save','studio_finish_scene_save','studio_review_scene_recovery','studio_recover_scene_save','studio_prepare_film_join','studio_read_film_segment','studio_continue_film_picture','studio_checkpoint_history'])assert.ok(html.includes(s),s);
 assert.match(html,/Same-Block editing remains below/);
 assert.match(html,/A joined export is separate/);
 assert.match(html,/No automatic render or message send/);
 assert.match(html,/Registration is not approval or a timeline edit/);
 assert.match(html,/if\(view==='Editor'\)return film\.render/);
 assert.match(html,/Dh=Object\.freeze\(\[\["Develop".*?"Share",\["Posters","Pitch","Export"\]\]\]\)/);
 const d={pin:{projectId:'fictional',ppfSha256:S,sourceRevision:0,studioRevision:7,title:'Paper Film'},timeline:{revision:2},clips:{video:[{engineShot:27}]}};
 let calls=0;const f=installContinueFilm({host:()=>{calls++;throw Error('no service call on render')},snapshot:()=>d,view:()=> 'Editor'},planFilmSegments);
 assert.equal(f.render(d,'Pitch'),'');assert.match(f.render(d,'Editor'),/Review next Block/);assert.match(f.render(d,'Editor'),/Block 2<\/option>/);assert.equal(calls,0);
});

test('timing sheet and batch intake remain read-only until their separate review steps',()=>{
 const d={pin:{projectId:'fictional',ppfSha256:S,sourceRevision:0,studioRevision:6,title:'Paper Film'},timeline:{revision:1},clips:{video:[{engineShot:1}]}};
 const api={host(){throw Error('No automatic calls')},snapshot:()=>d,view:()=> 'Editor'};
 const editor=installContinueFilm(api,planFilmSegments),view=editor.render(d,'Editor');
 assert.match(view,/data-film-timing/);assert.match(view,/data-batch-files disabled/);
 assert.doesNotMatch(view,/data-batch-resume|data-batch-confirm|Approve and save scene/);
 editor.leave();
 const empty=editor.render({...d,clips:{video:[]}},'Editor');
 assert.doesNotMatch(empty,/data-film-timing/);assert.match(empty,/Import storyboard batch/);
});

 test('segment player preserves verified bytes and uses existing native decoder on HTML media failure',()=>{
 const html=augmentIntegratedLearnPanel(augmentNativePanel(panel));
 for(const x of ['data-film-decoder','playback unavailable','decoded first frame','player.onerror','player.onplaying','onSegmentEnded','decodeVideo:(container,bytes,active,ended)=>xg'])assert.ok(html.includes(x),x);
 for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))if(m[1].trim())new Script(m[1]);
 });
