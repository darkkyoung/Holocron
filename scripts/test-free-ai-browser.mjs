// Real components in Chromium. Intercept every request, including unexpected origins.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {chromium} from '@playwright/test';
const require=createRequire(import.meta.url),{build}=createRequire(require.resolve('wrangler'))('esbuild');
const bundle=await build({stdin:{contents:`import {createRoot} from 'react-dom/client';
  import Free from './components/assistant/free-workspace';
  import Controls from './components/admin/ai-member-controls';
  createRoot(document.getElementById('root')).render(location.pathname==='/admin'?<Controls/>:<Free/>);`,
  loader:'tsx',resolveDir:process.cwd()},outfile:'surface.js',bundle:true,jsx:'automatic',write:false,
  define:{'process.env.NODE_ENV':'"production"'}});
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const calls=[],controls=[],unexpected=[];
  const report={member:'test-member',today:4,last30Days:7,until:0,revision:0,history:[]};
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!=='https://fixture.test'){unexpected.push(url.origin);return route.abort();}
    if(req.isNavigationRequest())return route.fulfill({contentType:'text/html',body:'<meta charset=utf-8><div id="root"></div>'});
    if(url.pathname==='/api/assistant/free'){
      const body=req.postDataJSON();calls.push(body);
      return route.fulfill({json:{mode:body.mode,status:'ok',answer:'격리 답변',sources:[],warnings:[],limitations:[]}});
    }
    if(url.pathname==='/api/admin/ai-access'){
      assert.equal(url.searchParams.get('member'),report.member);
      if(req.method()==='POST'){
        const body=req.postDataJSON();controls.push(body);
        report.revision++;report.until=body.days?Date.UTC(2026,11,10):0;
        report.history.unshift({...body,at:Date.UTC(2026,11,1),until:report.until,revision:report.revision});
      }
      return route.fulfill({json:report});
    }
    unexpected.push(url.pathname);return route.abort();
  });
  async function open(path){
    await page.goto('https://fixture.test'+path);
    await page.addStyleTag({content:bundle.outputFiles.find(f=>f.path.endsWith('.css')).text});
    await page.addScriptTag({content:bundle.outputFiles.find(f=>f.path.endsWith('.js')).text});
  }
  await open('/');
  const question=page.getByRole('textbox');
  await question.fill('원래 질문');await page.getByRole('button',{name:'무료 질문하기'}).click();
  await page.getByText('격리 답변').waitFor();await question.fill('다음 질문 초안');
  await page.getByRole('button',{name:'다시 생성'}).click();
  await page.waitForFunction(()=>!document.querySelector('textarea').disabled);
  assert.equal(await question.inputValue(),'다음 질문 초안');
  assert.deepEqual(calls.map(c=>c.query),['원래 질문','원래 질문']);assert.notEqual(calls[0].requestId,calls[1].requestId);
  await open('/admin');
  await page.getByLabel('회원 ID').fill(report.member);await page.getByRole('button',{name:'조회',exact:true}).click();
  await page.getByText(/오늘 4회/).waitFor();await page.getByLabel('정지 기간').selectOption('custom');
  await page.getByLabel('일수').fill('9');await page.getByLabel('사유').fill('합성 정지 사유');
  await page.getByRole('button',{name:'AI 이용 정지'}).click();await page.getByText(/AI 정지 만료/).waitFor();
  await page.getByLabel('사유').fill('합성 해제 사유');await page.getByRole('button',{name:'정지 해제'}).click();
  await page.getByText('AI 이용 가능',{exact:true}).waitFor();assert.equal(await page.locator('ol li').count(),2);
  assert.deepEqual(controls.map(c=>[c.action,c.days,c.revision]),[['suspend',9,0],['release',0,1]]);
  assert.deepEqual(unexpected,[]);console.log('PASS Chromium isolated free regeneration, preserved draft, admin usage, custom suspension, release and history');
}finally{await browser.close();}
