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
  const runtimeApi = '/api/admin/runtime-errors';
  const runtimePath = '/admin/runtime-errors';
  for (const session of ['', 'holocron_admin_session=' + canary]) {
    const blocked = await request(runtimeApi, 'GET', session);
    assert.equal(blocked.status, 401);
    assert.match(blocked.headers.get('cache-control'), /no-store/);
    const deniedPage = await request(runtimePath, 'GET', session);
    const body = await deniedPage.text();
    assert.ok((deniedPage.headers.get('location') ?? body).includes('/admin/login'));
    assert.ok(!body.includes('전체 심각도'));
  }
  assert.equal((await request(runtimeApi + '?minutes=9999', 'GET', cookie)).status, 400);
  assert.equal((await request(runtimeApi + '?minutes=15&minutes=60', 'GET', cookie)).status, 400);
  const logPage = await request(runtimePath, 'GET', cookie);
  assert.equal(logPage.status, 200);
  assert.match(await logPage.text(), /전체 심각도/);
  // The visibility gate keeps its normal schema while this fixture briefly hides the news table.
  await db.prepare('ALTER TABLE articles RENAME TO synthetic_unavailable_news').run();
  const brokenNews = await request('/api/news?private=' + canary);
  await db.prepare('ALTER TABLE synthetic_unavailable_news RENAME TO articles').run();
  assert.equal(brokenNews.status, 503);
  const logResponse = await request(runtimeApi + '?minutes=15', 'GET', cookie);
  assert.equal(logResponse.status, 200);
  assert.match(logResponse.headers.get('cache-control'), /private, no-store/);
  const faults = await logResponse.json();
  assert.equal(faults.windowMinutes, 15);
  assert.ok(faults.groups.some(g => g.code === 'HTTP_API_5XX'));
  assert.ok(faults.groups.some(g => g.code === 'DB_OPERATION_FAILED'));
  assert.ok(!JSON.stringify(faults).includes(canary));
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
  await request(runtimeApi, 'GET', cookie);
  assert.deepEqual(await dump(), before);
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
    await page.getByText('결과를 복사했습니다.').waitFor();
    const copied=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()));
    assert.deepEqual(copied,result);
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'JSON 내려받기'}).click()]);
    assert.equal(download.suggestedFilename(),`holocron-diagnostics-${result.requestId}.json`);
    assert.deepEqual(JSON.parse(await readFile(await download.path(),'utf8')),result);
    assert.ok(!JSON.stringify(copied).includes(canary));
    const logsUi = await build({
      stdin: {
        contents: "import React from 'react';import {createRoot} from 'react-dom/client';import Panel from './components/admin/runtime-errors-panel';createRoot(document.querySelector('main')).render(React.createElement(Panel));",
        resolveDir: resolve('.'),
      },
      jsx: 'automatic', bundle: true, write: false,
    });
    const logTab = await context.newPage();
    await logTab.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin && url.pathname === '/') {
        return route.fulfill({contentType: 'text/html', body: '<html lang="ko"><main></main></html>'});
      }
      if (url.origin === origin && url.pathname === runtimeApi) {
        const res = await request(runtimeApi + url.search, 'GET', cookie);
        return route.fulfill({status: res.status, contentType: 'application/json', body: await res.text()});
      }
      return route.abort();
    });
    await logTab.goto(origin);
    await logTab.addScriptTag({content: logsUi.outputFiles[0].text});
    const apiGroup = logTab.locator('details').filter({has: logTab.getByText('HTTP_API_5XX', {exact: true})});
    await apiGroup.locator('summary').click();
    await apiGroup.getByText('최근 요청 ID').waitFor();
    await logTab.getByLabel('모듈').selectOption('api');
    await logTab.getByLabel('심각도').selectOption('error');
    const [response] = await Promise.all([
      logTab.waitForResponse(r => r.url().endsWith('minutes=15')),
      logTab.getByLabel('기간').selectOption('15'),
    ]);
    const observed = await response.json();
    await logTab.getByRole('button', {name: '결과 복사'}).click();
    await logTab.getByText('결과를 복사했습니다.').waitFor();
    const selected = JSON.parse(await logTab.evaluate(() => navigator.clipboard.readText()));
    assert.deepEqual(selected, {...observed, filters: {module: 'api', severity: 'error'}, groups: observed.groups.filter(g => g.module === 'api' && g.severity === 'error')});
    assert.ok(selected.groups.some(g => g.code === 'HTTP_API_5XX'));
    const [logFile] = await Promise.all([logTab.waitForEvent('download'), logTab.getByRole('button', {name: 'JSON 내려받기'}).click()]);
    assert.deepEqual(JSON.parse(await readFile(await logFile.path(), 'utf8')), selected);
    await logTab.evaluate(async () => {
      await navigator.clipboard.writeText('temporary fixture');
      Object.defineProperty(navigator.clipboard, 'writeText', {value: async () => { throw new DOMException('Denied', 'NotAllowedError'); }});
    });
    await logTab.getByRole('button', {name: '결과 복사'}).click();
    const manualField = logTab.getByRole('textbox', {name: '수동 복사용 JSON'});
    await manualField.waitFor();
    assert.equal(await manualField.evaluate(el => el.readOnly && el === document.activeElement && el.selectionStart === 0 && el.selectionEnd === el.value.length), true);
    assert.deepEqual(JSON.parse(await manualField.inputValue()), selected);
    await manualField.press('Control+c');
    assert.deepEqual(JSON.parse(await logTab.evaluate(() => navigator.clipboard.readText())), selected);
    await logTab.getByLabel('모듈').selectOption('racing');
    await logTab.getByText('이 인스턴스에서 조건에 맞는 오류가 관측되지 않았습니다.').waitFor();
  }finally{await browser.close();}
  assert.equal(outbound,0);
  console.log('PASS packaged runtime log authorization, error capture, filters, details, clipboard and JSON');
  console.log('PASS packaged admin page/API, signed admin access, origin, read-only DB, synthetic faults, sanitized report and zero external calls');
}finally{await worker.dispose();await fixture.dispose();}
