import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {loadTestModules} from './test-module-loader.mjs';
const require=createRequire(import.meta.url),wr=createRequire(require.resolve('wrangler')),{Miniflare}=wr('miniflare');
const root=resolve('dist/server'),config=JSON.parse(await readFile(join(root,'wrangler.json')));
assert.equal(config.assets.run_worker_first,true);assert.equal(config.assets.binding,'ASSETS');
const modules=(await readdir(root,{recursive:true})).filter(f=>f.endsWith('.js')).sort((a,b)=>a===config.main?-1:b===config.main?1:a.localeCompare(b)).map(f=>({type:'ESModule',path:join(root,f)}));
const secret='synthetic-admin-secret-built-worker',loaded=await loadTestModules(['lib/admin/session-crypto.ts']);let outbound=0,staticReads=0;
const mf=new Miniflare({modules,modulesRoot:root,compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,d1Databases:['DB'],bindings:{HOLOCRON_ASSISTANT_ENABLED:'false',HOLOCRON_ADMIN_SESSION_SECRET:secret},serviceBindings:{ASSETS:()=>{staticReads++;return new Response('fixture bundle');}},outboundService:()=>{outbound++;throw Error('NO NETWORK');}});
try{
 const db=await mf.getD1Database('DB');await db.prepare('CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)').run();
 await db.prepare('INSERT INTO settings VALUES(?,?)').bind('site_visibility_v1',JSON.stringify({schemaVersion:1,revision:1,mode:'MAINTENANCE',title:'점검 중',body:'테스트 안내'})).run();
 for(const method of ['GET','HEAD']){
  const response=await mf.dispatchFetch('https://local.test/_next/static/core.js',{method});
  assert.equal(response.status,200);
 }
 for(const [path,method] of [['/_next/static/preview.rsc','GET'],['/_next/static/core.js','POST'],['/api/private.js','GET']]){
  const response=await mf.dispatchFetch('https://local.test'+path,{method});
  assert.equal(response.status,503);
 }
 assert.equal(staticReads,2);
 for(const path of ['/','/works','/quiz','/assistant','/api/announcement','/api/assistant/retrieve','/api/credit/visit','/?_rsc=1']){
  const r=await mf.dispatchFetch('https://local.test'+path,{method:path.startsWith('/api/')?'POST':'GET',headers:{Origin:'https://local.test','Content-Type':'application/json'},...(path.startsWith('/api/')?{body:'{}'}:{})});assert.equal(r.status,503,path);const text=await r.text();assert(text.includes(path.startsWith('/api/')||path.includes('_rsc')?'SITE_MAINTENANCE':'점검 중'));
 }
 const cookie='holocron_admin_session='+await loaded.modules['lib/admin/session-crypto.ts'].createAdminSessionToken(secret);
 let r=await mf.dispatchFetch('https://local.test/api/admin/site-visibility',{headers:{Cookie:cookie}});assert.equal(r.status,200);assert.equal((await r.json()).value.mode,'MAINTENANCE');
 r=await mf.dispatchFetch('https://local.test/api/admin/site-visibility',{method:'POST',headers:{Cookie:cookie,Origin:'https://local.test','Content-Type':'application/json'},body:JSON.stringify({expectedRevision:1,fields:{mode:'PUBLIC',title:'점검 중',body:'테스트 안내'}})});assert.equal(r.status,200);
 r=await mf.dispatchFetch('https://local.test/api/assistant/retrieve',{method:'POST',headers:{Origin:'https://local.test','Content-Type':'application/json'},body:'{}'});assert.equal(r.status,503);assert.equal((await r.json()).error.code,'ASSISTANT_UNAVAILABLE');
 // Exercise the Core entry points with the public site open and no business tables.
 // An unexpected wallet/admission read would fail on this intentionally minimal D1.
 for(const path of ['/api/assistant/free','/api/assistant/generate']){
  const response=await mf.dispatchFetch('https://local.test'+path,{method:'POST',body:'{}',headers:{Origin:'https://local.test','Content-Type':'application/json'}});
  assert.equal(response.status,503,path);assert.equal((await response.json()).error.code,'ASSISTANT_UNAVAILABLE');
 }
 for(const suffix of ['', '?archive=1','?race=regular:2026-12-07:R1&offset=0']){
  const anonymous = await mf.dispatchFetch('https://local.test/api/racing/watch' + suffix);
  assert.equal(anonymous.status,403);
  assert.deepEqual(await anonymous.json(),{phase:'COMING_SOON'});
  const admin = await mf.dispatchFetch('https://local.test/api/racing/watch' + suffix,{headers:{Cookie:cookie}});
  assert.equal(admin.status,503);
  assert.deepEqual(await admin.json(),{phase:'UNAVAILABLE'});
 }
 const publicRacing=await mf.dispatchFetch('https://local.test/racing');
 assert.equal(publicRacing.status,200);
 const publicShell=await publicRacing.text();assert.match(publicShell,/COMING SOON/);assert.doesNotMatch(publicShell,/비공개 Alpha · 프리미어 방송/);
 const privateRacing=await mf.dispatchFetch('https://local.test/racing',{headers:{Cookie:cookie}});
 assert.equal(privateRacing.status,200);assert.match(await privateRacing.text(),/비공개 Alpha · 프리미어 방송/);
 for(const [path,method] of [['/api/admin/backup','POST'],['/api/admin/ai-access','GET'],['/api/admin/ai-access','POST']]){
  const response=await mf.dispatchFetch('https://local.test'+path,{method});
  assert.equal(response.status,401,path);
 }
 assert.equal(outbound,0);console.log('PASS actual packaged Worker: assets worker-first, maintenance before real Vinext routes/RSC, real Admin Session GET/POST/CAS, PUBLIC transition and AI OFF; outbound ZERO');
}finally{await mf.dispose();await loaded.dispose();}
