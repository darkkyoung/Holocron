import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {loadTestModules} from './test-module-loader.mjs';

const path='lib/racing-manual/schedule.ts', loaded=await loadTestModules([path]);
const {changeSchedule,readSchedule,backupSchedule,scheduledPack}=loaded.modules[path];
const sql=new DatabaseSync(':memory:');
sql.exec('CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)');
function connection() {
  return {prepare(query){const s=sql.prepare(query); return {bind(...args){return {
    first:async col=>s.get(...args)?.[col]??null,run:async()=>({meta:s.run(...args)}),
  };}};}};
}
try {
  const day=86400000, monday=Date.parse('2090-01-02T21:00:00+09:00');
  assert.equal(new Date(monday).getUTCDay(),1);
  const pack={packId:'a'.repeat(64),races:Array.from({length:7},(_,i)=>({id:'manual:'+new Date(monday+i*day).toISOString().slice(0,10),start:monday+i*day,end:300000}))};
  const db=connection(), original=(await readSchedule(db,pack)).schedule;
  const backup=backupSchedule(pack,original), save=cmd=>changeSchedule(db,pack,cmd,monday-day);
  assert.equal(original.races.length,7);
  await assert.rejects(save({action:'week',revision:0,start:monday+day}),/INVALID_SCHEDULE/);
  await assert.rejects(save({action:'reserve',id:pack.races[0].id,revision:0,start:monday+day}),/OVERLAP/);
  const next=await save({action:'week',revision:0,start:monday+7*day});
  assert.deepEqual(next.races.map(r=>r.start),original.races.map(r=>r.start+7*day));
  assert.deepEqual((await readSchedule(connection(),pack)).schedule,next);
  const restored=await save({action:'restore',revision:1,backup});
  assert.deepEqual(scheduledPack(pack,restored).races,pack.races);
  assert.equal((await readSchedule(db,{...pack,packId:'b'.repeat(64)})).schedule.revision,0);
  sql.exec("UPDATE settings SET value='invalid'");
  await assert.rejects(readSchedule(db,pack),/SCHEDULE_UNAVAILABLE/);
  console.log('PASS seven-day atomic week, overlap, independent read, archive namespace, backup restore and invalid state');
} finally {sql.close();await loaded.dispose();}
