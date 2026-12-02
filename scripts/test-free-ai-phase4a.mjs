import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {loadTestModules} from './test-module-loader.mjs';
const require=createRequire(import.meta.url);
const {Miniflare}=createRequire(require.resolve('wrangler'))('miniflare');
const split=require('wrangler').unstable_splitSqlQuery;
const externals=['js-tiktoken/lite','js-tiktoken/ranks/o200k_base'];
const load=await loadTestModules(['lib/assistant/free-mvp.ts','lib/assistant/member-controls.ts','lib/assistant/credit.ts',
  'lib/credit/repository.ts','lib/credit/policy-settings/repository.ts','lib/identity/repository.ts','lib/identity/account-session.ts','lib/credit/service.ts',
  ...['generate','retrieve','free'].map(r=>'app/api/assistant/'+r+'/route.ts')],{externals,
  stubs:{'@/lib/news':'export function db(){throw Error("public route touched D1")}',
    '@/lib/observability/assistant-network':'export const networkObservationActive=()=>false;export const observeNetwork=()=>{};',
    'cloudflare:workers':'export const env={HOLOCRON_ASSISTANT_ENABLED:"true",HOLOCRON_ASSISTANT_FREE_MVP_ENABLED:"true"}'}});
const modules=load.modules;
const service=modules['lib/assistant/free-mvp.ts'].handleFreeMvp;
const controls=modules['lib/assistant/member-controls.ts'].handleMemberControls;
const accountSecret='synthetic-only-account-secret-unit-tests',abuseSecret='synthetic-only-guest-secret-unit-tests';
const migrations=(await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort();
const origin='https://local.test';
const json=(path,body,cookie='',network)=> {
  const req=new Request(origin+path,{method:'POST',headers:{origin,'Content-Type':'application/json',cookie,
    ...(network?{'CF-Connecting-IP':network}:{})},body:JSON.stringify(body)});
  if(network)Object.defineProperty(req,'cf',{value:{colo:'TEST'}});
  return req;
};
const output=data=>Response.json({status:'completed',model:'gpt-5.4-mini-2026-03-17',error:null,incomplete_details:null,
  usage:{input_tokens:1000,output_tokens:200},output:[{type:'message',role:'assistant',status:'completed',
    content:[{type:'output_text',text:JSON.stringify(data),annotations:[]}]}]});
async function testSchema(version){
  const mf=new Miniflare({modules:true,compatibilityDate:'2026-05-15',d1Databases:['DB'],
    script:'export default {fetch(){return new Response("offline")}}',outboundService:()=>{throw Error('egress forbidden');}});
  try{
    const db=await mf.getD1Database('DB');
    for(const f of migrations.filter(f=>parseInt(f)<=version))await db.batch(split(await readFile('drizzle/'+f,'utf8')).map(s=>db.prepare(s)));
    let now=Date.parse('2026-11-30T14:59:59Z'),calls=0;
    const account=await modules['lib/identity/repository.ts'].createAccount(db,new Date(now));
    const cookie=(await modules['lib/identity/account-session.ts'].issueAccountSession(account.userId,accountSecret,now)).split(';')[0];
    await modules['lib/credit/service.ts'].creditService(db).credit({owner:account.owner,amount:7,kind:'reward',idempotencyKey:'fixture'});
    const snapshot=async()=>JSON.stringify(await Promise.all(['credit_wallets','credit_ledger','credit_principals',
      'assistant_admissions','assistant_searches','assistant_monthly_costs'].map(async t=>(await db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all()).results)));
    // A paid generation from the old release is still awaiting settlement.
    const oldId=crypto.randomUUID(),hash='a'.repeat(64);
    const debitId=crypto.randomUUID(),token=crypto.randomUUID(),priorTime=now-86400000;
    await db.batch([
      db.prepare(`INSERT INTO assistant_admissions(request_id,action,session_hash,network_hash,input_hmac,owner_token,
        principal_id,debit_entry_id,weight,reserved_cost_micros,state,created_at,lease_expires_at,expires_at,security_policy)
        VALUES(?,'qa',?,?,?,?,?,?,1,19200,'started',?,?,?,'account-v1')`)
        .bind(oldId,hash,'0'.repeat(64),hash,token,account.owner.principalId,debitId,priorTime,priorTime+60000,priorTime+172800000),
      modules['lib/assistant/credit.ts'].prepareAssistantDebit(db,account.owner.principalId,'qa',oldId,token,debitId,hash,priorTime,5),
    ]);
    assert.ok(await db.prepare('SELECT 1 FROM credit_ledger WHERE id=?').bind(debitId).first());
    // Restore rehearsal uses only manufactured records. An exported ledger row
    // alone cannot satisfy the live search guard because searches are operational.
    const searchId=crypto.randomUUID(),searchDebit=crypto.randomUUID();
    const searchEntry=()=>modules['lib/credit/repository.ts'].prepareCreditMutation(db,{
      owner:account.owner,amount:1,operation:'debit',kind:'ai_spend',idempotencyKey:'assistant:search:'+searchId,
      reference:{type:'assistant_search',id:searchId}},searchDebit,new Date(priorTime));
    await assert.rejects(searchEntry().run(),/invalid_search_debit/);
    await db.batch([db.prepare(`INSERT INTO assistant_searches(request_id,principal_id,input_hmac,owner_token,state,
      result_cipher,charged,debit_entry_id,created_at,lease_expires_at,result_expires_at)
      VALUES(?,?,?,?,'completed','synthetic',1,?,?,0,?)`).bind(searchId,account.owner.principalId,hash,token,searchDebit,priorTime,priorTime+600000),searchEntry()]);
    const before=await snapshot();
    const input=(mode='chat',query='스타워즈 질문')=>({mode,query,requestId:crypto.randomUUID()});
    const deps={enabled:true,database:()=>db,now:()=>now,accountSecret,abuseSecret,apiKey:'synthetic-test-key',profileId:'gpt-5.4-mini-2026-03-17-o200k-v1',
      fetcher:async(_url,init)=>{calls++;const body=JSON.parse(init.body);assert.equal(body.store,false);
        if(body.text.format.name==='archive_qa')return output({status:'ok',answer:'스타파이터 제작이 논의 중입니다.',evidenceIds:['a'],limitations:[]});
        return output({answer:'격리 테스트 답변'});}};
    const call=(body=input(),c=cookie,network)=>service(json('/api/assistant/free',body,c,network),deps);
    for(const name of ['free','generate','retrieve'])assert.equal((await modules['app/api/assistant/'+name+'/route.ts'].POST(json('/',input()))).status,503);
    assert.equal((await service(json('/',input()),{...deps,enabled:false,database:()=>{throw Error();}})).status,503);
    assert.equal((await call(input('planner'))).status,400);
    assert.equal((await call({...input(),member:'someone-else'})).status,400);
    assert.equal((await call(input(),'__Host-holocron_account=broken','192.0.2.1')).status,401);
    assert.equal((await call(input(),'')).status,503);
    assert.equal(calls,0);
    const guest=await Promise.all(Array.from({length:12},()=>call(input(),'','192.0.2.1')));
    assert.equal(guest.filter(r=>r.status===200).length,3,JSON.stringify(await Promise.all(guest.map(r=>r.clone().json()))));
    assert.equal(guest.filter(r=>r.status===429).length,9);
    const guestCookie=guest.find(r=>r.ok).headers.get('set-cookie').split(';')[0];
    assert.equal((await call(input(),'','192.0.2.1')).status,429);
    now+=1000;
    for(let i=1;i<=3;i++)assert.equal((await call(input(),guestCookie,'198.51.100.'+i)).status,200);
    assert.equal((await call(input(),guestCookie,'198.51.100.4')).status,429);
    const question=input();
    assert.equal((await call(question)).status,200);
    const called=calls;
    assert.equal((await call(question)).status,409);assert.equal(calls,called);
    assert.equal((await call({...question,requestId:crypto.randomUUID()})).status,200); // regeneration
    await db.prepare("INSERT INTO articles(id,topic,title,summary,image,url,source,published,category,status) VALUES('a','story-a','스타파이터 제작 소식','보도에 따르면 제작이 논의 중이다.','','https://example.com/news','Deadline',?,'영화','published')").bind(new Date(now-86400000).toISOString()).run();
    const qa=await call(input('qa','스타파이터 제작'));
    assert.equal(qa.status,200);assert.equal((await qa.json()).sources[0].url,'https://example.com/news');
    now+=3600001;
    for(let i=0;i<4;i++){now+=61000;assert.equal((await call()).status,200);}
    const adminPath='/api/admin/ai-access?member='+account.userId;
    const adminDeps={authorized:async()=>true,database:()=>db,now:()=>now};
    const get=()=>controls(new Request(origin+adminPath),adminDeps);
    const change=(action,days,revision,reason='fixture reason')=>controls(json(adminPath,{action,days,reason,revision}),adminDeps);
    assert.equal((await controls(new Request(origin+adminPath),{authorized:async()=>false,database:()=>{throw Error();}})).status,401);
    assert.equal((await (await get()).json()).today,7);
    const ban=await change('suspend',1,0);assert.equal(ban.status,200);assert.equal((await ban.json()).history.length,1);
    assert.equal((await change('release',0,0)).status,409);
    const suspendedCalls=calls;
    assert.equal((await call(input(),cookie,'192.0.2.22')).status,403);assert.equal(calls,suspendedCalls);
    assert.equal((await change('release',0,1)).status,200);assert.equal((await call()).status,200);
    for(const [i,days] of [2,3,7,15].entries()){
      const r=await change('suspend',days,i+2);
      assert.equal((await r.json()).until,now+days*86400000);
    }
    now+=15*86400000-1;assert.equal((await call()).status,403);
    now++;assert.equal((await call()).status,200);const report=await (await get()).json();
    assert.equal(report.until,0);assert.equal(report.history.length,6);assert.equal(report.last30Days,9);
    assert.equal(await snapshot(),before,'historical and financial tables must match exactly');
    const seq=await Promise.all(Array.from({length:8},()=>call()));
    assert.ok(seq.some(r=>r.status===429));assert.ok(seq.every(r=>[200,429].includes(r.status)));
    // A steady member can cross the former service-wide 40/day ceiling on one KST date.
    now=Date.parse('2026-12-16T15:00:00Z');
    for(let n=0;n<41;n++){assert.equal((await call()).status,200);now+=10*60000;}
    assert.equal((await (await get()).json()).today,41);
    assert.equal(await snapshot(),before);
    // Consume the month's budget in the isolated fixture. Transport must remain untouched.
    const dashboard=await modules['lib/credit/policy-settings/repository.ts'].policyDashboard(db,now);
    assert.ok(dashboard.freeReservedMicros>0);assert.equal(dashboard.usedMicros,dashboard.freeReservedMicros);
    const prior=calls;
    await db.prepare("INSERT INTO assistant_monthly_costs VALUES('2026-12',30000000,0,0,1,0) ON CONFLICT(month) DO UPDATE SET reserved_micros=30000000").run();
    assert.equal((await (await call()).json()).error.code,'MONTHLY_BUDGET_EXCEEDED');assert.equal(calls,prior);
    console.log('PASS schema',version,'mock calls',calls,'guest burst 3/12, KST reset, regeneration, archive QA, suspension/history/expiry, zero accounting changes');
  }finally{await mf.dispose();}
}
try{assert.equal(parseInt(migrations.at(-1)),20);await testSchema(20);}finally{await load.dispose();}
