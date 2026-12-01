// Full built Alpha page and API with a real private reader, in-memory admin session,
// controlled server clock and local build assets. Chromium never visits a remote host.
import {createRequire} from 'node:module';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {loadTestModules} from '../test-module-loader.mjs';
const require=createRequire(import.meta.url),{Miniflare}=createRequire(require.resolve('wrangler'))('miniflare');
export async function checkAlphaBrowser(read,setTime,start){
 const root=resolve('dist/server'),config=JSON.parse(await readFile(join(root,'wrangler.json')));
 const files=(await readdir(root,{recursive:true})).filter(f=>f.endsWith('.js')&&f!==config.main);
 const secret=crypto.randomUUID(),auth=await loadTestModules(['lib/admin/session-crypto.ts']);
 const token=await auth.modules['lib/admin/session-crypto.ts'].createAdminSessionToken(secret);
 let reads=0;
 const mf=new Miniflare({modules:[config.main,...files].map(f=>({type:'ESModule',path:join(root,f)})),modulesRoot:root,
   compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,d1Databases:['DB'],
   bindings:{HOLOCRON_ADMIN_SESSION_SECRET:secret},serviceBindings:{RACING_BROADCAST_READER:r=>{
     assert.equal(r.headers.get('cookie'),null);reads++;return read(r);
   }},outboundService:()=>{throw Error('OUTBOUND_FORBIDDEN');}});
 let browser;
 try{
  const db=await mf.getD1Database('DB');await db.prepare('CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)').run();
  browser=await chromium.launch({...(process.env.RACING_CHROME?{executablePath:process.env.RACING_CHROME}:{channel:'chrome'}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await browser.newContext(),origin='https://alpha.test';
  await ctx.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==origin)return route.abort();
   if(url.pathname.startsWith('/_next/static/')){
    const path=resolve('dist/client','.'+url.pathname);
    assert(path.startsWith(resolve('dist/client/_next/static')+'/'));
    return route.fulfill({path});
   }
   const r=await mf.dispatchFetch(url.href,{headers:await req.allHeaders()});
   return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
  });
  const page=await ctx.newPage();await page.goto(origin+'/racing');
  await page.getByText('COMING SOON',{exact:true}).waitFor();assert.equal(reads,0);
  await ctx.addCookies([{name:'holocron_admin_session',value:token,url:origin,httpOnly:true,secure:true}]);
  setTime(start-120000);await page.reload();await page.getByText('본경기 프리쇼',{exact:true}).waitFor();
  setTime(start);await page.getByText('본경기',{exact:true}).waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('.live-gl')?.dataset.frames)>0);
  assert.equal(await page.locator('ol li').count(),8);assert(reads>=2);
  await ctx.clearCookies();await page.getByText(/관람 세션이 종료되었습니다/).waitFor();assert.equal(await page.locator('ol li').count(),0);await page.reload();await page.getByText('COMING SOON',{exact:true}).waitFor();
  console.log('PASS packaged private Alpha in Chromium: anonymous shell, authenticated polling, preshow to 8-rider WebGL, logout');
 }finally{await browser?.close();await mf.dispose();await auth.dispose();}
}
