// Synthetic fixtures only. Exercise both sides of release boundaries in record time.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadTestModules} from './test-module-loader.mjs';
const paths=['lib/racing/phase3a/engine.ts','lib/racing-manual/presentation.ts'];
const modules=await loadTestModules(paths);
try {
 const [engine,view]=paths.map(p=>modules.modules[p]);
 const key=i=>createHash('sha256').update('presentation-fixture-'+i).digest('hex');
 let q;
 for(let i=0;i<100;i++){q=engine.qualify(key('qual'+i),10);if(q.runs.some(r=>!r.valid)){console.log('qualifier '+i);break;}}
 for(const run of q.runs){
  const result=t=>view.qualifyingShot(q,t).direction.attempts.find(r=>r.slot===run.id);
  assert.equal(result(run.finishMs-1),undefined);
  assert.deepEqual(result(run.finishMs),{slot:run.id,ms:run.valid?run.lapMs:null});
 }
 assert(q.runs.some(r=>!r.valid),'synthetic qualifying needs an invalid attempt');
 for(const round of q.rounds){
  assert(!view.qualifyingShot(q,round.finishMs-1).direction.roundOver);
  assert.equal(view.qualifyingShot(q,round.finishMs).direction.attempts.length,8);
 }
 const covered=new Set();
 for(let i=0;i<400&&covered.size<5;i++){
  const m=engine.main(key(i),10,q), dt=m.race.config.tickMs;
  const shot=t=>view.raceShot(m,t,false), ceremony=m.ceremonyStartMs-m.raceStartMs;
  const events=new Set();
  if(!m.specialDsq&&!m.ultimates.length)events.add('normal');
  for(const e of m.ultimates){
   const t=e.startTick*dt;
   assert.equal(shot(t).cue?.slot,e.id);
   if(e.type==='hyper'){
    assert.notEqual(shot(t-3001).direction.hyper,'charge');
    assert.equal(shot(t-3000).direction.hyper,'charge');
   }
   events.add(e.type);
  }
  const d=m.race.events.find(e=>e.kind==='DNF');
  if(d){assert(!shot(d.tick*dt-1).direction.retirement);assert(shot(d.tick*dt).direction.retirement);events.add('DNF');}
  if(m.specialDsq){
   for(const [offset,stage] of [[29999,'celebration'],[30000,'alert'],[34000,'evidence'],[40000,'verdict'],[44000,'overview'],[48000,'third'],[53000,'second'],[58000,'first']]){
    const frame=shot(ceremony+offset);assert.equal(frame.phase,'PODIUM '+stage);
    assert.equal(Boolean(frame.notice),offset>=34000);
    assert.equal(frame.cue?.kind,offset>=40000?'DSQ':undefined);
   }
   events.add('DSQ');
  }
  for(const e of events)if(!covered.has(e)){console.log(e+' fixture '+i);covered.add(e);}
  assert.equal(view.preshowShot(m,-5001).direction.lights,undefined);
  assert.equal(view.preshowShot(m,-5000).direction.lights,5);
 }
 assert.equal(covered.size,5);
}finally{await modules.dispose();}
