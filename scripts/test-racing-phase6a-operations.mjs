// Route and SSR use the compiled Services build with independent ephemeral D1 bindings.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {loadTestModules} from './test-module-loader.mjs';

const require=createRequire(import.meta.url);
const {Miniflare}=createRequire(require.resolve('wrangler'))('miniflare');
const {unstable_splitSqlQuery}=require('wrangler');
const server=resolve('dist/server');
const config=JSON.parse(await readFile(join(server,'wrangler.json'),'utf8'));
const paths=[config.main,...(await readdir(server,{recursive:true})).filter(p=>p.endsWith('.js')&&p!==config.main)];
const pathsTs=['lib/admin/session-crypto.ts','lib/racing/phase3a/crypto.ts','lib/racing-admin/preparation.ts','lib/racing-broadcast/runner.ts'];
const fixtures=await loadTestModules(pathsTs);
const [auth,hash,view,runner]=pathsTs.map(file=>fixtures.modules[file]);
const secret=crypto.randomUUID();
const origin='https://alpha.test';
const worker=new Miniflare({
  modulesRoot:server,modules:paths.map(path=>({type:'ESModule',path:join(server,path)})),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  bindings:{HOLOCRON_ADMIN_SESSION_SECRET:secret,RACING_ADMIN_ORIGIN:origin,RACING_SEAL_KEY:'ab'.repeat(32)},
  d1Databases:['DB','RACING_ISOLATED_DB'],outboundService(){throw Error('Unexpected outbound call');}
});

async function install(db,directory){
  for(const file of (await readdir(directory)).filter(p=>p.endsWith('.sql')).sort()){
    const sql=await readFile(join(directory,file),'utf8');
    await db.batch(unstable_splitSqlQuery(sql).map(s=>db.prepare(s)));
  }
}
try{
  const core=await worker.getD1Database('DB');
  const races=await worker.getD1Database('RACING_ISOLATED_DB');
  await Promise.all([install(core,'drizzle'),install(races,'db/racing-phase3a/migrations')]);
  const api='/api/admin/racing';
  const token=await auth.createAdminSessionToken(secret);
  const session=await auth.verifyAdminSessionToken(token,secret);
  const sessionHash=await hash.digest(session.nonce);
  const request=(path,cookie='',command,requestOrigin=origin)=>worker.dispatchFetch(origin+path,{
    method:command?'POST':'GET',
    headers:{cookie:cookie?'holocron_admin_session='+cookie:'','content-type':'application/json',origin:requestOrigin,'x-racing-command':'1'},
    ...(command?{body:JSON.stringify(command)}:{})
  });
  const grant=role=>races.prepare('INSERT OR REPLACE INTO racing_admin_grants VALUES(?,?,?,?)')
    .bind(sessionHash,'synthetic-operator',role,session.exp*1000).run();
  assert.equal((await request(api)).status,401);
  const unauth=await request('/admin/racing');
  assert.match(unauth.headers.get('location')??await unauth.text(),/\/admin\/login/);
  assert.equal((await request(api,token)).status,403);
  assert.match(await (await request('/admin/racing',token)).text(),/레이싱 시즌 운영/);
  await grant('scheduler');
  const schedule={action:'nextWeek'};
  assert.equal((await request(api,token,schedule,'https://other.invalid')).status,403);
  const created=await request(api,token,schedule);
  assert.equal(created.status,200);
  const {result}=await created.json();
  assert.match(result,/^regular:\d{4}-\d\d-\d\d$/);
  await grant('viewer');
  assert.equal((await request(api,token,schedule)).status,403);
  const response=await request(api,token);
  assert.match(response.headers.get('cache-control'),/private, no-store/);
  const snapshot=await response.json();
  assert.equal(snapshot.role,'viewer');assert.equal(snapshot.races.length,7);
  const race=snapshot.races[0];
  assert.equal(race.policy,'premiere-v1');
  assert.equal(race.qualifying.opensAt,race.qualifying_at-3600000);
  assert.equal(race.main.opensAt,race.starts_at-5400000);
  assert.equal(race.qualifying.state,'SEALED');
  assert.equal(race.main.status,'SCHEDULED');
  assert.deepEqual((await core.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'racing_%'").all()).results,[]);
  assert.doesNotMatch(JSON.stringify(snapshot),/secret_cipher|commitment|entropy_ref|output_hash|output_ref|owner|official/);
  // Exercise failure diagnostics against persisted stage state before publication.
  const sql=`UPDATE racing_generations SET state='GENERATING',attempt=attempt+1,lease_until=?
                WHERE race_id=? AND stage='qualifying'`;
  await races.prepare(sql).bind(Date.now()-1,race.id).run();
  const changed=(await (await request(api,token)).json()).races.find(r=>r.id===race.id);
  assert.equal(changed.qualifying.status,'LEASE_EXPIRED');
  assert.equal(changed.qualifying.attempts,1);
  await races.prepare("UPDATE racing_generations SET state='FAILED' WHERE race_id=? AND stage='qualifying'").bind(race.id).run();
  const failed=(await (await request(api,token)).json()).races.find(r=>r.id===race.id);
  assert.equal(failed.qualifying.status,'FAILED');
  const trial={...race,q_state:'FAILED',q_attempt:1,m_state:'SEALED',m_attempt:0};
  assert.equal(view.preparation(trial,'qualifying',race.qualifying_at).status,'WINDOW_CLOSED');
  assert.equal(view.preparation(trial,'main',race.starts_at-3600000).status,'GRID_PENDING');
  assert.equal(view.preparation({...trial,policy:'strict-scheduled-start-v1'},'main',race.starts_at-1).status,'SCHEDULED');
  const log=[];
  const warn=console.warn;
  const canary='sensitive-provider-error-fixture';
  const first=snapshot.races.at(-1);
  const bindings={RACING_ISOLATED_DB:races,RACING_SEAL_KEY:'ab'.repeat(32),RACING_PRIVATE_OBJECTS:{}};
  try{
    console.warn=line=>log.push(line);
    for(const read of [async()=>null,async()=>{throw Error(canary);}]) {
      await assert.rejects(runner.wake({...bindings,RACING_BEACON:{get:read}},()=>first.qualifying.opensAt+100),/RETRY_REQUIRED/);
    }
  }finally{console.warn=warn;}
  assert.deepEqual(log.map(line=>JSON.parse(line).code),['ENTROPY_UNAVAILABLE','GENERATION_INCOMPLETE']);
  assert.ok(log.every(line=>!line.includes(canary)));
  console.log('PASS packaged admin page, server auth, scheduler/viewer grants, same-origin mutations, 7 races, preparation windows, failed/expired/missed stages and separate D1');
}finally{await worker.dispose();await fixtures.dispose();}
