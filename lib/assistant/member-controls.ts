import {privateJson,publicJson,PublicMutationError} from '../credit/rewards/http';
import {DAY,dayStartKst,moderationKey} from './free-access';

type Dependencies={authorized:()=>Promise<boolean>;database:()=>D1Database;now?:()=>number};
export type ControlEvent={action:'suspend'|'release';reason:string;at:number;until:number;revision:number};
export type MemberReport={member:string;today:number;last30Days:number;until:number;revision:number;history:ControlEvent[]};
const historyPrefix=(member:string)=>'ai4.history.'+member+'.';
const validMember=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,200}$/.test(v);

async function memberReport(db:D1Database,member:string,now:number):Promise<MemberReport>{
  const [usage,control,events]=await db.batch<Record<string,unknown>>([
    db.prepare(`SELECT count(*) AS total,count(CASE WHEN json_extract(value,'$.at')>=? THEN 1 END) AS today
      FROM settings WHERE key GLOB 'ai4.request.*' AND json_extract(value,'$.member')=? AND json_extract(value,'$.at')>?`)
      .bind(dayStartKst(now),member,now-30*DAY),
    db.prepare('SELECT value FROM settings WHERE key=?').bind(moderationKey(member)),
    db.prepare('SELECT value FROM settings WHERE key GLOB ? ORDER BY key DESC LIMIT 100').bind(historyPrefix(member)+'*'),
  ]);
  const latest=control.results[0]?JSON.parse(String(control.results[0].value)) as ControlEvent:null;
  return {member,today:Number(usage.results[0].today),last30Days:Number(usage.results[0].total),
    until:latest&&latest.until>now?latest.until:0,revision:latest?.revision??0,
    history:events.results.map(r=>JSON.parse(String(r.value)) as ControlEvent)};
}

export async function handleMemberControls(request:Request,deps:Dependencies){
  try{
    if(!await deps.authorized())return privateJson({error:'UNAUTHORIZED'},401);
    if(!['GET','POST'].includes(request.method))return privateJson({error:'METHOD_NOT_ALLOWED'},405);
    const member=new URL(request.url).searchParams.get('member');
    if(!validMember(member))return privateJson({error:'INVALID_MEMBER'},400);
    const db=deps.database(),now=deps.now?.()??Date.now();
    if(!await db.prepare('SELECT 1 FROM users WHERE id=?').bind(member).first())return privateJson({error:'MEMBER_NOT_FOUND'},404);
    if(request.method==='POST'){
      const data=await publicJson(request,4096) as Record<string,unknown>|null;
      if(!data||Object.keys(data).sort().join(',')!=='action,days,reason,revision'||
        !['suspend','release'].includes(String(data.action))||typeof data.reason!=='string'||
        !data.reason.trim()||data.reason.trim().length>200||typeof data.days!=='number'||!Number.isSafeInteger(data.days)||
        (data.action==='release'?data.days!==0:data.days<1||data.days>3650)||
        typeof data.revision!=='number'||!Number.isSafeInteger(data.revision)||data.revision<0)return privateJson({error:'INVALID_CONTROL'},400);
      const revision=data.revision+1,key=moderationKey(member);
      const event:ControlEvent={action:data.action as ControlEvent['action'],reason:data.reason.trim(),at:now,
        until:data.action==='release'?0:now+data.days*DAY,revision};
      // Compare-and-swap and append audit history in the same transaction.
      const record=JSON.stringify(event);
      const [write]=await db.batch<Record<string,unknown>>([
        db.prepare(`INSERT INTO settings(key,value) SELECT ?1,?2 WHERE
          COALESCE((SELECT json_extract(value,'$.revision') FROM settings WHERE key=?1),0)=?3
          ON CONFLICT(key) DO UPDATE SET value=excluded.value`).bind(key,record,data.revision),
        db.prepare('INSERT INTO settings(key,value) SELECT ?,? WHERE changes()=1')
          .bind(historyPrefix(member)+String(revision).padStart(12,'0'),record),
      ]);
      if(write.meta.changes!==1)return privateJson({error:'CONTROL_CHANGED'},409);
    }
    return privateJson(await memberReport(db,member,now));
  }catch(error){return privateJson({error:'CONTROL_UNAVAILABLE'},error instanceof PublicMutationError?error.status:503);}
}
