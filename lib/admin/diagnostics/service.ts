import {env} from 'cloudflare:workers';
import {db} from '@/lib/news';
import {loadCollectionHealth} from '@/lib/collection/health-repository';
import {loadSourceEnabledState} from '@/lib/collection/source-settings-repository';
import {collectionHealthView} from '@/lib/collection/health';
import {sourceAdapters} from '@/lib/collection/sources';
import {googleCredentials} from '@/lib/identity/config';
import {freeAssistantApproved} from '@/lib/assistant/free-release';
import {checkSystem,schemaQueries} from './check';
import {createReport,validBuildSha} from './report';

export async function diagnose(){
  const buildSha=validBuildSha(typeof __HOLOCRON_BUILD_SHA__==='undefined'?null:__HOLOCRON_BUILD_SHA__);
  const context={requestId:crypto.randomUUID(),observedAt:new Date().toISOString(),buildSha};
  const read=async(sql:string)=>{
    const result=await db().prepare(sql).all<{diagnostic_count:number}>();
    if(!result.success)throw Error();
    const value=result.results[0]?.diagnostic_count;
    if(typeof value!=='number'||!Number.isSafeInteger(value))throw Error();
    return value;
  };
  const checkSchema=async()=>{
    const database=db();
    const results=await database.batch(schemaQueries.map(sql=>database.prepare(sql)));
    if(results.length!==schemaQueries.length||results.some(r=>!r.success))throw Error();
  };
  const collection=async()=>{
    const [health,enabled]=await Promise.all([loadCollectionHealth(),loadSourceEnabledState()]);
    return collectionHealthView(health,sourceAdapters.map(({id,name})=>({id,name,enabled:enabled[id]}))).map(s=>s.status);
  };
  const auth=googleCredentials();
  const codes=await checkSystem(read,checkSchema,collection,!!(auth.clientId&&auth.clientSecret&&auth.sessionSecret&&new TextEncoder().encode(auth.sessionSecret).length>=32),
    (env as unknown as Record<string,unknown>).HOLOCRON_ASSISTANT_ENABLED==='true',freeAssistantApproved,!!buildSha);
  const report=createReport(context,codes);
  for (const finding of report.findings) {
    if (finding.severity==='error' || finding.severity==='warning') {
      console.warn(JSON.stringify({event:'ADMIN_SYSTEM_DIAGNOSTIC',...finding}));
    }
  }
  return report;
}
declare const __HOLOCRON_BUILD_SHA__: string|null;
