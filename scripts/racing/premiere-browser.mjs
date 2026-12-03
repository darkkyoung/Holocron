// Full built Alpha page and API with a real private reader, in-memory admin session,
// controlled server clock and local build assets. Chromium never visits a remote host.
import {createRequire} from 'node:module';
import {readFile,readdir,mkdir} from 'node:fs/promises';
import {resolve,join,sep} from 'node:path';
import {createInterface} from 'node:readline/promises';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {loadTestModules} from '../test-module-loader.mjs';
const require=createRequire(import.meta.url),{Miniflare}=createRequire(require.resolve('wrangler'))('miniflare');
// Compare browser-visible HUD, cue and track map at one paused, exact fixture timestamp.
async function checkReplayFrame(page,{shot,entries}) {
 const ordered=[...shot.riders].sort((a,b)=>a.rank-b.rank);
 const roster=new Map(entries.map(entry=>[entry.slot,entry.name]));
 const rows=page.locator('.race-watch ol li');
 assert.deepEqual(await rows.locator('b').allTextContents(),ordered.map(r=>(r.warpHidden?'—':r.rank)+'　'+roster.get(r.slot)));
 const timing=await rows.locator('small').allTextContents();
 for(const [i,rider] of ordered.entries()) {
  if(rider.warpHidden){assert(timing[i].includes('WARP'));continue;}
  assert(timing[i].includes('LAP '+rider.lap));
  for(const text of [rider.gap,rider.status].filter(Boolean)) assert(timing[i].includes(text));
 }
 const mapped=await page.getByRole('img',{name:'베스퍼 서킷 실시간 위치',includeHidden:true}).locator('circle')
  .evaluateAll(circles=>circles.map(c=>[Number(c.getAttribute('cx')),Number(c.getAttribute('cy'))]));
 assert.deepEqual(mapped,ordered.filter(r=>r.x!==undefined&&!r.warpHidden).map(r=>[r.x,r.z]));
 const cue=page.locator('[data-testid=released-cue]');
 assert.deepEqual(await cue.allTextContents(),shot.cue?[shot.cue.kind]:[]);
}
async function inspectUntilClosed(page,message) {
 await page.bringToFront();
 const input=createInterface({input:process.stdin,output:process.stdout});
 const abort=new AbortController();
 page.once('close',()=>abort.abort());
 try {await input.question(message+' 터미널에서 Enter를 누르면 종료합니다.\n',{signal:abort.signal});}
 catch(error) {if(!abort.signal.aborted)throw error;}
 finally {input.close();}
}
export async function checkAlphaBrowser(read,setTime,start,end,finalize,{inspectReplay=false,inspectLiveAt,manualCheck,replayFrame,captureHud}={}){
 const origin='https://alpha.test';
 const root=resolve('dist/server'),config=JSON.parse(await readFile(join(root,'wrangler.json')));
 const files=(await readdir(root,{recursive:true})).filter(f=>f.endsWith('.js')&&f!==config.main);
 const secret=crypto.randomUUID(),auth=await loadTestModules(['lib/admin/session-crypto.ts']);
 const token=await auth.modules['lib/admin/session-crypto.ts'].createAdminSessionToken(secret,manualCheck ? start-7200000 : Date.now());
 let reads=0;
 const modules=[config.main,...files].map(f=>({type:'ESModule',path:join(root,f)}));
 let testTime=start-3600000, runningSince;
 const inspecting=inspectReplay||inspectLiveAt!==undefined;
 const now=()=>testTime+(runningSince===undefined?0:Math.floor(performance.now()-runningSince));
 // This wrapper exists only in the test harness. The production entrypoint receives no clock headers.
 if(manualCheck) modules.unshift({type:'ESModule',path:join(root,'test-clock.js'),contents:
   `import worker from './${config.main.replace(/^\.\//,'')}'; let now; const real=Date.now;
    Date.now=()=>now??real(); export default {fetch(req,env,ctx){
      now=Number(req.headers.get('x-local-test-time')); return worker.fetch(req,env,ctx);
    }}`});
 const move=t=>{testTime=t;setTime(t);};
 const mf=new Miniflare({modules,modulesRoot:root,
   compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,d1Databases:['DB'],
   bindings:{HOLOCRON_ADMIN_SESSION_SECRET:secret},serviceBindings:manualCheck?{}:{RACING_BROADCAST_READER:r=>{
     assert.equal(r.headers.get('cookie'),null);reads++;return read(r);
   }},outboundService:()=>{throw Error('OUTBOUND_FORBIDDEN');}});
 const dispatch=(url,headers={},method='GET',body)=>mf.dispatchFetch(url,{method,body,headers:manualCheck?{...headers,'x-local-test-time':String(now())}:headers});
 let browser;
 try{
  const db=await mf.getD1Database('DB');await db.prepare('CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)').run();
  if(manualCheck) await manualCheck({dispatch,move,token,start,end,origin,db});
  browser=await chromium.launch({headless:!inspecting,...(process.env.RACING_CHROME?{executablePath:process.env.RACING_CHROME}:{}),args:inspecting?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await browser.newContext(inspecting ? {viewport:{width:1280,height:800}} :
   {viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
  await ctx.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==origin)return route.abort();
   if(url.pathname.startsWith('/_next/static/')){
    const path=resolve('dist/client','.'+url.pathname);
    assert(path.startsWith(resolve('dist/client/_next/static')+sep));
    return route.fulfill({path});
   }
   const r=await dispatch(url.href,await req.allHeaders(),req.method(),req.postData()??undefined);
   return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
  });
  const page=await ctx.newPage();
  const requests=[];
  page.on('request',req=>{
    const url=new URL(req.url());
    if(url.pathname==='/api/racing/watch'||url.pathname==='/api/admin/racing/preview')
      requests.push(url.searchParams);
  });
  async function liveOnly() {
    assert.equal(await page.getByRole('slider').count(),0);
    assert.equal(await page.getByLabel('재생 속도').count(),0);
    assert.equal(await page.getByRole('button',{name:/일시정지|빨리 감기|되감기|실시간으로 복귀|다시보기/}).count(),0);
  }
  // The UI intentionally trails the authorized edge while the display clock consumes its buffer.
  const atDisplaySecond = (min,max) => page.waitForFunction(([lo,hi])=>{
    const match=/^(\d+):(\d{2})$/.exec(document.querySelector('time[aria-label="방송 경과 시간"]')?.textContent??'');
    if(!match)return false;
    const value=Number(match[1])*60+Number(match[2]);
    return value>=lo&&value<=hi;
  },[min,max]);
  await page.goto(origin+'/racing');
  await page.getByText('COMING SOON',{exact:true}).waitFor();assert.equal(reads,0);
  assert.equal(await page.getByText('관리자 성능 진단',{exact:true}).count(),0);
  await ctx.addCookies([{name:'holocron_admin_session',value:token,url:origin,httpOnly:true,secure:true}]);
  const denied=await dispatch(origin+'/api/racing/watch');assert.equal(denied.status,403);assert.deepEqual(await denied.json(),{phase:'COMING_SOON'});
  if(captureHud) {
    await captureHud({page,move,origin});
    return;
  }
  if(inspectLiveAt!==undefined) {
    move(start+inspectLiveAt);
    runningSince=performance.now();
    await page.goto(origin+'/racing');
    await page.getByTestId('phase').filter({hasText:'QUALIFYING R'}).waitFor();
    await page.waitForFunction(()=>Number(document.querySelector('.live-gl')?.dataset.frames)>0);
    const clock=page.getByLabel('방송 경과 시간');
    const first=await clock.textContent();
    await page.waitForFunction(initial=>document.querySelector('time[aria-label="방송 경과 시간"]')?.textContent!==initial,first);
    await inspectUntilClosed(page,'로컬 관리자 Alpha · 예선 LIVE가 진행 중입니다. 중계 대상·시점·그래픽 품질을 바꾸고 관리자 성능 진단을 확인하세요.');
    return;
  }
  if(manualCheck && !inspectReplay) {
    move(start-3600001);
    await page.goto(origin+'/admin/racing');
    const input=page.getByLabel('본경기 일시 (KST)');
    const format=time=>new Date(time+9*3600000).toISOString().slice(0,16);
    await input.fill(format(start+3600000));
    await page.getByRole('button',{name:'예약 · 변경 저장'}).click();
    await page.getByText('편성을 저장했습니다.').waitFor();
    await page.reload();
    await input.waitFor();
    assert.equal(await input.inputValue(),format(start+3600000));
    await input.fill(format(start));
    await page.getByRole('button',{name:'예약 · 변경 저장'}).click();
    await page.getByText('편성을 저장했습니다.').waitFor();
    const anchor=start-3600001;
    for(const [stage,expected] of [['qualifying','퀄리파잉 프리쇼'],['preshow','본경기 프리쇼'],
      ['podium','포디엄 입장'],['main','본경기'],['full','퀄리파잉 프리쇼']]) {
      move(anchor);
      await page.goto(origin+'/admin/racing');
      await page.getByLabel('시험 재생 구간').selectOption(stage);
      await page.getByRole('button',{name:'봉인 경기 시험 재생'}).click();
      await page.getByRole('heading',{name:'봉인 경기 시험 재생'}).waitFor();
      await page.getByTestId('phase').filter({hasText:expected}).waitFor();
      await liveOnly();
      if(stage==='main') {
        move(anchor+14000);
        await page.reload();
        await atDisplaySecond(11,14);
      }
      move(anchor+3600000+(end-start)+1);
      await page.getByText('선택한 시험 재생 구간이 끝났습니다.').waitFor();
      if(stage==='full') {
        await page.getByRole('button',{name:'본경기 다시보기'}).click();
        await page.getByTestId('phase').filter({hasText:'본경기'}).waitFor();
        assert.equal(await page.getByText('선택한 시험 재생 구간이 끝났습니다.').count(),0);
      } else {
        await liveOnly();
      }
    }
    await page.goto(origin+'/racing');
  }
  move(start-3600000);await page.reload();await page.getByText('퀄리파잉 프리쇼',{exact:true}).waitFor();
  move(start-120000+(manualCheck?4000:0));await page.getByText('본경기 프리쇼',{exact:true}).waitFor();
  move(start+(manualCheck?4000:0));await page.getByText('본경기',{exact:true}).waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('.live-gl')?.dataset.frames)>0);
  if(manualCheck && !inspectReplay) {
    const panel=page.getByText('관리자 성능 진단',{exact:true});
    await panel.click();
    const quality=page.getByLabel('그래픽 품질');
    const canvas=page.locator('.live-gl canvas');
    const original=await canvas.evaluate(el=>el.width);
    await quality.selectOption('low');
    await page.waitForFunction(width=>document.querySelector('.live-gl canvas')?.width<width,original);
    await quality.selectOption('high');
    await page.waitForFunction(width=>document.querySelector('.live-gl canvas')?.width===width,original);
    await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin});
    await page.getByRole('button',{name:'성능 진단 복사'}).click();
    const report=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()));
    assert.equal(report.format,'holocron-racing-performance-v1');
    assert.equal(report.mode,'3D');
    assert(report.scheduleReadMs.n>0 && report.requests>0 && report.triangles>0);
    assert(!JSON.stringify(report).includes(token));
    await panel.click();
  }
  assert.equal(await page.locator('ol li').count(),8);if(!manualCheck)assert(reads>=2);
  const tower=page.getByRole('complementary',{name:'중계 순위표'});
  const leader=tower.locator('li').first();
  const follow=leader.getByRole('button').first();
  await follow.click();
  assert.equal(await follow.getAttribute('aria-pressed'),'true');
  assert(await page.getByLabel('중계 대상').inputValue());
  await leader.getByRole('button',{name:/선수 정보/}).click();
  const profile=page.getByRole('complementary',{name:'선수 프로필'});
  await profile.getByRole('button',{name:'닫기'}).click();
  await page.getByLabel('중계 대상').selectOption('');
  await page.getByLabel('HUD 크기').selectOption('large');
  assert.equal(await page.locator('.race-watch').getAttribute('data-hud-size'),'large');
  await page.getByLabel('HUD 크기').selectOption('normal');
  await page.getByRole('button',{name:'전체화면',exact:true}).click();
  await page.getByRole('button',{name:'전체화면 종료'}).click();

  await mkdir('out',{recursive:true});
  await page.screenshot({path:inspectReplay?'out/alpha-v14-desktop.png':'out/alpha-v14-mobile.png'});
  move(start+14000);
  await page.reload();
  if(manualCheck) {
    await atDisplaySecond(11,14);
    await liveOnly();
    const hidden = value => page.evaluate(value=>{
      Object.defineProperty(document,'hidden',{configurable:true,value});
      document.dispatchEvent(new Event('visibilitychange'));
    },value);
    await hidden(true);
    const hiddenCount=requests.length;
    move(start+45000);
    await page.waitForTimeout(2200);
    assert.equal(requests.length,hiddenCount,'hidden LIVE should not poll');
    await hidden(false);
    await atDisplaySecond(42,45);
    move(start+68000);
    await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    await atDisplaySecond(65,68);
    assert(requests.some(p=>p.get('segment')==='live'));
    assert(!requests.some(p=>p.get('segment')==='live'&&(p.has('from')||p.has('offset'))));
  } else await page.waitForFunction(()=>document.querySelector('time')?.textContent==='0:14');
  await page.getByLabel('중계 대상').selectOption('r8');
  await page.getByLabel('시점').selectOption('front');
  await page.waitForFunction(()=>document.querySelector('.live-gl')?.dataset.subject==='r8');
  move(end+50);
  await finalize();
  await page.getByText(manualCheck?'시험 경기 최종 순위':'공식 최종 순위',{exact:true}).waitFor();
  await page.getByText('본경기 다시보기',{exact:true}).click();
  await page.getByText('본경기',{exact:true}).waitFor();
  await page.getByRole('button',{name:'일시정지',exact:true}).click();
  await page.getByRole('slider').fill('18000');
  await page.waitForFunction(()=>document.querySelector('time[aria-label="다시보기 위치 시간"]')?.textContent==='0:18');
  if(manualCheck && !inspectReplay) {
    await checkReplayFrame(page,replayFrame(18000));
    const chunkRequests=()=>requests.filter(p=>p.get('segment')==='replay').length;
    assert(chunkRequests()>0);
    const before=chunkRequests();
    await page.getByRole('slider').fill('19000');
    await page.waitForFunction(()=>document.querySelector('time[aria-label="다시보기 위치 시간"]')?.textContent==='0:19');
    assert.equal(chunkRequests(),before,'seeking inside a downloaded chunk should use it locally');
    await page.getByLabel('재생 속도').selectOption('2');
    await page.getByRole('button',{name:'재생',exact:true}).click();
    await page.waitForFunction(()=>/^0:2/.test(document.querySelector('time[aria-label="다시보기 위치 시간"]')?.textContent??''));
    await page.getByRole('button',{name:'일시정지',exact:true}).click();
    await page.getByLabel('중계 대상').selectOption('r3');
    await page.getByLabel('시점').selectOption('chase');
    await page.waitForFunction(()=>document.querySelector('.live-gl')?.dataset.subject==='r3');
    await page.getByRole('slider').fill('68000');
    await page.waitForFunction(()=>document.querySelector('time[aria-label="다시보기 위치 시간"]')?.textContent==='1:08');
    await checkReplayFrame(page,replayFrame(68000));
    assert(chunkRequests()>before,'seeking into an uncached chunk should download it');
    assert(!requests.some(p=>p.has('offset')),'manual UI must not fetch per-cursor snapshots');
  }
  if(inspectReplay){
   await inspectUntilClosed(page,'로컬 관리자 Alpha · 18초에서 일시정지했습니다. 브라우저의 재생·카메라·다시보기 위치를 조작하세요.');
   return;
  }
  await ctx.clearCookies();
  if(manualCheck) await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await page.getByText(/관람 세션이 종료되었습니다/).waitFor();assert.equal(await page.locator('ol li').count(),0);await page.reload();await page.getByText('COMING SOON',{exact:true}).waitFor();
  console.log(manualCheck
    ? 'PASS packaged segment Premiere in Chromium: five preview windows, live-only controls, visibility/rejoin, 8-rider WebGL, local FINAL replay, rate, camera, sealed HUD and logout'
    : 'PASS packaged private Alpha in Chromium: anonymous shell, authenticated snapshots, qualifying, preshow, 8-rider WebGL, late join, camera, FINAL, paused replay and logout');
 }finally{await browser?.close();await mf.dispose();await auth.dispose();}
}
