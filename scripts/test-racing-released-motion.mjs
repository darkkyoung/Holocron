// Deterministic player-clock tests. No real clock, D1, private pack or simulation.
import assert from 'node:assert/strict';
import {loadTestModules} from './test-module-loader.mjs';

const path = 'prototypes/galactic-racing-v2/released-motion.ts';
const modules = await loadTestModules([path]);
try {
  const {createReleasedMotion, blendPose} = modules.modules[path];
  const snap = (at, extra = {}) => ({race:'fixture:a', start:100000, phase:'RACE',
    offset:at, sampleAt:at, riders:[{slot:'a',x:at*.04,z:0,yaw:0}], ...extra});
  const clock = createReleasedMotion();
  assert.equal(clock.sample(0),null);

  // Nonuniform sequential HTTP, quantized release rows. Accept the same release
  // twice without moving the picture backward or discarding its previous pose.
  const arrivals = [0,548,1099,1638,2239,2821,3351,3900];
  let index = 0, available = 0, oldCursor = -Infinity, movingFrames = 0;
  for (let now = 0; now <= 4500; now += 20) {
    while (index < arrivals.length && arrivals[index] <= now) {
      const arrived = arrivals[index++];
      available = Math.floor(arrived/250)*250;
      clock.push(snap(available,{offset:arrived}),arrived);
      clock.push(snap(available,{offset:arrived}),arrived);
    }
    const s = clock.sample(now);
    assert(s.cursorMs >= oldCursor && s.cursorMs <= available);
    if (oldCursor !== -Infinity && now >= 1000 && now <= 3900) {
      assert.equal(s.cursorMs-oldCursor,20,'1× device clock within available buffered positions');
      movingFrames++;
    }
    assert(s.mix >= 0 && s.mix <= 1);
    const pose = blendPose(s.previous.riders[0],s.current.riders[0],s.mix,s.sampleGapMs);
    assert(Math.abs(pose.x - s.cursorMs*.04) < 1e-7);
    oldCursor = s.cursorMs;
  }
  assert(movingFrames > 100);
  assert.equal(clock.sample(9000).cursorMs,available,'disconnected reader cannot extrapolate');
  clock.push(snap(12000),12000);
  assert.equal(clock.sample(12000).cursorMs,12000,'long reconnect snaps to the new stream');
  clock.push(snap(11000,{offset:11000,replayCursor:11000}),12100);
  assert.equal(clock.sample(12100).cursorMs,11000,'backwards seek restarts immediately');
  clock.push(snap(11100,{phase:'FINAL'}),12200);
  assert.equal(clock.sample(12200).mode,'direct');
  clock.push(snap(11200,{phase:'QUALIFYING R1'}),12300,true);
  assert.equal(clock.sample(12300).cursorMs,11200,'held position is exact');
  clock.push(snap(300,{race:'fixture:b'}),12400);
  assert.equal(clock.sample(12400).cursorMs,300);
  clock.push(snap(500,{race:'fixture:b',offset:499}),12500);
  assert.equal(clock.sample(13000).current.sampleAt,300,'reject inconsistent future row');
  clock.reset();
  assert.equal(clock.sample(14000),null);

  const vehicle = (slot,x,yaw=0,extra={}) => ({slot,x,z:0,yaw,...extra});
  const from = vehicle('a',0,Math.PI-.1), to = vehicle('a',90,-Math.PI+.1);
  const out = {x:0,z:0,yaw:0};
  assert.equal(blendPose(from,to,.5,700,out),out);
  assert.equal(out.x,45,'continuous normal movement beyond old fixed threshold');
  assert(Math.abs(out.yaw-Math.PI)<1e-8,'rotation crosses the shortest arc');
  for (const cut of [vehicle('a',500),vehicle('a',40,0,{warpHidden:true}),
    vehicle('a',40,0,{status:'DNF'})]) {
    assert.equal(blendPose(from,cut,.99,500).x,0);
    assert.equal(blendPose(from,cut,1,500).x,cut.x);
  }
  assert.equal(blendPose(undefined,to,.5),undefined);
  assert.equal(blendPose(from,undefined,1),undefined);

  const q = createReleasedMotion();
  const qualifying = (t,a,b) => snap(t,{phase:'QUALIFYING R1',riders:[
    vehicle('finished',0),vehicle('driving',a),vehicle('next',b)]});
  q.push(qualifying(0,0,0),0);
  q.push(qualifying(500,12,5),500);
  q.push(qualifying(1000,25,10),1000);
  assert.equal(q.sample(1600).qualifyingSlot,'driving','stationary first racer is skipped');
  q.push(qualifying(1500,25,16),1500);
  assert.equal(q.sample(2300).qualifyingSlot,'driving','brief stationary sample keeps camera');
  q.push(qualifying(2000,25,22),2000);
  assert.equal(q.sample(2850).qualifyingSlot,'next','retired subject yields to moving racer');
  console.log('PASS released motion: bounded monotonic cursor, 1× interpolation, no extrapolation, seeks, warp, yaw and qualifying camera');
} finally {
  await modules.dispose();
}
