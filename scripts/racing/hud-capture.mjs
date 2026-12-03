// Local acceptance evidence, exclusively for a disposable 2090 rehearsal.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,readdir} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {chromium} from '@playwright/test';
import {loadTestModules} from '../test-module-loader.mjs';
import {checkAlphaBrowser} from './premiere-browser.mjs';

const [mode,directory,out]=process.argv.slice(2);
assert(['reference','candidate'].includes(mode)&&directory&&out,'Use reference|candidate SYNTHETIC_PACK_DIR SCREENSHOT_DIR');
const pack=JSON.parse(await readFile(join(directory,'pack.json'),'utf8'));
assert.equal(pack.races.length,1);
const race=pack.races[0];
assert.equal(race.id,'manual:2090-01-02','screenshots require the offline synthetic race');
const frames=race.blocks.flatMap(b=>JSON.parse(gunzipSync(Buffer.from(b.data,'base64'))));
const qualifying=frames.find(([,s])=>s.phase.startsWith('QUALIFYING R')&&s.riders.some(r=>r.best)&&s.riders.some(r=>r.x!==undefined))?.[0];
const ultimate=frames.find(([,s])=>s.cue?.kind==='GOLD'||s.cue?.kind==='HYPER')?.[0];
assert(Number.isFinite(qualifying)&&Number.isFinite(ultimate),'Select a synthetic rehearsal with a released ultimate');
const presentationStages=pack.mode==='manual-premiere-v2'?[
 ['opening',-3599500],['round-result',frames.find(([,s])=>s.direction?.roundOver)[0]+500],
 ['shortcut',-90500],['grid-intro',-80500],['lights',-2600],
 ...['overview','third','second','first','winner','celebration','alert','evidence','verdict'].flatMap(stage=>{
   const row=frames.find(([,s])=>s.phase==='PODIUM '+stage);return row?[[stage,row[0]+500]]:[];
 }),...frames.filter(([,s])=>s.phase==='PODIUM third'&&s.cue?.kind==='DSQ').slice(0,1).map(([at])=>['reaward',at+500])
]:[];
const raceAt=70000;
await mkdir(out,{recursive:true});
async function save(page,name,anchor){
  const box=page.locator(anchor).first();
  await box.evaluate(el=>el.scrollIntoView({block:'start'}));
  await page.screenshot({path:join(out,mode+'-'+name+'.png'),animations:'disabled'});
}
if(mode==='reference'){
  const recipe=JSON.parse(await readFile(join(directory,'recipe.json'),'utf8'));
  assert.equal(recipe.firstDay,'2090-01-02');
  const engine='lib/racing/phase3a/engine.ts',loaded=await loadTestModules([engine]);
  let q,m;
  try {
    const {qualify,main}=loaded.modules[engine];
    const [qSeed,mSeed]=recipe.seeds[0];
    q=qualify(qSeed,10); m=main(mSeed,10,q);
    assert.equal(createHash('sha256').update(JSON.stringify([q,m])).digest('hex'),race.recordHash);
  } finally {await loaded.dispose();}
  const browser=await chromium.launch({executablePath:process.env.RACING_CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
    const referenceRoot=resolve(process.env.RACING_ORIGINAL_DIST??'../hud-original/out/galactic-racing-phase2-v14');
    await page.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.origin!=='http://127.0.0.1:4196')return r.abort();
      const asset=resolve(referenceRoot,'.'+(url.pathname==='/'?'/index.html':url.pathname));
      assert(asset.startsWith(referenceRoot+sep));
      return r.fulfill({path:asset});
    });
    const bytes=Buffer.from(JSON.stringify(m));
    await page.route('**/race.json',r=>r.fulfill({contentType:'application/json',headers:{'x-race-sha256':createHash('sha256').update(bytes).digest('hex')},body:bytes}));
    await page.goto('http://127.0.0.1:4196/');
    await page.locator('.scene canvas').waitFor();
    const info=await page.locator('.build-strip').innerText();
    assert(info.includes('1077087'),'Use the original v0.14 checkout');
    async function seek(segment,at){
      await page.getByRole('button',{name:new RegExp(segment+' 다시보기')}).first().click();
      if(await page.getByRole('button',{name:'일시정지',exact:true}).count())await page.locator('.player-screen').press('k');
      await page.locator('.player-progress').evaluate((el,v)=>{
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(v));
        for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}));
      },at);
      await page.waitForTimeout(450);
    }
    const raceOffset=m.raceStartMs-m.raceBroadcast.preshowStartMs;
    for(const [label,at] of presentationStages){
      const ceremony=at>=m.ceremonyStartMs-m.raceStartMs;
      await seek(at< -120000?'퀄리파잉':ceremony?'시상식':'본경기',at< -120000?3600000+at:ceremony?at+m.raceStartMs-m.ceremonyStartMs:raceOffset+at);
      await save(page,label,'.player-screen');
    }
    for(const [name,segment,at] of [
      ['qualifying','퀄리파잉',3600000+qualifying],['race','본경기',raceOffset+raceAt],
      ['ultimate','본경기',raceOffset+ultimate+500],['final','시상식',m.durationMs-m.ceremonyStartMs],
      ['replay','본경기',raceOffset+18000],['mobile','본경기',raceOffset+raceAt]]){
      if(name==='mobile')await page.setViewportSize({width:390,height:844});
      await seek(segment,at);await save(page,name,'.player-screen');
      if(name==='race'){
        await page.getByRole('button',{name:'전체화면으로 보기',exact:true}).click();
        await page.getByRole('button',{name:'시청 설정',exact:true}).click();
        await page.getByLabel('HUD 크기',{exact:true}).selectOption('large');
        await page.getByRole('button',{name:'설정 닫기',exact:true}).click();
        await save(page,'fullscreen','.player-screen');
        await page.getByRole('button',{name:'시청 설정',exact:true}).click();
        await page.getByLabel('HUD 크기',{exact:true}).selectOption('medium');
        await page.getByRole('button',{name:'설정 닫기',exact:true}).click();
        await page.getByRole('button',{name:'전체화면 종료',exact:true}).click();
      }
    }
  }finally{await browser.close();}
}else{
  // Confirm the packaged Worker uses this same fixture before recording its frames.
  const server=resolve('dist/server'),marker=race.blocks[0].data.slice(12,60);
  const bundles=(await readdir(server,{recursive:true})).filter(f=>f.endsWith('.js'));
  let packed=false;
  for(const f of bundles){
    if((await readFile(join(server,f),'utf8')).includes(marker)){packed=true;break;}
  }
  assert(packed,'Pack build mismatch');
  await checkAlphaBrowser(null,()=>{},race.start,race.start+race.end,()=>{},{
    manualCheck:async()=>{},
    captureHud:async({page,move,origin})=>{
      await page.setViewportSize({width:1280,height:800});
      const phase=page.getByTestId('phase');
      async function live(at,expected){
        move(race.start+at+3000);
        await page.goto(origin+'/racing');
        await phase.filter({hasText:expected}).waitFor();
        await page.waitForFunction(()=>Number(document.querySelector('.live-gl')?.dataset.frames)>0);
      }
      for(const [label,at] of presentationStages){
        await live(at,/./);await page.getByTestId('broadcast-presentation').waitFor();await save(page,label,'.live-gl');
      }
      for(const [name,at,expected] of [['qualifying',qualifying,'QUALIFYING R'],['race',raceAt,'본경기'],['ultimate',ultimate+500,'본경기']]){
        await live(at,expected);
        if(name==='ultimate')await page.getByTestId('released-cue').waitFor();
        await save(page,name,'.live-gl');
        if(name==='race'){
          await page.getByRole('button',{name:'전체화면',exact:true}).click();
          await page.getByLabel('HUD 크기').selectOption('large');
          assert.equal(await page.locator('.race-watch').getAttribute('data-hud-size'),'large');
          await save(page,'fullscreen','.race-watch');
          await page.getByRole('button',{name:'전체화면 종료',exact:true}).click();
          await page.getByLabel('HUD 크기').selectOption('normal');
        }
      }
      move(race.start+race.end+3500);
      await page.goto(origin+'/racing');
      await phase.filter({hasText:'최종 순위'}).waitFor();
      await save(page,'final','main');
      await page.getByRole('button',{name:'본경기 다시보기'}).click();
      await page.getByRole('button',{name:'일시정지',exact:true}).click();
      await page.getByRole('slider').fill('18000');
      await page.waitForFunction(()=>document.querySelector('time[aria-label="다시보기 위치 시간"]')?.textContent==='0:18');
      await save(page,'replay','.live-gl');
      await page.setViewportSize({width:390,height:844});
      await live(raceAt,'본경기');await save(page,'mobile','.live-gl');
    },
  });
}
