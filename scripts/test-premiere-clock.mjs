import assert from 'node:assert/strict';
import {loadTestModules} from './test-module-loader.mjs';

const path='app/racing/premiere-clock.ts';
const loaded=await loadTestModules([path]);
const {PremiereClock,LIVE_DELAY,REPLAY_CHUNK}=loaded.modules[path];
const race='manual:2099-01-01',start=4000000000000,end=90000;
const shot=(phase='RACE',x=0)=>({phase,riders:[{slot:'one',x,z:0}]});
const segment=(from,through,extra={})=>({kind:'live',race,start,serverMs:start+through,offset:through,
  from,through,entries:[],frames:[[from,shot()]],...extra});
const chunk=(at)=>segment(at,Math.min(end,at+REPLAY_CHUNK),{kind:'replay',offset:end+12000,replayEnd:end});

try {
  const clock=new PremiereClock();
  assert.equal(clock.sample(0),null);
  clock.live(segment(0,6000,{frames:[[0,shot()],[3000,shot('RACE',30)],
    [4000,{...shot('RACE',40),cue:{slot:'one',kind:'HYPER'}}],[5000,shot('PODIUM first')]]}),100);
  const mid=clock.sample(600);
  assert.equal(mid.cursorMs,6000-LIVE_DELAY+500);
  assert.equal(mid.mix,.5);
  assert.equal(mid.previous.cue,undefined,'HUD and event use preceding row during interpolation');
  assert.equal(mid.current.cue.kind,'HYPER');
  assert.equal(clock.sample(1100).previous.cue.kind,'HYPER');
  const cut=clock.sample(1800);
  assert.equal(cut.previous.phase,'RACE');
  assert.equal(cut.current.phase,'RACE','never cross phase during a visual blend');
  assert.equal(clock.seek(0,2000),false,'LIVE has no seek');
  clock.pause(2000);clock.changeSpeed(4,2000);
  assert.equal(clock.paused,false);assert.equal(clock.speed,1);
  assert.equal(clock.sample(60000).cursorMs,6000,'packet loss exhausts released rows without extrapolation');
  clock.live(segment(68000,74000),60010);
  assert.equal(clock.sample(60010).cursorMs,71000,'rejoin uses current broadcast window');
  const local=clock.sample(60100).cursorMs;
  assert.equal(clock.sample(60080).cursorMs,local,'out-of-order RAF/DOM timestamps never rewind');
  assert.throws(()=>clock.live(segment(60000,63000),60100),/regressed/);
  assert.throws(()=>clock.live(segment(70000,76000,{frames:[[70000,shot()],[76001,shot()]]}),61000),/frame/);
  assert.throws(()=>clock.live(segment(70000,76000,{offset:75000}),61000),/window/);

  // Delay the transition to FINAL until the shared display cursor reaches the
  // ceremony boundary. The independent official time can keep advancing.
  const final=segment(84000,end,{replayEnd:end,offset:end+100,
    frames:[[84000,shot('PODIUM winner')],[end,shot('FINAL')]]});
  clock.live(final,100000);
  assert.equal(clock.replayEnd,undefined);
  assert.equal(clock.sample(102899).previous.phase,'PODIUM winner');
  assert.equal(clock.sample(102900).previous.phase,'FINAL');
  assert.equal(clock.replayEnd,end);
  assert.equal(clock.sample(112900).lagMs,0);
  assert.equal(clock.official(112900),end+13000);
  assert(clock.seek(29990,113000));
  assert.equal(clock.nextChunk(),0);assert.equal(clock.sample(115000),null);
  clock.replay(chunk(0),115100);
  assert.equal(clock.sample(115100).cursorMs,29990,'loading a new position consumes no replay time');
  assert.equal(clock.nextChunk(),30000);
  clock.replay(chunk(30000),115100);
  clock.changeSpeed(2,115100);
  assert.equal(clock.sample(115200).cursorMs,30190,'local speed spans adjacent chunks without HTTP');
  clock.pause(115200);assert.equal(clock.sample(130000).cursorMs,30190);
  clock.seek(12000,130000);assert.equal(clock.nextChunk(),undefined,'cached paused seek needs no network');
  assert.equal(clock.sample(135000).cursorMs,12000);clock.pause(135000);
  assert.equal(clock.sample(135100).cursorMs,12200);
  assert.throws(()=>clock.replay({...chunk(60000),race:'other'},135200),/identity/);
  clock.seek(59999,136000);clock.sample(140000);assert.equal(clock.position,60000);
  clock.replay(chunk(60000),141000);assert.equal(clock.sample(141000).cursorMs,60000);
  assert.equal(clock.sample(141001).cursorMs,60002,'no fast-forward when a missing chunk arrives');
  clock.play(0,141002);clock.seek(89999,141003);
  assert.equal(clock.sample(141004).cursorMs,end);assert.equal(clock.paused,true);
  assert.equal(clock.sample(141500).cursorMs,end,'finished Replay does not drift past the final frame');
  clock.pause(141501);assert.equal(clock.sample(141501).cursorMs,0,'Play at Replay end restarts chosen programme');
  assert.equal(clock.paused,false);
  clock.stop(142000);assert.equal(clock.sample(142000).previous.phase,'FINAL');
  assert.equal(clock.speed,1);assert.equal(clock.paused,false);
  clock.clear();assert.equal(clock.nextChunk(),undefined);assert.equal(clock.sample(142001),null);

  // A single-stage preview may contain FINAL wording but does not allow replay.
  clock.live(segment(100,100,{frames:[[100,shot('FINAL')]],previewEnded:true}),0);
  assert.equal(clock.sample(1000).previous.phase,'FINAL');
  assert.equal(clock.official(1000),100);assert.equal(clock.seek(0,1000),false);

  clock.clear();
  clock.live(segment(-3600000,-3600000),0);
  clock.live(segment(-3600000,-3598000),2000);
  assert.equal(clock.sample(2500).cursorMs,-3600000,'short startup window collects sufficient margin');
  assert.equal(clock.sample(3500).cursorMs,-3599500);
  console.log('Premiere display clock PASS: release cap, local interpolation, non-regression, rejoin, phase/FINAL edges, cached Replay seek/speed/pause and startup buffer');
} finally {await loaded.dispose();}
