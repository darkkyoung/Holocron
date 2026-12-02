'use client';
import {useState,useEffect} from 'react';
import type {preparation,PreparationStatus} from '@/lib/racing-admin/preparation';

type StageView=ReturnType<typeof preparation>;
type Row={policy?:string;qualifying?:StageView;main?:StageView;id:string;season_id:string;round_no:number;starts_at:number;qualifying_at:number;state:string;revision:number};
type View={role:string;observedAt?:number;races:Row[];profiles:{racer_id:string;display_name:string;bio:string;revision:number}[]};
const stamp=(t:number)=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
const stageStatus:Record<PreparationStatus,string>={
 READY:'준비 완료', CANCELLED:'경기 취소', QUARANTINED:'기록 격리 · 충돌 감사 확인', UNKNOWN:'준비 상태 확인 불가',
 WINDOW_CLOSED:'준비 마감 경과 · 자동 재생성 중지', LEASE_EXPIRED:'생성 점유 만료 · 다음 실행 확인',
 GENERATING:'생성 중', FAILED:'생성 실패 · 해당 시각의 생성 Worker 로그 확인',
 SCHEDULED:'준비 시각 대기', GRID_PENDING:'예선 그리드 대기', DUE:'준비 시각 도달 · 생성 작업 대기',
};
function StageStatus({label,stage}:{label:string;stage:StageView}){
 return <li>{label} 준비 {stage.opensAt===null?'시각 미확인':stamp(stage.opensAt)} · {stageStatus[stage.status]}
   {stage.attempts!==null && ` · 시도 ${stage.attempts}회`}</li>;
}
async function snapshot(){const r=await fetch('/api/admin/racing',{cache:'no-store'});if(!r.ok){
  if(r.status===401)throw Error('관리자 로그인이 필요합니다.');
  if(r.status===403)throw Error('이 관리자 세션의 Racing 운영 권한이 없거나 만료됐습니다.');
  throw Error('격리 저장소 연결 또는 운영 구성을 확인하세요.');
 }return await r.json() as View;}
export default function Console(){
 const [data,set]=useState<View|null>(null),[message,msg]=useState(''),[busy,lock]=useState(false),[date,day]=useState(''),[target,select]=useState<Row|null>(null),[reason,why]=useState('');
 async function load(){try{set(await snapshot());}catch(e){set(null);throw e;}}
 useEffect(()=>{let active=true;snapshot().then(v=>{if(active)set(v);},e=>{if(active)msg(e.message);});return ()=>{active=false;};},[]);
 async function send(command:object){if(busy)return;lock(true);try{
  const r=await fetch('/api/admin/racing',{method:'POST',headers:{'Content-Type':'application/json','X-Racing-Command':'1'},body:JSON.stringify(command)});
  const result=await r.json() as {error?:string};msg(r.ok?'처리 완료':String(result.error));select(null);why('');await load();
 }catch{msg('처리 여부를 확인할 수 없습니다. 목록을 다시 조회하세요.');}finally{lock(false);}}
 return <section><p role="status">{message}</p><button onClick={()=>load().catch(e=>msg(e.message))}>새로고침</button>
 {data?.role==='scheduler'&&<fieldset disabled={busy}><legend>정규 시즌 봉인 · 이후 명단 변경 불가</legend>
 <label>시즌 시작 월요일 <input type="date" value={date} onChange={e=>day(e.target.value)}/></label>
 <button disabled={!date} onClick={()=>send({action:'seal',monday:date})}>선택한 주 예약</button>
 <button onClick={()=>send({action:'nextWeek'})}>다음 주 7경기 예약</button></fieldset>}
 {data?.role==='scheduler'&&<details><summary>커스텀 미니 시즌 예약</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void send({action:'mini',start:f.get('start'),days:Number(f.get('days')),hour:Number(f.get('hour')),participants:f.getAll('participant')});}}><fieldset disabled={busy}><legend>8명 · 하루 한 경기 · 예선은 출발 한 시간 전</legend><label>첫날 <input required type="date" name="start"/></label><label>일수 <input required type="number" name="days" min="1" max="7" defaultValue="3"/></label><label>출발 시각(KST) <input required type="number" name="hour" min="10" max="17" defaultValue="15"/></label><div>{Array.from({length:8},(_,i)=>'r'+(i+1)).map(id=><label key={id}>{id} 출전자 <select name="participant" defaultValue={id}><option value={id}>{data.profiles.find(p=>p.racer_id===id)?.display_name??id}</option>{data.profiles.filter(p=>p.racer_id.startsWith('reserve-')).map(p=><option key={p.racer_id} value={p.racer_id}>{p.display_name}</option>)}</select></label>)}</div><button>미니 시즌 봉인</button></fieldset></form></details>}
 {data?.role==='scheduler'&&<details><summary>선수 프로필 관리</summary><p>운영용 프로필입니다. 이미 봉인된 경기에는 적용되지 않습니다.</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void send({action:'profile',id:'reserve-'+f.get('slug'),name:f.get('name'),bio:'',revision:0});}}><fieldset disabled={busy}><legend>교체 후보 등록</legend><label>고유 코드 <input name="slug" required pattern="[a-z0-9][a-z0-9\-]{1,21}"/></label><label>선수 이름 <input name="name" required maxLength={80}/></label><button>등록</button></fieldset></form>{[...Array.from({length:8},(_,i)=>'r'+(i+1)),...data.profiles.filter(p=>p.racer_id.startsWith('reserve-')).map(p=>p.racer_id)].map(id=>{const p=data.profiles.find(x=>x.racer_id===id);return <form key={id+':'+(p?.revision??0)} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void send({action:'profile',id,name:f.get('name'),bio:f.get('bio'),revision:p?.revision??0});}}><fieldset disabled={busy}><legend>{id}</legend><label>표시 이름 <input name="name" required maxLength={80} defaultValue={p?.display_name}/></label><label>소개 <input name="bio" maxLength={500} defaultValue={p?.bio}/></label><button>저장</button></fieldset></form>;})}</details>}
 {target&&<fieldset disabled={busy}><legend>{target.id} 취소 확인</legend><label>취소 사유 <input value={reason} maxLength={500} onChange={e=>why(e.target.value)}/></label>
 <button disabled={!reason.trim()} onClick={()=>send({action:'cancel',id:target.id,revision:target.revision,reason})}>경기 취소 확정</button><button onClick={()=>select(null)}>돌아가기</button></fieldset>}
 {data?.observedAt&&<p>마지막 조회 {stamp(data.observedAt)} KST</p>}
 {data?.races.length===0&&<p>편성된 경기가 없습니다.</p>}
 {data&&<ul className="space-y-4">{data.races.map(r=><li key={r.id} className="rounded border border-neutral-700 p-3"><strong>{r.season_id} · R{r.round_no}</strong> {r.state}
 <p>예선 {stamp(r.qualifying_at)} / 프리쇼 {stamp(r.starts_at-120000)} / 본경기 {stamp(r.starts_at)}</p>
 {r.policy&&<p>봉인 정책 <code>{r.policy}</code></p>}
 {r.qualifying&&r.main&&<ul><StageStatus label="예선" stage={r.qualifying}/><StageStatus label="본경기" stage={r.main}/></ul>}
 {data.role==='scheduler'&&['READY','RUNNING','PROVISIONAL'].includes(r.state)&&<button disabled={busy} onClick={()=>send({action:'advance',id:r.id})}>예정 시각 기준 상태 갱신</button>}
 {data.role==='incident'&&['SEALED','GENERATING'].includes(r.state)&&<button disabled={busy} onClick={()=>select(r)}>취소 검토</button>}</li>)}</ul>}</section>;
}
