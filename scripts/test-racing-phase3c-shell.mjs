// Execute the built Vinext application in local workerd; no production config is loaded.
import {loadTestModules} from './test-module-loader.mjs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{Miniflare}=createRequire(require.resolve('wrangler'))('miniflare');
const root=resolve('dist/server'),marker='PRIVATE-FUTURE-WINNER-QA';
const auth=await loadTestModules(['lib/admin/session-crypto.ts']);
const signer=auth.modules['lib/admin/session-crypto.ts'],secret=crypto.randomUUID(),cookie='holocron_admin_session='+await signer.createAdminSessionToken(secret);
let calls=0;
const files=(await readdir(root,{recursive:true})).filter(p=>p.endsWith('.js')&&p!=='index.js');
const mf=new Miniflare({modules:['index.js',...files].map(p=>({type:'ESModule',path:resolve(root,p)})),modulesRoot:root,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB','RACING_ISOLATED_DB'],bindings:{HOLOCRON_ADMIN_SESSION_SECRET:secret,RACING_ADMIN_ORIGIN:'http://local'},serviceBindings:{RACING_BROADCAST_READER:async r=>{
 calls++;assert.equal(r.headers.get('cookie'),null);assert.equal(r.headers.get('authorization'),null);return Response.json({phase:'WAITING'});}},outboundService:()=>new Response('disabled',{status:503})});
try{
 const db=await mf.getD1Database("DB");assert.equal((await mf.dispatchFetch("http://local/racing")).status,503);await db.prepare("CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)").run();
 for(const headers of [{},{rsc:'1','next-router-prefetch':'1'}]){
 const response=await mf.dispatchFetch('http://local/racing',{headers}),s=await response.text();
 assert.equal(response.status,200,s.slice(0,300));assert(!s.includes(marker)&&!s.includes('secret_cipher')&&!s.includes('RACING_SEAL_KEY'));
 assert(s.includes('COMING SOON')&&!s.includes('비공개 Alpha · 프리미어 방송'));assert.equal(calls,0);
 }
 const denied=await mf.dispatchFetch('http://local/api/admin/racing');
 assert.equal(denied.status,401);
 const forbidden=await mf.dispatchFetch('http://local/api/admin/racing',{method:'POST',headers:{origin:'http://invalid.example','content-type':'application/json','x-racing-command':'1'},body:'{}'});
 assert.equal(forbidden.status,403);assert.equal(calls,0);
 const endpoint='http://local/api/racing/watch';
 for(const suffix of ['','?archive=1','?race=regular:2026-12-07:R1&offset=0']){
  for(const token of ['', 'holocron_admin_session=invalid','holocron_admin_session='+await signer.createAdminSessionToken(secret,Date.now()-86400000)]){
   const denied=await mf.dispatchFetch(endpoint+suffix,{headers:{cookie:token}});
   assert.equal(denied.status,403);assert.deepEqual(await denied.json(),{phase:'COMING_SOON'});assert.match(denied.headers.get('cache-control'),/no-store/);
  }
 }
 assert.equal(calls,0);
 const page=await mf.dispatchFetch('http://local/racing',{headers:{cookie}});
 assert.match(await page.text(),/비공개 Alpha · 프리미어 방송/);
 const snap=await mf.dispatchFetch(endpoint,{headers:{cookie,authorization:'private-header'}});
 assert.equal(snap.status,200);assert.match(snap.headers.get('cache-control'),/no-store/);assert.deepEqual(await snap.json(),{phase:'WAITING'});assert.equal(calls,1);
 console.log('PASS built anonymous HTML/RSC, archive/seek and expired sessions; only an authenticated admin reached the private reader');
}finally{await mf.dispose();await auth.dispose();}
