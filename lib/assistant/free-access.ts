import {resolveAccountSession} from '../identity/account-session';
import {IdentityError} from '../identity/guest-crypto';
import {assistantSession} from './identity';
import {trustedEdgeNetwork,admissionHmac} from './abuse-identity';
import {policyValueSql} from '../credit/policy-settings/repository';
import {kstMonth} from '../credit/policy-settings/domain';
import {AssistantError} from './types';

export const DAY=86_400_000;
export const dayStartKst=(now:number)=>Math.floor((now+9*3600000)/DAY)*DAY-9*3600000;
export const attemptPrefix='ai4.request.';
export const moderationKey=(member:string)=>'ai4.control.'+member;
export type FreeActor={member:string|null;browser:string|null;network:string|null;setCookie?:string};

export async function freeActor(db:D1Database,request:Request,accountSecret:string|undefined,abuseSecret:string|undefined,now:number):Promise<FreeActor>{
  try{
    const account=await resolveAccountSession(request,db,accountSecret,now);
    if(account)return {member:account.userId,browser:null,network:null};
  }catch(error){
    if(error instanceof IdentityError&&error.code==='INVALID_IDENTITY')throw new AssistantError('LOGIN_REQUIRED',401);
    throw new AssistantError('OWNER_UNAVAILABLE',503);
  }
  const network=trustedEdgeNetwork(request);
  if(!network)throw new AssistantError('NETWORK_UNAVAILABLE',503);
  const session=await assistantSession(request,abuseSecret,now);
  const day=dayStartKst(now);
  return {member:null,browser:await admissionHmac(abuseSecret,'free-browser-'+day,session.binding),
    network:await admissionHmac(abuseSecret,'free-network-'+day,network),setCookie:session.setCookie};
}

export async function admitFree(db:D1Database,actor:FreeActor,id:string,now:number,reservedMicros:number){
  const key=attemptPrefix+id;
  const {member,browser,network}=actor;
  const record={member,browser,network,at:now,lease:now+60_000,reservedMicros,month:kstMonth(now),state:'started'};
  const control=moderationKey(member??'');
  // A single serialized D1 batch checks the current sanction, counts both guest
  // dimensions independently, reserves a provider slot, and claims the UUID.
  const decision=`WITH recent AS (
    SELECT json_extract(value,'$.at') at,json_extract(value,'$.member') member,
      json_extract(value,'$.network') network,json_extract(value,'$.browser') browser,
      json_extract(value,'$.month') month,json_extract(value,'$.reservedMicros') cost,
      json_extract(value,'$.lease') lease FROM settings WHERE key GLOB 'ai4.request.*'
  ) SELECT CASE
    WHEN EXISTS(SELECT 1 FROM settings WHERE key=?1) THEN 'duplicate'
    WHEN EXISTS(SELECT 1 FROM settings WHERE key=?2 AND json_extract(value,'$.until')>?3) THEN 'suspended'
    WHEN COALESCE(${policyValueSql('monthlyLimitUsd')},0)*1000000 <
      ?8 + COALESCE((SELECT SUM(cost) FROM recent WHERE month=?9),0)
        + COALESCE((SELECT reserved_micros-reconciled_reserved_micros+actual_micros FROM assistant_monthly_costs WHERE month=?9),0)
      THEN 'budget'
    WHEN (SELECT count(*) FROM recent WHERE at>=?4)>=40 THEN 'limit'
    WHEN (SELECT count(*) FROM recent WHERE lease>?3)>=3 THEN 'limit'
    WHEN ?5 IS NULL AND ((SELECT count(*) FROM recent WHERE network=?6 AND at>=?4)>=3
      OR (SELECT count(*) FROM recent WHERE browser=?7 AND at>=?4)>=3) THEN 'guest'
    WHEN ?5 IS NOT NULL AND EXISTS(SELECT 1 FROM recent WHERE member=?5 AND lease>?3) THEN 'limit'
    WHEN (SELECT count(*) FROM recent WHERE member=?5 AND at>?3-60000)>=3 THEN 'limit'
    WHEN (SELECT count(*) FROM recent WHERE member=?5 AND at>?3-3600000)>=8 THEN 'limit'
    ELSE 'ok' END AS status`;
  const args=[key,control,now,dayStartKst(now),member,network,browser,reservedMicros,record.month];
  const results=await db.batch<{status?:string}>([
    db.prepare("DELETE FROM settings WHERE key GLOB 'ai4.request.*' AND json_extract(value,'$.at')<=?").bind(now-32*DAY),
    db.prepare("UPDATE settings SET value=json_remove(value,'$.network','$.browser') WHERE key GLOB 'ai4.request.*' AND json_extract(value,'$.network') IS NOT NULL AND json_extract(value,'$.at')<?").bind(dayStartKst(now)),
    db.prepare(decision).bind(...args),
    db.prepare(`INSERT INTO settings(key,value) SELECT ?1,?10 WHERE ( ${decision} )='ok'`).bind(...args,JSON.stringify(record)),
  ]);
  const status=results[2].results[0]?.status;
  if(status==='duplicate')throw new AssistantError('RESULT_NOT_RETAINED',409);
  if(status==='suspended')throw new AssistantError('AI_SUSPENDED',403);
  if(status==='budget')throw new AssistantError('MONTHLY_BUDGET_EXCEEDED',429);
  if(status==='guest')throw new AssistantError('GUEST_DAY_LIMIT',429);
  if(status==='limit')throw new AssistantError('ADMISSION_LIMIT',429);
  if(status!=='ok'||results[3].meta.changes!==1)throw new AssistantError('ADMISSION_UNAVAILABLE',503);
  return key;
}

export async function finishFree(db:D1Database,key:string,state:'completed'|'failed'){
  const result=await db.prepare(`UPDATE settings SET value=json_set(value,'$.state',?,'$.lease',0)
    WHERE key=? AND json_extract(value,'$.state')='started'`).bind(state,key).run();
  if(result.meta.changes!==1)throw new AssistantError('ADMISSION_UNAVAILABLE',503);
}
