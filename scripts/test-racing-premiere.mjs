import assert from 'node:assert/strict';
import {loadTestModules} from './test-module-loader.mjs';
import {checkReaderRecovery} from './racing/operational-qa.mjs';
import {isolatedRunner} from './racing/isolated-runner.mjs';
const paths=['racing-broadcast/runner','racing-broadcast/http','racing-broadcast/private','racing/phase3a/service','racing/phase3a/crypto'].map(p=>'lib/'+p+'.ts');
const modules=await loadTestModules(paths),[runner,reader,privateStore,domain,c]=paths.map(p=>modules.modules[p]);
const {runtime,db,vault,env,signRace}=await isolatedRunner(c,runner.verifiedContribution);
try{
 const q=Date.parse('2026-12-07T11:00Z'),hour=3600000,start=q+hour;
 let time=q-24*hour,role='scheduler';
 const now=()=>time,service=domain.racingService({db,key:await privateStore.keyFor(env),artifacts:privateStore.objects(env),now,role:()=>role,entropy:r=>runner.verifiedContribution(env,r)});
 const season=await service.createRegular('2026-12-07'),race=season+':R1';
 await signRace(race,true);
 const wake=t=>{time=t;return runner.wake(env,now);};
 const state=()=>db.prepare('SELECT stage,state,attempt,output_ref FROM racing_generations WHERE race_id=? ORDER BY stage').bind(race).all().then(r=>r.results);
 const record=()=>db.prepare('SELECT official,output_hash FROM racing_results WHERE race_id=?').bind(race).first();
 let reads=0;
 const bindings={...env,RACING_PRIVATE_OBJECTS:{get:async k=>{reads++;return vault.get(k);}}};
 const watch=async(t,suffix='')=>reader.watch(new Request('https://isolated.test/watch?race='+race+suffix),bindings,()=>t);
 const shot=async t=>{const r=await watch(t);assert.equal(r.status,200);return r.json();};
 role='generator';time=q-hour-1;await assert.rejects(service.generate(race,'qualifying'),/NOT_DUE/);
 time=q-hour/2-1;await assert.rejects(service.generate(race,'main'),/NOT_DUE/);
 await wake(q-hour);
 const qualifyingOnly=await state();
 assert.equal(qualifyingOnly.find(g=>g.stage==='qualifying').state,'READY');
 assert.notEqual(qualifyingOnly.find(g=>g.stage==='main').state,'READY');
 assert.equal(await record(),null);
 await wake(q-hour/2);
 const sealed=await record(),stages=await state();
 assert(stages.every(g=>g.state==='READY'&&g.attempt===1));assert(sealed);
 for(const g of stages)assert(await vault.head(g.output_ref));
 await assert.rejects(db.prepare("UPDATE racing_results SET official='[]' WHERE race_id=?").bind(race).run(),/IMMUTABLE_RESULT/);
 assert.deepEqual(await shot(q-1),{phase:'SCHEDULED'});assert.equal(reads,0);
 assert.equal((await watch(q-1,'&offset=0')).status,409);
 assert.match((await shot(q)).phase,/^QUALIFYING/);assert.equal(reads,1);
 assert.equal((await shot(start-120000)).phase,'PRESHOW');
 assert.equal((await shot(start-1)).phase,'PRESHOW');assert.equal(reads,1);
 // No scheduler/generator call at release. Both first and late joins read the stored recording.
 const opening=await shot(start);assert.equal(opening.phase,'RACE');assert.equal(opening.offset,0);assert.equal(opening.riders.length,8);
 assert.equal(reads,2);const late=await shot(start+14000);assert.equal(late.offset,14000);assert.deepEqual(await shot(start+14000),late);
 assert.equal((await watch(start+14000,'&offset=0')).status,409);
 await checkReaderRecovery({watch:reader.watch,env,race,now:()=>start+14000});
 const {final_at:end}=await db.prepare('SELECT final_at FROM racing_races WHERE id=?').bind(race).first();
 const inspectReplay=process.argv.includes('--inspect-replay');
 if(inspectReplay||process.argv.includes('--browser')){
  const {checkAlphaBrowser}=await import('./racing/premiere-browser.mjs');
  await checkAlphaBrowser(r=>reader.watch(r,bindings,now),t=>{time=t;},start,end,()=>wake(end+100),{inspectReplay});
 }
 await wake(end+100);const final=await shot(end+100);
 assert.equal(final.phase,'FINAL');assert.deepEqual(final.riders.map(r=>[r.slot,r.rank,r.points]),JSON.parse(sealed.official).map(r=>[r.id,r.position,r.points]));
 assert.equal((await (await watch(end+100,'&offset=0')).json()).phase,'RACE');
 assert.deepEqual(await state(),stages);assert.deepEqual(await record(),sealed);
 const tomorrow=season+':R2';time=q+24*hour;
 await assert.rejects(service.generate(tomorrow,'qualifying'),/PREPARATION_MISSED/);
 console.log('PASS pre-generated 10-lap Premiere, two ready objects before qualifying, no pre-release reads, scheduled shots, reconnect, official ranks and sealed replay');
}finally{await runtime.dispose();await modules.dispose();}
