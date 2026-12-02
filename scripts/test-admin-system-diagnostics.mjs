import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {chromium} from '@playwright/test';
import {createRequire} from 'node:module';
import {loadTestModules} from './test-module-loader.mjs';

const require=createRequire(import.meta.url);
const wr=createRequire(require.resolve('wrangler'));
const {Miniflare}=wr('miniflare');
const {build}=wr('esbuild');
const {unstable_splitSqlQuery}=require('wrangler');
const root=resolve('dist/server');
const config=JSON.parse(await readFile(join(root,'wrangler.json'),'utf8'));
const paths=[config.main,...(await readdir(root,{recursive:true})).filter(p=>p.endsWith('.js') && p!==config.main)];
const adminFile='lib/admin/session-crypto.ts';
const fixture=await loadTestModules([adminFile,'lib/admin/diagnostics/check.ts','lib/admin/diagnostics/report.ts']);
const checks=fixture.modules['lib/admin/diagnostics/check.ts'];
const reports=fixture.modules['lib/admin/diagnostics/report.ts'];
const canary='private-raw-DIAG-CANARY';
const secret=crypto.randomUUID(),origin='https://test.invalid';
let outbound=0;
const worker=new Miniflare({
  modulesRoot:root,modules:paths.map(p=>({type:'ESModule',path:join(root,p)})),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  bindings:{HOLOCRON_ADMIN_SESSION_SECRET:secret,HOLOCRON_ASSISTANT_ENABLED:'false'},
  d1Databases:['DB'],outboundService(){outbound++;throw Error(canary);},
});
try{
  const db=await worker.getD1Database('DB');
  for(const p of (await readdir('drizzle')).filter(p=>p.endsWith('.sql')).sort()){
    const sql=await readFile(join('drizzle',p),'utf8');
    await db.batch(unstable_splitSqlQuery(sql).map(s=>db.prepare(s)));
  }
  const token=await fixture.modules[adminFile].createAdminSessionToken(secret);
  const cookie='holocron_admin_session='+token;
  const request=(path,method='GET',session='',requestOrigin=origin)=>worker.dispatchFetch(origin+path,{
    method,headers:{origin:requestOrigin,cookie:session},...(method==='POST'?{body:canary}:{})
  });
  const api='/api/admin/diagnostics';
  assert.equal((await request(api,'POST')).status,401);
  assert.equal((await request(api,'POST','holocron_admin_session='+canary)).status,401);
  assert.equal((await request(api,'GET',cookie)).status,405);
  assert.equal((await request(api,'POST',cookie,'https://other.invalid')).status,403);
  const denied=await request('/admin/diagnostics');
  const deniedMarkup=await denied.text();
  assert.ok((denied.headers.get('location')??deniedMarkup).includes('/admin/login'));
  assert.ok(!deniedMarkup.includes('수동 진단 실행'));
  const page=await request('/admin/diagnostics','GET',cookie);
  assert.equal(page.status,200);
  assert.match(await page.text(),/수동 진단 실행/);
  const dump=async()=>Object.fromEntries(await Promise.all(['credit_ledger','credit_wallets','settings'].map(async name=>[name,(await db.prepare('SELECT * FROM '+name).all()).results])));
  const before=await dump();
  const response=await request(api,'POST',cookie);
  assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
  const result=await response.json();
  for(const code of ['DB_OK','SCHEMA_OK','CREDIT_OK','ADMIN_OK','API_OK','AI_OFF','RACING_OFF','HOST_UNKNOWN'])assert.ok(result.findings.some(f=>f.code===code),code);
  assert.match(result.buildSha,/^[a-f0-9]{40}$/);assert.match(result.requestId,/^[a-f0-9-]{36}$/);
  for(const f of result.findings)for(const key of ['observedAt','requestId','severity','code','module','buildSha','observedCause','impact','recommendedAction'])assert.ok(key in f);
  assert.deepEqual(await dump(),before);
  const bad=await checks.checkSystem(async()=>1,async()=>{throw Error(canary);},async()=>['danger'],false,true,false,false);
  for(const code of ['CREDIT_INCONSISTENT','SCHEMA_READ_FAILED','NEWS_DEGRADED','ACCOUNT_UNCONFIGURED','AI_POLICY_DRIFT','BUILD_UNKNOWN'])assert.ok(bad.includes(code),code);
  const failed=await checks.checkSystem(async()=>{throw Error(canary);},async()=>{throw Error(canary);},async()=>{throw Error(canary);},true,false,false,false);
  assert.ok(['DB_READ_FAILED','SCHEMA_READ_FAILED','CREDIT_READ_FAILED','NEWS_READ_FAILED','HOST_UNKNOWN'].every(code=>failed.includes(code)));
  assert.equal(checks.collectionCode(['disabled','unknown']),'NEWS_UNKNOWN');
  assert.equal(reports.validBuildSha(canary),null);
  assert.ok(!JSON.stringify([result,reports.createReport({buildSha:null,observedAt:new Date().toISOString(),requestId:crypto.randomUUID()},bad)]).includes(canary));
  await db.exec('CREATE TABLE synthetic_ledger(id TEXT,original_entry_id TEXT,wallet_id TEXT,sequence INTEGER,operation TEXT,applied_amount INTEGER,resulting_balance INTEGER); CREATE TABLE synthetic_wallet(principal_id TEXT,balance INTEGER,version INTEGER); CREATE TABLE synthetic_principal(id TEXT);');
  await db.prepare("INSERT INTO synthetic_principal VALUES ('fixture')").run();
  await db.prepare("INSERT INTO synthetic_wallet VALUES ('fixture',1,1)").run();
  await db.prepare("INSERT INTO synthetic_ledger VALUES ('first',NULL,'fixture',1,'credit',1,1)").run();
  const isolatedSql=checks.creditSql.replaceAll('credit_ledger','synthetic_ledger').replaceAll('credit_wallets','synthetic_wallet').replaceAll('credit_principals','synthetic_principal');
  const mismatchCount=async()=>Object.values(await db.prepare(isolatedSql).first())[0];
  assert.equal(await mismatchCount(),0);
  await db.prepare('UPDATE synthetic_wallet SET balance=2').run();
  assert.ok(await mismatchCount()>0);
  const ui=await build({stdin:{contents:"import React from 'react';import {createRoot} from 'react-dom/client';import Panel from './components/admin/diagnostics-panel';createRoot(document.querySelector('main')).render(React.createElement(Panel));",resolveDir:resolve('.')},jsx:'automatic',bundle:true,write:false});
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const context=await browser.newContext({permissions:['clipboard-read','clipboard-write']});
    const page=await context.newPage();
    await page.route('**/*',route=>route.request().url()===origin+'/'?route.fulfill({contentType:'text/html',body:'<html lang="ko"><main></main></html>'}):route.request().url()===origin+api && route.request().method()==='POST'?route.fulfill({json:result}):route.abort());
    await page.goto(origin);
    await page.addScriptTag({content:ui.outputFiles[0].text});
    await page.getByRole('button',{name:'수동 진단 실행'}).click();
    await page.getByText('HOST_UNKNOWN').waitFor();
    await page.getByRole('button',{name:'결과 복사'}).click();
    const copied=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()));
    assert.deepEqual(copied,result);
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'JSON 내려받기'}).click()]);
    assert.equal(download.suggestedFilename(),`holocron-diagnostics-${result.requestId}.json`);
    assert.deepEqual(JSON.parse(await readFile(await download.path(),'utf8')),result);
    assert.ok(!JSON.stringify(copied).includes(canary));
  }finally{await browser.close();}
  assert.equal(outbound,0);
  console.log('PASS packaged admin page/API, signed admin access, origin, read-only DB, synthetic faults, sanitized report and zero external calls');
}finally{await worker.dispose();await fixture.dispose();}
