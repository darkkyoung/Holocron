import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

let assertions=0;
function check(value,message){assert.ok(value,message);assertions++;}
function equal(actual,expected,message){assert.equal(actual,expected,message);assertions++;}

async function source(path){return readFile(new URL(path,import.meta.url),'utf8');}
async function transpile(path,replacements={}){
  let output=ts.transpileModule(await source(path),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  for(const [specifier,url] of Object.entries(replacements))output=output.replaceAll(`'${specifier}'`,`'${url}'`).replaceAll(`"${specifier}"`,`"${url}"`);
  return `data:text/javascript;base64,${Buffer.from(output).toString('base64')}`;
}

const authUrl=await transpile('../lib/collection/scheduler-auth.ts');
const auth=await import(authUrl);
const scheduleUrl=await transpile('../lib/collection/schedule-settings.ts');
const schedule=await import(scheduleUrl);
equal(schedule.parseCollectionSchedule(null).intervalHours,6,'missing collection schedule defaults to six hours');
equal(schedule.normalizeCollectionSchedule({intervalHours:3}).intervalHours,3,'supported interval is preserved');
equal(schedule.normalizeCollectionSchedule({intervalHours:5}).intervalHours,6,'unsupported interval falls back safely');
for(const hours of [1,2,3,6,12,24])check(schedule.isCollectionIntervalHours(hours),`${hours} hours is an allowed collection interval`);
for(const hours of [0,5,48,'3'])check(!schedule.isCollectionIntervalHours(hours),`${String(hours)} is rejected as an unsupported collection interval`);
equal(schedule.isScheduledCollectionDue(new Date('2026-09-28T06:00:00Z'),'2026-09-28T03:00:00Z',3),true,'collection becomes due when the interval elapses');
equal(schedule.isScheduledCollectionDue(new Date('2026-09-28T05:59:59Z'),'2026-09-28T03:00:00Z',3),false,'collection remains skipped before the interval elapses');
equal(auth.authorizeScheduler(null,'server-secret'),'unauthorized','missing Authorization is rejected');
equal(auth.authorizeScheduler('Bearer wrong','server-secret'),'unauthorized','wrong bearer token is rejected');
equal(auth.authorizeScheduler('Bearer server-secret','server-secret'),'authorized','correct bearer token is accepted');
equal(auth.authorizeScheduler('Bearer server-secret',undefined),'unconfigured','missing server secret fails closed');

async function endpointModule(secret,runSource='export async function runCollection(){return {status:"success",count:2,startedAt:"2026-09-26T09:17:00.000Z",finishedAt:"2026-09-26T09:18:00.000Z"}}',scheduleRepoSource='export async function scheduledCollectionGate(){return {due:true,intervalHours:6,nextDueAt:null}};export async function markScheduledCollectionCompleted(){}'){
  const envSource=`export const env=${secret===undefined?'{}':JSON.stringify({HOLOCRON_SCHEDULER_SECRET:secret})}`;
  const envUrl='data:text/javascript;base64,'+Buffer.from(envSource).toString('base64');
  const runStub='data:text/javascript;base64,'+Buffer.from(runSource).toString('base64');
  const scheduleRepoStub='data:text/javascript;base64,'+Buffer.from(scheduleRepoSource).toString('base64');
  const cacheStub='data:text/javascript;base64,'+Buffer.from('export function invalidatePublicNewsCache(){}').toString('base64');
  return import(await transpile('../app/api/scheduled/collect/route.ts',{
    'cloudflare:workers':envUrl,
    '@/lib/collection/scheduler-auth':authUrl,
    '@/lib/collection/run':runStub,
    '@/lib/collection/schedule-settings-repository':scheduleRepoStub,
    '@/lib/public-cache':cacheStub,
  }));
}

const unconfiguredEndpoint=await endpointModule(undefined,'export async function runCollection(){throw new Error("must not collect")}');
equal((await unconfiguredEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST'}))).status,503,'missing server secret returns 503');
const protectedEndpoint=await endpointModule('server-secret','export async function runCollection(){throw new Error("must not collect")}');
equal((await protectedEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST'}))).status,401,'missing token returns 401');
equal((await protectedEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST',headers:{Authorization:'Bearer wrong'}}))).status,401,'wrong token returns 401');
equal((await protectedEndpoint.GET()).status,405,'GET returns 405 without collecting');
const workingEndpoint=await endpointModule('server-secret');
const accepted=await workingEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST',headers:{Authorization:'Bearer server-secret'}}));
equal(accepted.status,200,'correct token invokes scheduled collection');
equal((await accepted.json()).status,'success','successful endpoint returns a safe run status');
const nonDueEndpoint=await endpointModule('server-secret','export async function runCollection(){throw new Error("collector must not run before interval")}','export async function scheduledCollectionGate(){return {due:false,intervalHours:3,nextDueAt:"2026-09-28T06:00:00.000Z"}};export async function markScheduledCollectionCompleted(){throw new Error("skip must not update state")}');
const nonDueResponse=await nonDueEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST',headers:{Authorization:'Bearer server-secret'}}));
const nonDueBody=await nonDueResponse.json();
equal(nonDueBody.status,'skipped','non-due scheduler check returns skipped');
equal(nonDueBody.reason,'schedule_interval_not_elapsed','non-due scheduler check returns the stable interval reason');
equal(nonDueBody.intervalHours,3,'skip response reports the configured interval');
globalThis.__holocronScheduleMarks=[];
const partialEndpoint=await endpointModule('server-secret','export async function runCollection(){return {status:"partial",count:1,startedAt:"2026-09-28T06:00:00.000Z",finishedAt:"2026-09-28T06:01:00.000Z"}}','export async function scheduledCollectionGate(){return {due:true,intervalHours:6,nextDueAt:null}};export async function markScheduledCollectionCompleted(value){globalThis.__holocronScheduleMarks.push(value)}');
equal((await partialEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST',headers:{Authorization:'Bearer server-secret'}}))).status,200,'partial scheduled collection completes safely');
equal(globalThis.__holocronScheduleMarks[0],'2026-09-28T06:01:00.000Z','success-like completion advances schedule state');
const failedEndpoint=await endpointModule('server-secret','export async function runCollection(){throw new Error("fixture failure")}','export async function scheduledCollectionGate(){return {due:true,intervalHours:6,nextDueAt:null}};export async function markScheduledCollectionCompleted(value){globalThis.__holocronScheduleMarks.push(value)}');
equal((await failedEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST',headers:{Authorization:'Bearer server-secret'}}))).status,500,'failed scheduled collection returns an error');
equal(globalThis.__holocronScheduleMarks.length,1,'failed scheduled collection does not advance schedule state');

const stubCollect='data:text/javascript;base64,'+Buffer.from('export async function collect(){throw new Error("default collector must be replaced")};').toString('base64');
const stubRepository='data:text/javascript;base64,'+Buffer.from('export async function acquireCollectionLock(){return false};export async function releaseCollectionLock(){};export async function saveCollectionRun(){};').toString('base64');
const stubHealthRepository='data:text/javascript;base64,'+Buffer.from('export async function updateCollectionHealth(){};').toString('base64');
const stubImages='data:text/javascript;base64,'+Buffer.from('export const AUTO_SWNN_IMAGE_BUDGET_MS=30000;export async function recoverAutomaticSwnnImages(){throw new Error("replace recovery")}').toString('base64');
const signalsUrl=await transpile('../lib/observability/runtime-signals.ts');
const observedCodes=[];
(await import(signalsUrl)).installRuntimeSignals({record:code=>observedCodes.push(code),disabled(){}});
const runUrl=await transpile('../lib/collection/run.ts',{'../observability/runtime-signals':signalsUrl,'@/lib/collect':stubCollect,'./run-repository':stubRepository,'./health-repository':stubHealthRepository,'./image-recovery':stubImages});
const runner=await import(runUrl);
equal(runner.COLLECTION_LOCK_LEASE_MS,20*60*1000,'lease duration is twenty minutes');

function result(overrides={}){
  return {ok:true,count:2,repaired:0,activeSources:1,sources:[{duplicate:3,sourceFailure:'',aiFailure:0,processingFailure:0,persistenceFailure:0}],localization:{candidates:0,succeeded:0,failed:0,skipped:0,deferred:0,report:[]},report:['done'],...overrides};
}
function harness(collect=async()=>result()){
  let lock=null;let time=Date.parse('2026-09-26T09:17:00Z');const saved=[],healthUpdates=[];let ownerIndex=0;
  const repo={
    async acquire(owner,trigger,acquiredAt,expiresAt){if(!lock||lock.expiresAt<=acquiredAt){lock={owner,trigger,expiresAt};return true;}return false;},
    async release(owner){if(lock?.owner===owner)lock=null;},
    async save(metadata){saved.push(structuredClone(metadata));},
  };
  return {saved,healthUpdates,repo,get lock(){return lock;},advance(ms){time+=ms;},deps:{collect,recoverImages:async()=>{throw new Error("unexpected image recovery")},...repo,updateHealth:async(value,checkedAt)=>healthUpdates.push({value,checkedAt}),now:()=>new Date(time),createOwner:()=>`owner-${++ownerIndex}`}};
}

const manual=harness();
const manualResult=await runner.runCollectionWith('manual',manual.deps);
equal(manualResult.status,'success','manual run acquires an empty lock');
equal(manualResult.trigger,'manual','manual trigger is persisted');
equal(manualResult.duplicateCount,3,'existing duplicate count is preserved');
equal(manual.lock,null,'successful run releases the lock');
check(manual.saved.some(item=>item.status==='running'),'run start metadata is stored');
equal(manual.saved.at(-1).status,'success','successful final metadata is stored');
equal(manual.healthUpdates.length,1,'successful normal collection updates source health once');

const scheduled=harness();
const scheduledResult=await runner.runCollectionWith('scheduled',scheduled.deps);
equal(scheduledResult.status,'success','scheduled run acquires an empty lock');
equal(scheduled.saved.at(-1).trigger,'scheduled','scheduled trigger is persisted');

let releaseCollector;
let signalStarted;
const started=new Promise(resolve=>{signalStarted=resolve;});
const concurrent=harness(async()=>{signalStarted();await new Promise(resolve=>{releaseCollector=resolve;});return result();});
const activeManual=runner.runCollectionWith('manual',concurrent.deps);
await started;
const skippedScheduled=await runner.runCollectionWith('scheduled',concurrent.deps);
equal(skippedScheduled.status,'skipped','manual active makes scheduled run skip');
equal(skippedScheduled.reason,'collection_in_progress','contention has a stable reason');
releaseCollector();await activeManual;

let releaseScheduled;
let signalScheduled;
const scheduledStarted=new Promise(resolve=>{signalScheduled=resolve;});
const reverse=harness(async()=>{signalScheduled();await new Promise(resolve=>{releaseScheduled=resolve;});return result();});
const activeScheduled=runner.runCollectionWith('scheduled',reverse.deps);
await scheduledStarted;
const skippedManual=await runner.runCollectionWith('manual',reverse.deps);
equal(skippedManual.status,'skipped','scheduled active makes manual run skip');
check(skippedManual.report[0].includes('다른 수집 작업'),'manual contention message is understandable');
releaseScheduled();await activeScheduled;

const stale=harness();
await stale.repo.acquire('dead-owner','scheduled','2026-09-26T08:00:00.000Z','2026-09-26T09:00:00.000Z');
const reclaimed=await runner.runCollectionWith('manual',stale.deps);
equal(reclaimed.status,'success','expired stale lock can be reclaimed');

const failed=harness(async()=>{throw new Error('fixture failure');});
await assert.rejects(()=>runner.runCollectionWith('scheduled',failed.deps),/fixture failure/);assertions++;
equal(failed.lock,null,'failed run releases its owned lock');
equal(failed.saved.at(-1).status,'failed','failed metadata is stored');
equal(failed.healthUpdates.length,0,'collector crash preserves the previous source health snapshot');

equal(observedCodes.join(','),'COLLECTION_FAILED','successful and skipped runs stay quiet, collector crash emits one reviewed code');
const partial=harness(async()=>result({localization:{...result().localization,failed:1}}));
equal((await runner.runCollectionWith('scheduled',partial.deps)).status,'partial','partial collection result preserves the original status');
equal(observedCodes.at(-1),'COLLECTION_PARTIAL','partial collection emits an operational warning');
const stateFailure=harness();
await runner.runCollectionWith('scheduled',{...stateFailure.deps,updateHealth:async()=>{throw Error('private fixture');}});
equal(observedCodes.at(-1),'COLLECTION_STATE_FAILED','lost health update emits a distinct event');

const ownership=harness();
await ownership.repo.acquire('old-owner','manual','2026-09-26T08:00:00.000Z','2026-09-26T09:00:00.000Z');
await ownership.repo.acquire('new-owner','scheduled','2026-09-26T09:17:00.000Z','2026-09-26T09:37:00.000Z');
await ownership.repo.release('old-owner');
equal(ownership.lock.owner,'new-owner','old owner cannot release a newer lease');

const endpoint=await source('../app/api/scheduled/collect/route.ts');
const manageService=await source('../lib/admin/service.ts');
const collectSource=await source('../lib/collect.ts');
const lockRepository=await source('../lib/collection/run-repository.ts');
const workflow=await source('../.github/workflows/scheduled-collection.yml');
const panel=await source('../app/admin/panel.tsx');
const rail=await source('../components/admin/admin-operations.tsx');

check(/export async function GET\(\).*405/.test(endpoint),'GET cannot trigger collection');
check(/authorizeScheduler\(request\.headers\.get\('authorization'\),secret\)/.test(endpoint),'endpoint checks the Authorization header');
check(/runCollection\('scheduled'\)/.test(endpoint),'scheduled endpoint uses the shared runner');
check(!endpoint.includes('/api/manage'),'scheduler never calls the admin HTTP endpoint');
check(!endpoint.includes('HOLOCRON_ADMIN_'),'scheduler does not reuse administrator credentials');
check(/action==='collect'[\s\S]{0,100}runCollection\('manual'\)/.test(manageService),'manual collection uses the shared runner');
check(!/setting\('last_collection'/.test(collectSource),'collector no longer duplicates run metadata persistence');
check(/INSERT INTO collection_locks[\s\S]*ON CONFLICT\(name\) DO UPDATE[\s\S]*WHERE collection_locks\.expires_at<=\?/.test(lockRepository),'lock acquisition is one atomic SQLite statement');
check(/DELETE FROM collection_locks WHERE name=\? AND owner=\?/.test(lockRepository),'release verifies the lease owner');
check(/schedule:[\s\S]*cron: '17 \* \* \* \*'/.test(workflow),'workflow checks the deployed production scheduler gate every hour');
check(/workflow_dispatch:/.test(workflow),'workflow supports manual dispatch');
check(/permissions:[\s\S]*contents: read/.test(workflow),'workflow has read-only repository permission');
check(/secrets\.HOLOCRON_SCHEDULER_SECRET/.test(workflow),'workflow reads only the scheduler repository secret');
check(/--request POST/.test(workflow),'workflow uses POST');
check(/--max-redirs 0/.test(workflow),'workflow refuses redirects');
check(workflow.includes('https://holocron-korea.hyperspace0729.chatgpt.site/api/scheduled/collect'),'workflow targets the canonical production endpoint');
check(!/OPENAI_API_KEY|HOLOCRON_ADMIN_PASSWORD/.test(workflow),'workflow contains no application or admin secret');
check(!workflow.includes('checkout'),'scheduled job does not checkout or build the application');
check(/lastCollection/.test(panel)&&/자동 수집/.test(rail)&&/수동 수집/.test(rail),'admin UI distinguishes scheduled and manual last runs');
check(/collectionIntervalHours/.test(panel)&&/set-collection-interval/.test(panel),'admin panel persists the selected collection interval');
check(/1,2,3,6,12,24/.test(rail)&&/자동 수집 주기/.test(rail),'admin UI exposes bounded interval presets');
check(/set-collection-interval/.test(manageService)&&/saveCollectionScheduleSettings/.test(manageService),'admin service validates and stores collection schedule changes');
check(/schedule_interval_not_elapsed/.test(endpoint),'scheduled endpoint can safely skip checks before the configured interval');
check(!endpoint.includes('server-secret'),'test secret is not present in endpoint source');

console.log(`Scheduled collection: ${assertions} assertions passed`);
for(const failure of [{primaryFailure:'HTTP 503'},{backfillFailures:1}]){
 const h=harness(async()=>result({sources:[{...result().sources[0],...failure}]}));
 equal((await runner.runCollectionWith('manual',h.deps)).status,'partial','supplemental/primary failure is not reported as complete success');
}
const allFailed=harness(async()=>result({sources:[{...result().sources[0],sourceFailure:'HTTP 403'}]}));
equal((await runner.runCollectionWith('scheduled',allFailed.deps)).status,'failed','all sources failing is a failed collection');
const allSourcesFailedEndpoint=await endpointModule('server-secret','export async function runCollection(){return {status:"failed",count:0}}','export async function scheduledCollectionGate(){return {due:true,intervalHours:6,nextDueAt:null}};export async function markScheduledCollectionCompleted(){throw new Error("must not mark failed collection")}');
equal((await allSourcesFailedEndpoint.POST(new Request('https://example.test/api/scheduled/collect',{method:'POST',headers:{Authorization:'Bearer server-secret'}}))).status,502,'all-source failure is visible to the scheduler');
console.log(`Scheduled collection extended: ${assertions} assertions passed`);
// Execute the real management service with dependency spies, not a source-string claim.
let managementJs=ts.transpileModule(manageService,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
globalThis.__f2ManagementCalls=[];
managementJs=managementJs.replace(/import \{([^}]+)\} from ['"]([^'"]+)['"];?/g,(_match,names,specifier)=>{
 const exports=names.split(',').map(name=>name.trim()).filter(Boolean).map(name=>{
  if(specifier==='@/lib/collection/run'&&name==='runCollection')return 'export async function runCollection(trigger){globalThis.__f2ManagementCalls.push(trigger);return {ok:true,status:"partial",count:2}}';
  if(name==='invalidatePublicNewsCache')return 'export function invalidatePublicNewsCache(){globalThis.__f2ManagementCalls.push("cache")}';
  return `export function ${name}(){throw new Error("unexpected dependency")}`;
 }).join(';');
 return `import {${names}} from 'data:text/javascript;base64,${Buffer.from(exports).toString('base64')}';`;
});
const management=await import('data:text/javascript;base64,'+Buffer.from(managementJs).toString('base64'));
equal((await management.runManagementAction('collect')).status,'partial','manual action preserves shared runner status');
assert.deepEqual(globalThis.__f2ManagementCalls,['manual','cache']);assertions++;
delete globalThis.__f2ManagementCalls;
console.log(`Scheduled/manual collection total: ${assertions} assertions passed`);

// The post-collection phase runs under the SAME lease for both entry points.
for(const trigger of ['manual','scheduled']){
 const h=harness(async()=>result({sources:[{...result().sources[0],sourceId:'swnn',disabled:false}]}));
 let calls=0;
 h.deps.recoverImages=async deadline=>{calls++;check(h.lock,'recovery retains collection lock');equal(deadline-h.deps.now().getTime(),30000,'recovery has 30-second budget');const blocked=await runner.runCollectionWith(trigger==='manual'?'scheduled':'manual',h.deps);equal(blocked.reason,'collection_in_progress','another trigger cannot enter during image recovery');return {report:['SWNN synthetic recovery']};};
 const r=await runner.runCollectionWith(trigger,h.deps);equal(calls,1,'one recovery per run');check(r.report.includes('SWNN synthetic recovery'),'report persists recovery counts');equal(h.lock,null,'lock released after recovery');
}
{
 const h=harness(async()=>{h.advance(runner.COLLECTION_LOCK_LEASE_MS-15000);return result({sources:[{sourceId:'swnn'}]});});
 check((await runner.runCollectionWith('scheduled',h.deps)).report.some(x=>x.includes('잔여 시간 부족')),'low lease defers without starting recovery');
 const disabled=harness(async()=>result({sources:[{sourceId:'swnn',disabled:true}]}));await runner.runCollectionWith('manual',disabled.deps);
 const h2=harness(async()=>result({sources:[{sourceId:'swnn'}]}));h2.deps.recoverImages=async()=>{throw Error('private detail')};
 const r=await runner.runCollectionWith('manual',h2.deps);equal(r.count,2,'recovery failure preserves collected articles');equal(r.status,'success','optional recovery does not abort collection');check(r.report.some(x=>x.includes('복구 단계 실패')),'failure reported');check(!JSON.stringify(r).includes('private detail'),'error detail not leaked');
}
console.log(`Scheduled/manual + bounded image recovery: ${assertions} assertions passed`);
