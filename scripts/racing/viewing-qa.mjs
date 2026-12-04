// Run from either compiled checkout with the same synthetic 2090 pack.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {checkAlphaBrowser} from './premiere-browser.mjs';
const [arm,out]=process.argv.slice(2);
assert(['before','after'].includes(arm)&&out);
const race=JSON.parse(await readFile(process.env.HOLOCRON_MANUAL_PACK,'utf8')).races[0];
assert.equal(race.id,'manual:2090-01-02');
await mkdir(out,{recursive:true});
await checkAlphaBrowser(null,()=>{},race.start,race.start+race.end,()=>{},{manualCheck:async()=>{},captureHud:async({page,move,origin})=>{
 const screen=page.locator('.race-watch'), shot=async name=>{
  await screen.scrollIntoViewIfNeeded();await page.mouse.move(300,140);
  await page.screenshot({path:join(out,arm+'-'+name+'.png'),animations:'disabled'});
 };
 if(arm==='after'){
  move(race.start-3600001);await page.goto(origin+'/racing');
  await page.getByText(/예선 .*본경기 .*KST/).waitFor();assert.equal(await page.getByRole('slider').count(),0);
 }
 move(race.start+73000);
 await page.goto(origin+'/racing');
 await page.getByTestId('phase').filter({hasText:'본경기'}).waitFor();
 await page.waitForFunction(()=>Number(document.querySelector('.live-gl')?.dataset.frames)>2);
 await page.setViewportSize({width:1280,height:800});await shot('desktop');
 await page.getByRole('button',{name:'전체화면',exact:true}).click();await shot('fullscreen');
 await page.getByRole('button',{name:'전체화면 종료'}).click();
 for(const [name,width,height] of [['portrait',390,844],['landscape',844,390]]){
  await page.setViewportSize({width,height});await shot(name);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 if(arm==='before')return;
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'순위표',exact:true}).tap();assert(!await page.locator('.broadcast-tower').isVisible());
 await page.getByRole('button',{name:'순위표',exact:true}).tap();
 await screen.focus();await screen.press('h');assert(!await page.locator('.broadcast-tower').isVisible());
 await page.getByLabel('그래픽 품질').selectOption('low');await page.reload();
 await page.getByTestId('phase').filter({hasText:'본경기'}).waitFor();
 assert.equal(await screen.getAttribute('data-hud'),'off');assert.equal(await page.getByLabel('그래픽 품질').inputValue(),'low');
 await screen.focus();await screen.press('h');await screen.press('k');assert.equal(await page.getByRole('slider').count(),0);
 await screen.evaluate(el=>Object.defineProperty(el,'requestFullscreen',{value:undefined}));
 await screen.press('f');assert(await screen.evaluate(el=>el.classList.contains('expanded-player')));await screen.press('Escape');
 await page.mouse.move(0,0);await page.waitForFunction(()=>document.querySelector('.race-watch')?.dataset.idle==='true');
 await page.locator('.live-gl').tap();assert.equal(await screen.getAttribute('data-idle'),'false');
 move(race.start+race.end+3500);await page.reload();
 await page.getByRole('button',{name:'시상식 다시보기'}).click();
 await page.getByTestId('phase').filter({hasText:'포디엄'}).waitFor();
 await screen.focus();await screen.press('k');await page.getByRole('button',{name:'재생',exact:true}).waitFor();
 await screen.press('ArrowLeft');await page.getByLabel('재생 속도').selectOption('2');await shot('replay');
 await page.getByText('완료 경기 다시보기',{exact:true}).click();await page.getByRole('link',{name:/KST · 경기 다시보기/}).click();
 await page.getByRole('slider').waitFor();
}});
