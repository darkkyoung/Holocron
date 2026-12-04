// Run with both checkouts on the same machine, using the candidate's installed
// dependencies. Only loopback, public synthetic snapshots and a controlled test clock are used.
// RACING_CHROME selects a Chromium binary; omit it to use Playwright's installed version.
// RACING_BENCH_DELAY_MS sets server response delay; measured RTT includes local transport.
// RACING_BENCH_INTERMEDIATE adds the PR #25 checkout to compare v103, PR #25
// and the candidate under the same conditions. The three-arm experiment measures
// the regular broadcast route's schedule lookup with an isolated SQLite database.
// RACING_BENCH_SEGMENTS=1 compares two segment viewers via that same gateway and database.
// RACING_BENCH_GPU=native leaves GPU choice to the browser; consult its adapter in the report.
// RACING_BENCH_STAGE=gold measures the same v0.14 main-race effect with all eight racers.
// Both viewers use the same production React profiling bundle. The instrumentation adds some
// overhead to both arms; GPU and submission times do not include the same stages of a frame.
// The UI is warm when the timed segment begins. The source holds the same pose during warm-up,
// so the first sample includes interpolation startup. No frame or comparison is discarded.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {availableParallelism,cpus} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {loadTestModules} from '../test-module-loader.mjs';

if (!process.argv[2]) throw Error('Run from the candidate: node scripts/racing/benchmark-viewer.mjs BASE_CHECKOUT [OUTPUT.json]');
const candidate=process.cwd(), baseline=resolve(process.argv[2]), output=process.argv[3];
const intermediate=process.env.RACING_BENCH_INTERMEDIATE?resolve(process.env.RACING_BENCH_INTERMEDIATE):null;
const segmentPair=process.env.RACING_BENCH_SEGMENTS==='1';
assert(!(intermediate&&segmentPair),'Select either a three-arm comparison or a segment pair');
const useGateway=Boolean(intermediate)||segmentPair;
const require=createRequire(import.meta.url), esbuild=createRequire(require.resolve('wrangler'))('esbuild');
const {chromium}=require('@playwright/test');
const probePath=fileURLToPath(new URL('benchmark-webgl-probe.mjs',import.meta.url));
const depModules=join(candidate,'node_modules');
const duration=10000, hour=3600000, width=832, height=468;
const simulatedRTT=Number(process.env.RACING_BENCH_DELAY_MS??165);
assert(Number.isFinite(simulatedRTT)&&simulatedRTT>=0&&simulatedRTT<=1000,'RACING_BENCH_DELAY_MS must be 0..1000');
const stage=process.env.RACING_BENCH_STAGE??'qualifying';
assert(['qualifying','gold'].includes(stage),'Expected qualifying or gold');
const stamp=Date.parse('2090-01-02T12:00:00Z');
const raceId='manual:2090-01-02';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const roots=intermediate?[baseline,intermediate,candidate]:[baseline,candidate];
const locks=await Promise.all(roots.map(root=>readFile(join(root,'pnpm-lock.yaml'))));
assert.equal(new Set(locks.map(sha)).size,1,'All revisions must use identical dependencies');
const paths=['lib/racing/phase3a/engine.ts','lib/racing-broadcast/projection.ts','lib/racing/phase3a/domain.ts'];
// A restoration candidate must consume records produced by the baseline pack format.
if(segmentPair)process.chdir(baseline);
const domain=await loadTestModules(paths);
process.chdir(candidate);
const viewingPair=process.env.RACING_BENCH_VIEWING==='1';
const presentationPair=viewingPair||process.env.RACING_BENCH_PRESENTATION==='1';
assert(!presentationPair||segmentPair);
const additions=presentationPair?await loadTestModules(['lib/racing-manual/presentation.ts']):null;
const enriched=additions?.modules['lib/racing-manual/presentation.ts'];
let pack,updatedPack,slot,offset;
try{
  const [engine,projection,roster]=paths.map(p=>domain.modules[p]);
  const q=engine.qualify('phase-6g-qualifying-benchmark',10);
  const entries=roster.roster().map(({id,name,color})=>({slot:id,id,name,color}));
  const rows=[],extra=[];
  if(stage==='qualifying'){
    const first=q.runs[0];slot=first.id;offset=first.startMs+(useGateway?8000:3000)-hour;
    assert(first.finishMs>offset+hour+duration,'Pick an uninterrupted active qualifier');
    for(let ms=first.startMs;ms<=first.startMs+30000;ms+=250) {rows.push([ms-hour,projection.qualifying(q,ms,false)]);if(enriched)extra.push([ms-hour,enriched.qualifyingShot(q,ms)]); }
  }else{
    const meeting=engine.main('phase-6g-effects-0',10,q);
    const event=meeting.ultimates.find(u=>u.type==='gold');
    assert(event,'Golden effect fixture drifted');
    slot=event.id;offset=event.startTick*meeting.race.config.tickMs-1000;
    for(let ms=offset-(segmentPair?8000:3000);ms<=offset+30000;ms+=250) {rows.push([ms,projection.mainShot(meeting,ms,false)]);if(enriched)extra.push([ms,enriched.raceShot(meeting,ms,false)]); }
  }
  const blocks=[];
  for(let i=0;i<rows.length;i+=32) blocks.push({at:rows[i][0],data:gzipSync(JSON.stringify(rows.slice(i,i+32))).toString('base64')});
  pack={mode:'manual-premiere-v1',packId:sha(JSON.stringify(rows)),entries,
    races:[{id:raceId,start:stamp,end:600000,podiumAt:500000,blocks}]};
  if(enriched){
    const updated=[];
    for(let i=0;i<extra.length;i+=32)updated.push({at:extra[i][0],data:gzipSync(JSON.stringify(extra.slice(i,i+32))).toString('base64')});
    updatedPack={...pack,mode:'manual-premiere-v2',packId:sha(JSON.stringify(extra)),races:[{...pack.races[0],blocks:updated}]};
  }
}finally{await domain.dispose();await additions?.dispose();}

async function sources(root){
  const entry=`import React,{Profiler} from 'react';
import {createRoot} from 'react-dom/profiling';
import Viewer from ${JSON.stringify(join(root,'app/racing/viewer.tsx'))};
createRoot(document.getElementById('root')).render(<Profiler id="viewer" onRender={()=>{if(window.bench.active)window.bench.commits++}}><Viewer manual diagnostics /></Profiler>);`;
  const client=await esbuild.build({stdin:{contents:entry,loader:'tsx',resolveDir:candidate},
    bundle:true,write:false,outdir:'bench',nodePaths:[depModules],jsx:'automatic',
    tsconfig:join(root,'tsconfig.json'),define:{'process.env.NODE_ENV':'"production"'},
    plugins:[{name:'measure-webgl-submissions',setup(build){
      build.onResolve({filter:/^three$/},args=>args.importer.endsWith('/live-scene.ts')?{path:probePath}:undefined);
    }}]});
  const readerEntry=`export {manualReader} from ${JSON.stringify(join(root,'lib/racing-manual/reader.ts'))};
    export {readSchedule, scheduledPack} from ${JSON.stringify(join(root,'lib/racing-manual/schedule.ts'))};
    export {gateway} from ${JSON.stringify(join(root,'lib/racing-broadcast/gateway.ts'))};`;
  const server=await esbuild.build({stdin:{contents:readerEntry,resolveDir:root},platform:'node',format:'esm',
    bundle:true,write:false,nodePaths:[depModules],define:{__MANUAL_PREMIERE__:'null'}});
  const readerModule=await import('data:text/javascript;base64,'+Buffer.from(server.outputFiles[0].text).toString('base64'));
  const bundleSha256=sha(Buffer.concat([...client.outputFiles,...server.outputFiles].map(file=>file.contents)));
  return {bundleSha256,script:client.outputFiles.find(f=>f.path.endsWith('.js')).text,
    css:client.outputFiles.find(f=>f.path.endsWith('.css')).text,...readerModule};
}
const html=`<!doctype html><html lang="ko"><meta charset=utf-8><link rel="stylesheet" href="/watch.css"><div id="root"></div><script src="/watch.js"></script></html>`;
const qtile=(v,p)=>v.length?Number([...v].sort((a,b)=>a-b)[Math.max(0,Math.ceil(v.length*p)-1)].toFixed(2)):null;
const stat=v=>({n:v.length,p50:qtile(v,.5),p95:qtile(v,.95),max:qtile(v,1)});
const gaps=v=>v.slice(1).map((n,i)=>n-v[i]);
async function run(browser,code,label,input) {
  let begin=null;
  let sampleEnded=false;
  const delivered=[],responses=[],serverErrors=[];
  const db=new DatabaseSync(':memory:');
  db.exec('CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  let selects=0;
  // Only the first(column) interface the production readSchedule uses is needed.
  const adapter={prepare(sql){return {bind(key){return {async first(column){
    selects++;
    return db.prepare(sql).get(key)?.[column]??null;
  }}}}}};
  const now=()=>stamp+offset+Math.round(begin===null?0:performance.now()-begin);
  const reader=code.manualReader(input,now);
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      if(url.pathname==='/api/racing/watch'){
        await new Promise(r=>setTimeout(r,simulatedRTT));
        const request=new Request(url.href), readStart=selects, cpuStart=process.cpuUsage(), wallStart=performance.now();
        let activeReader=reader;
        if(useGateway){
          const {schedule}=await code.readSchedule(adapter,input);
          activeReader=code.manualReader(code.scheduledPack(input,schedule),now);
        }
        const answer=useGateway?await code.gateway(request,activeReader):await reader.fetch(request);
        const body=await answer.text(), wallMs=performance.now()-wallStart, cpu=process.cpuUsage(cpuStart);
        if(begin!==null&&!sampleEnded&&!url.searchParams.has('archive')){
          assert(answer.ok,'Unexpected broadcast HTTP status '+answer.status);
          const snapshot=JSON.parse(body);
          const rows=snapshot.frames??[[useGateway?(snapshot.sampleAt??snapshot.offset):snapshot.offset,snapshot]];
          if (label==='segments'||segmentPair) assert.equal(snapshot.kind,'live','Candidate must use the segment endpoint');
          assert(!url.searchParams.has('segment')||snapshot.kind==='live','Expected a released live window');
          responses.push({body,bytes:Buffer.byteLength(body),frames:rows.length,selects:selects-readStart,
            cpuMs:(cpu.user+cpu.system)/1000,wallMs});
          // Overlapping segments intentionally contain repeated timestamps.
          for(const [at,shot] of rows){
            const racer=shot.riders?.find(r=>r.slot===slot);
            if(racer?.x!==undefined&&(!delivered.length||at>delivered.at(-1).at))
              delivered.push({at,x:racer.x,z:racer.z,cue:shot.cue?.kind??null});
          }
        }
        res.writeHead(answer.status,Object.fromEntries(answer.headers));return res.end(body);
      }
      const files={'/':['text/html',html],'/watch.js':['application/javascript',code.script],
        '/watch.css':['text/css',code.css+` .live-gl{width:${width}px!important;height:${height}px!important;aspect-ratio:auto}`]};
      const resource=files[url.pathname];
      if(!resource){res.writeHead(404);return res.end();}
      res.setHeader('content-type',resource[0]);res.end(resource[1]);
    }catch(error){serverErrors.push(String(error));res.writeHead(500);res.end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');const origin='http://127.0.0.1:'+server.address().port;
  const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1});
  try{
    const page=await ctx.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(index=>{
      const bench=window.bench={active:false,slotIndex:index,frames:[],motion:[],turns:[],turnDegrees:[],cameraDegrees:[],cpu:[],renderTask:[],gpu:[],
        calls:[],triangles:[],geometryCounts:[],textureCounts:[],sizes:new Set(),targetInstances:0,commits:0,requests:[],rtt:[]};
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>raf(ts=>{
        const count=bench.frames.length, started=performance.now();
        try { callback(ts); }
        finally { if(bench.active&&bench.frames.length!==count) bench.renderTask.push(performance.now()-started); }
      });
      const original=window.fetch.bind(window);
      window.fetch=async(...args)=>{
        const start=performance.now(), response=await original(...args);
        if(bench.active&&String(args[0]).startsWith('/api/racing/watch?')&&!String(args[0]).includes('archive')){
          bench.requests.push(start);bench.rtt.push(performance.now()-start);
        }
        return response;
      };
    },pack.entries.findIndex(e=>e.slot===slot));
    await page.goto(origin);await page.getByLabel('중계 대상').selectOption(slot);
    await page.getByLabel('시점').selectOption('chase');
    await page.waitForFunction(()=>Number(document.querySelector('.live-gl')?.dataset.frames)>3);
    if(segmentPair&&(label==='hud'||presentationPair)){
      await page.getByRole('complementary',{name:'중계 순위표'}).waitFor({state:'visible'});
      await page.locator(stage==='qualifying'?'.qualifying-chip':'.lap-hud').waitFor({state:'visible'});
    }
    const diagnostics=page.locator('summary').filter({hasText:'관리자 성능 진단'});
    if(await diagnostics.count()){
      await diagnostics.click();
      await page.getByLabel('그래픽 품질').selectOption('high');
      await diagnostics.click();
    }
    begin=performance.now();
    const raw=await page.evaluate(async ms=>{
      const p=window.bench,start=performance.now();p.active=true;
      await new Promise(r=>setTimeout(r,ms));p.active=false;
      return {...p,sizes:[...p.sizes],elapsed:performance.now()-start,
        jsHeapBytes:performance.memory?.usedJSHeapSize??null};
    },duration);
    sampleEnded=true;
    let copyVerified=false, copiedMotion=null;
    if(await diagnostics.count()){
      await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin});
      await diagnostics.click();await page.getByRole('button',{name:'성능 진단 복사'}).click();
      const copied=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()));
      assert.equal(copied.format,'holocron-racing-performance-v1');
      assert(copied.fps>0&&copied.requestRoundTripMs.n>0&&copied.renderer,'Incomplete diagnostics');
      copyVerified=true;
      copiedMotion={mode:copied.interpolation??null,bufferMs:copied.bufferMs??null,
        sampleGapMs:copied.sampleGapMs??null};
    }
    assert.equal(serverErrors.length,0,serverErrors.join('\n'));
    assert(responses.length>0,'No broadcast responses in the timed window');
    assert(!errors.length,errors.join('\n'));assert(raw.frames.length>1&&raw.motion.length>0,'No moving rendered subject');
    assert.deepEqual(raw.sizes,[width+'x'+height],'Pixel budgets differ; set a fixed DPR/profile before comparing');
    const arrivals=delivered.slice(1).map((p,i)=>({dt:p.at-delivered[i].at,
      distance:Math.hypot(p.x-delivered[i].x,p.z-delivered[i].z)}));
    const network={requests:responses.length,bodyBytes:responses.reduce((n,r)=>n+r.bytes,0),
      gzipEstimatedBodyBytes:responses.reduce((n,r)=>n+gzipSync(r.body).length,0),
      bodyBytesPerResponse:stat(responses.map(r=>r.bytes)),rowsPerResponse:stat(responses.map(r=>r.frames)),
      uniqueRiderFrames:delivered.length,scheduleSelects:responses.reduce((n,r)=>n+r.selects,0),
      nodeCpuMsPerResponse:stat(responses.map(r=>r.cpuMs)),nodeCpuMsTotal:+responses.reduce((n,r)=>n+r.cpuMs,0).toFixed(2),
      handlerWallMs:stat(responses.map(r=>r.wallMs))};
    return {label,...(useGateway?{network,copiedMotion}:{}),copyVerified,adapter:raw.adapter,softwareRendererReported:/swiftshader|llvmpipe|software raster/i.test(raw.adapter),device:raw.device,sizes:raw.sizes,elapsedMs:Math.round(raw.elapsed),
      frames:raw.frames.length,fps:+(1000*raw.frames.length/raw.elapsed).toFixed(2),frameGapMs:stat(gaps(raw.frames)),
      positionChanges:raw.motion.length,positionChangesPerSecond:+(1000*raw.motion.length/raw.elapsed).toFixed(2),
      positionChangeGapMs:stat(gaps(raw.motion)),yawChanges:raw.turns.length,yawIncrementDegrees:stat(raw.turnDegrees),cameraIncrementDegrees:stat(raw.cameraDegrees),
      samplesWithEffect:delivered.filter(row=>row.cue!==null).length,
      receivedOffsetStepMs:stat(arrivals.map(x=>x.dt)),receivedDistance:stat(arrivals.map(x=>x.distance)),
      priorSnapConditions:{intervalOver800:arrivals.filter(x=>x.dt>800).length,distanceAtLeast60:arrivals.filter(x=>x.distance>=60).length},
      renderRafCpuMs:stat(raw.renderTask),submissionCpuMs:stat(raw.cpu),
      gpuQueryMs:stat(raw.gpu),drawCalls:stat(raw.calls),triangles:stat(raw.triangles),
      geometries:stat(raw.geometryCounts),textures:stat(raw.textureCounts),jsHeapBytes:raw.jsHeapBytes,
      reactProfilerCommits:raw.commits,trackedCarInstances:raw.targetInstances,
      requestGapMs:stat(gaps(raw.requests)),rttToHeadersMs:stat(raw.rtt)};
  }finally{await ctx.close();server.closeAllConnections();await new Promise(r=>server.close(r));db.close();}
}
const requestedGpu=process.env.RACING_BENCH_GPU??'software';
assert(['native','software'].includes(requestedGpu),'RACING_BENCH_GPU must be native or software');
const gpuArgs=requestedGpu==='software'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[];
const compiled=await Promise.all(roots.map(sources));
const labels=viewingPair?['pr29','player']:intermediate?['v103','pr25','segments']:presentationPair?['pr28','presentation']:segmentPair?['pr26','hud']:['before','after'];
async function compareReleasedWindows() {
  const checks=[];
  for(let elapsed=0;elapsed<=duration;elapsed+=2000){
    const now=()=>stamp+offset+elapsed;
    const query=new Request('http://localhost/api/racing/watch?segment=live&race='+raceId);
    const bodies=await Promise.all(compiled.map(async (code,i)=>{
      const response=await code.gateway(query,code.manualReader(((viewingPair||i)&&updatedPack)||pack,now));
      assert.equal(response.status,200);
      const raw=await response.text(),window=JSON.parse(raw);
      assert.equal(window.kind,'live');
      assert(window.frames.length>0&&window.frames.every(([at])=>at<=now()-stamp));
      return raw;
    }));
    checks.push({elapsedMs:elapsed,identical:bodies[0]===bodies[1],bytes:bodies.map(body=>Buffer.byteLength(body))});
  }
  return checks;
}
const fixedWindowChecks=segmentPair?await compareReleasedWindows():undefined;
const arms=labels.map((label,i)=>[label,compiled[i]]);
const headed=process.env.RACING_BENCH_HEADED==='1';
const browser=await chromium.launch({headless:!headed,...(process.env.RACING_CHROME?{executablePath:process.env.RACING_CHROME}:{}),
  args:[...gpuArgs,'--enable-precise-memory-info']});
function steadyStateModel(results) {
  return labels.map(label=>{
    const samples=results.filter(result=>result.label===label);
    const seconds=samples.reduce((n,r)=>n+r.elapsedMs,0)/1000;
    const rate=field=>samples.reduce((n,r)=>n+r.network[field],0)/seconds;
    const round=n=>Number(n.toFixed(2));
    return {label,seconds,viewers:[1,10,100,1000].map(viewers=>({viewers,
      requestsPerSecond:round(viewers*rate('requests')),
      scheduleSelectsPerSecond:round(viewers*rate('scheduleSelects')),
      bytesPerSecond:round(viewers*rate('bodyBytes')),
      estimatedGzipBytesPerSecond:round(viewers*rate('gzipEstimatedBodyBytes')),
      nodeCpuMsPerSecond:round(viewers*rate('nodeCpuMsTotal'))}))};
  });
}
try{
  const results=[];
  for(const [label,code] of [...arms,...arms.toReversed()]){
    const result=await run(browser,code,label,viewingPair||label==='presentation'?updatedPack:pack); results.push(result);
    console.error(label,result.fps,'drawn fps,',result.positionChangesPerSecond,'position changes/s');
  }
  const report={fixedWindowChecks,fixtureDigest:viewingPair?updatedPack.packId:pack.packId,instrumentedBundleSha256:Object.fromEntries(arms.map(([label,code])=>[label,code.bundleSha256])),
    platform:process.platform+' '+process.arch,cpuModel:cpus()[0]?.model??null,logicalCPUs:availableParallelism(),stage,camera:'chase',width,height,dpr:1,simulatedResponseDelayMs:simulatedRTT,
    browser:browser.version(),headed,node:process.version,rendererRequested:requestedGpu,durationMs:duration,results,
    ...(intermediate?{steadyStateLinearModel:steadyStateModel(results)}:{})};
  const json=JSON.stringify(report,null,2)+'\n';
  if(output)await writeFile(output,json);else process.stdout.write(json);
}finally{await browser.close();}
