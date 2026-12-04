// Run on the actual packaged Worker; only the workerd harness supplies the server clock.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {checkControl} from './racing/control-acceptance.mjs';
import {checkAlphaBrowser} from './racing/premiere-browser.mjs';

const source=JSON.parse(await readFile(process.env.HOLOCRON_MANUAL_PACK,'utf8'));
const race=source.races[0], start=race.start, end=start+race.end;
const allBlocks=source.races.flatMap(r=>r.blocks);
const privateMarkers=[...allBlocks.map(b=>b.data.slice(12,60)),...source.races.map(r=>r.recordHash)];
function checkPrivate(bytes) {
  assert(!privateMarkers.some(marker=>bytes.includes(marker)), 'private broadcast data reached a public surface');
}
async function files(root) {
  return (await readdir(root,{recursive:true,withFileTypes:true})).filter(d=>d.isFile()).map(d=>join(d.parentPath,d.name));
}
for(const path of await files('dist/client')) checkPrivate(await readFile(path));
const serverOnly=[];
for(const path of await files('dist/server')) {
  if(path.endsWith('.js') && (await readFile(path,'utf8')).includes(privateMarkers[0]))
    serverOnly.push('/'+relative('dist/server',path));
}
assert(serverOnly.length>0,'manual input missing from actual Worker');
const frameRows=race.blocks.flatMap(b=>JSON.parse(gunzipSync(Buffer.from(b.data,'base64'))));
const terminal=frameRows.at(-1);
assert.equal(terminal[0],race.end);
assert.equal(terminal[1].phase,'FINAL');

await checkAlphaBrowser(null,()=>{},start,end,()=>{}, {
  inspectReplay:process.argv.includes('--inspect-replay'),
  inspectLiveAt:process.argv.includes('--inspect-live')
    ? frameRows.find(([,shot])=>shot.phase.startsWith('QUALIFYING R')&&shot.riders.some(r=>r.x!==undefined))[0]+5000
    : undefined,
  replayFrame:at=>({shot:frameRows.findLast(([t])=>t<=at)[1],entries:source.entries}),
  manualCheck:async(fixture)=>{
  const {dispatch,move,token,origin}=fixture;
  const cookie={cookie:'holocron_admin_session='+token};
  const get=(suffix='',headers=cookie)=>dispatch(origin+'/api/racing/watch'+suffix,headers);
  async function json(suffix='',status=200,headers=cookie){
    const response=await get(suffix,headers);
    assert.equal(response.status,status);
    assert.match(response.headers.get('cache-control'),/no-store/);
    if(status===200) assert.match(response.headers.get('server-timing'),/^schedule;dur=\d+\.\d+$/);
    if(status===403) assert.equal(response.headers.get('server-timing'),null);
    const bytes=await response.text();checkPrivate(bytes);
    return JSON.parse(bytes);
  }
  move(start-3600001);
  await checkControl(fixture,race,frameRows);
  assert.equal((await dispatch(origin+'/api/admin/racing')).status,401);
  assert.deepEqual(await json(),{phase:'SCHEDULED'});
  assert.deepEqual(await json('?segment=live'),{phase:'SCHEDULED',start});
  assert.deepEqual(await json('?segment=replay&from=0',409),{error:'LIVE_ONLY'});
  assert.deepEqual(await json('?archive=1'),{races:[]});
  assert.deepEqual(await json('?offset=0',409),{error:'LIVE_ONLY'});
  assert.equal((await json('?clock=9999999999',400)).error,'INVALID_REQUEST');
  for(const route of ['/racing','/racing?_rsc=prefetch','/admin/racing']) {
    for(const headers of [{...cookie},{}, {...cookie,RSC:'1','Next-Router-Prefetch':'1'}]) {
      const response=await dispatch(origin+route,headers);
      const html=await response.text();checkPrivate(html);
      if(route==='/admin/racing'&&headers.cookie&&!headers.RSC) assert.match(html,/수동 Premiere 시험 편성/);
      if(route==='/racing'&&!headers.cookie) assert.match(html,/COMING SOON/);
    }
  }
  for(const path of [...serverOnly,'/pack.json','/recipe.json','/dist/server/index.js']){
    const response=await dispatch(origin+path);
    checkPrivate(await response.text());
    assert(response.status>=400,path);
  }
  move(start-3600000);
  for(const headers of [{},{cookie:'holocron_account_session=regular-user'},{cookie:'holocron_admin_session=invalid'}]) {
    for(const query of ['?archive=1','?segment=live','?segment=replay&from=0'])
      assert.deepEqual(await json(query,403,headers),{phase:'COMING_SOON'});
  }
  // Compare the whole projected payload to the immutable fixture, including carry-in.
  // This catches early release of podium, DSQ, official results and private source fields.
  function checkSegment(chunk,kind,elapsed) {
    const fields=['kind','race','start','serverMs','offset','from','through','entries','frames'];
    if(elapsed>=race.end) fields.push('replayEnd','podiumAt');
    assert.deepEqual(Object.keys(chunk).sort(),fields.sort(),'segment contains an unreviewed public field');
    assert.equal(chunk.kind,kind);
    assert.equal(chunk.race,race.id);assert.equal(chunk.start,start);
    assert.equal(chunk.serverMs,start+elapsed);
    assert.deepEqual(chunk.entries,source.entries);
    const cap=kind==='live'?6000:30000;
    assert(chunk.through>=chunk.from&&chunk.through-chunk.from<=cap);
    assert(chunk.from>=-3600000&&chunk.through<=Math.min(elapsed,race.end));
    const carry=frameRows.findLast(([at])=>at<=chunk.from);
    const released=frameRows.filter(([at])=>at>chunk.from&&at<=chunk.through);
    assert.deepEqual(chunk.frames,[[chunk.from,carry[1]],...released]);
    if(elapsed<race.end) assert.equal(chunk.replayEnd,undefined);
  }
  for(const query of ['?segment=live&from=0','?segment=live&offset=0','?segment=live&segment=replay',
    '?segment=live&clock=0','?segment=replay','?segment=unknown']) {
    assert.equal((await json(query,400)).error,'INVALID_REQUEST');
  }
  for(const t of [-3600000,-120000,-1,0,14000,race.end-1,race.end,race.end+100]) {
    move(start+t);
    const actual=await json();
    const live=await json('?segment=live');
    checkSegment(live,'live',t);
    assert.equal(live.through,Math.min(t,race.end));
    if(t<race.end) assert.equal((await json('?segment=replay&from=18000',409)).error,'LIVE_ONLY');
    const expected=frameRows.findLast(([at])=>at<=t)[1];
    for (const [key,val] of Object.entries(expected)) assert.deepEqual(actual[key],val);
    if(actual.phase==='RACE'||actual.phase.startsWith('QUALIFYING R')) {
      assert.equal(actual.sampleAt,frameRows.findLast(([at])=>at<=t)[0]);
      assert(actual.sampleAt<=t);
    }
    assert.equal(actual.offset,t);assert.equal(actual.serverMs,start+t);
    if(t<race.end){
      assert.equal(actual.replayEnd,undefined);assert.deepEqual(await json('?archive=1'),{races:[]});
      assert.equal((await json('?offset=18000',409)).error,'LIVE_ONLY');
    }
  }
  assert.deepEqual((await json('?archive=1')).races,[{race:race.id,start}]);
  assert.equal((await json('?offset=18000')).replayCursor,18000);
  for(const from of [-3600000,0,18000,race.end]) {
    const chunk=await json('?segment=replay&from='+from);
    checkSegment(chunk,'replay',race.end+100);
    assert(chunk.from<=from&&chunk.through>=from);
    assert.equal(chunk.replayEnd,race.end);
  }
  assert.equal((await json('?segment=replay&from='+(race.end+1),400)).error,'OUT_OF_RANGE');
  assert.equal((await json('?offset='+String(race.end+1),400)).error,'OUT_OF_RANGE');
  // Probe one example of every ceremony stage and lap observed in this actual race.
  const milestones=new Map();
  for(const [at,shot] of frameRows) milestones.set([shot.phase,shot.cue?.kind,shot.riders[0]?.lap].join('|'),at);
  for(const at of milestones.values()) {
    const replay=await json('?offset='+at);
    assert.deepEqual(replay.riders,frameRows.findLast(([t])=>t<=at)[1].riders);
  }
}});
if(!process.argv.some(arg=>arg==='--inspect-live'||arg==='--inspect-replay'))
  console.log('PASS manual packaged reader, static/HTML/RSC privacy, admin roles, clock gates, archive and mobile WebGL');
