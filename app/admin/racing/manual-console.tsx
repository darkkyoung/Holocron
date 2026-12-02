'use client';
import {useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import type {Schedule} from '@/lib/racing-manual/schedule';

const control = '/api/admin/racing';
const hour = 3600000;
const kstInput = (time:number) => new Date(time+9*hour).toISOString().slice(0,16);
const kst = (time:number) => kstInput(time).replace('T',' ');
const messages:Record<string,string> = {
  STALE_REVISION:'다른 관리자가 편성을 수정했습니다. 최신 편성을 확인하세요.',
  STALE_OR_LOCKED:'편성이 변경되었거나 방송이 시작되었습니다.',
  BROADCAST_LOCKED:'예선 시작 시각이 지난 편성은 변경할 수 없습니다.',
  OVERLAP:'다른 경기의 예선부터 시상 종료까지의 시간과 겹칩니다.',
  INVALID_SCHEDULE:'봉인 패키지와 파일 또는 입력 시각을 확인하세요.',
  LOGIN_REQUIRED:'관리자 로그인이 필요합니다.',
};
type Agenda = Schedule & {observedAt:number};
async function request<T=unknown>(url:string,body?:object) {
  const res = await fetch(url,body ? {method:'POST',headers:{'Content-Type':'application/json','X-Racing-Command':'1'},body:JSON.stringify(body)} : {cache:'no-store'});
  const data = await res.json();
  if (!res.ok) throw Error(messages[(data as {error:string}).error] ?? '운영 요청에 실패했습니다. 편성을 새로고침하세요.');
  return data as T;
}
export default function ManualConsole() {
  const router=useRouter();
  const [agenda,setAgenda] = useState<Agenda|null>(null);
  const [selected,select] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function load() { setAgenda(await request<Agenda>(control)); }
  useEffect(()=>{
    let active=true;
    request<Agenda>(control).then(a=>{if(active)setAgenda(a);},e=>{if(active)setMessage(e.message);});
    return ()=>{active=false;};
  },[]);
  async function submit(action:()=>Promise<void>) {
    setBusy(true);
    setMessage('');
    try { await action(); } catch(e) {
      setMessage(e instanceof Error?e.message:'요청 실패');
      try { await load(); } catch { setAgenda(null); }
    } finally { setBusy(false); }
  }
  async function save(cmd:object) {
    await request(control,{...cmd,revision:agenda?.revision});
    await load();
    setMessage('편성을 저장했습니다.');
  }
  const race = agenda?.races.find(r=>r.id===selected) ?? agenda?.races[0];
  const locked = !!agenda && !!race && !race.cancelled && agenda.observedAt>=race.start-hour;
  return <section className="space-y-5">
    <p role="status">{message}</p>
    <button disabled={busy} onClick={()=>submit(load)}>편성 새로고침</button>
    {agenda && race && <>
      <ul>{agenda.races.map(r=><li key={r.id}>
        <strong>{r.id}</strong> · {r.cancelled?'취소':kst(r.start)+' KST'}　{!r.cancelled&&<a href={'/racing?race='+encodeURIComponent(r.id)}>정규 편성 관람</a>}
      </li>)}</ul>
      <fieldset disabled={busy}><legend>봉인된 경기 선택</legend>
        <select aria-label="봉인 경기" value={race.id} onChange={e=>select(e.target.value)}>
          {agenda.races.map(r=><option key={r.id}>{r.id}</option>)}
        </select>
      </fieldset>
      <form key={race.id+':'+agenda.revision} onSubmit={e=>{
        e.preventDefault();
        const value=new FormData(e.currentTarget).get('start');
        void submit(()=>save({action:'reserve',id:race.id,start:Date.parse(value+':00+09:00')}));
      }}><fieldset disabled={busy||locked}><legend>특별 경기 예약 · 일정 변경</legend>
        <label>본경기 일시 (KST) <input type="datetime-local" name="start" defaultValue={kstInput(race.start)} required/></label>
        <p>예선은 본경기 1시간 전, 프리쇼는 2분 전에 시작합니다.</p>
        <button>예약 · 변경 저장</button>
        {!race.cancelled&&<button type="button" onClick={()=>submit(()=>save({action:'cancel',id:race.id}))}>편성 취소</button>}
      </fieldset></form>
      {locked&&<p>예선이 시작되어 편성이 잠겼습니다.</p>}
      {agenda.races.length===7 ? <form onSubmit={e=>{
        e.preventDefault(); const date=new FormData(e.currentTarget).get('monday');
        void submit(()=>save({action:'week',start:Date.parse(date+'T21:00:00+09:00')}));
      }}><fieldset disabled={busy}><legend>월요일부터 일요일까지 7경기 예약</legend>
        <label>시작 월요일 <input type="date" name="monday" required/></label> <button>한 주 예약</button>
      </fieldset></form> : <p>주간 일괄 예약에는 봉인 경기 7개가 필요합니다. 현재 {agenda.races.length}개입니다.</p>}
      <form onSubmit={e=>{
        e.preventDefault();const stage=new FormData(e.currentTarget).get('stage');
        void submit(async()=>{await request(control+'/preview',{id:race.id,stage});router.push('/admin/racing?preview=1');});
      }}><fieldset disabled={busy}><legend>관리자 즉시 시험 방송</legend>
        <p>기존 봉인 기록을 독립된 시계로 재생합니다. 정규 편성 및 순위에는 영향을 주지 않습니다.</p>
        <label>시험 재생 구간 <select name="stage">
          <option value="full">전체 방송</option><option value="qualifying">예선</option><option value="preshow">프리쇼</option><option value="main">본경기</option><option value="podium">시상식</option>
        </select></label> <button>봉인 경기 시험 재생</button>
      </fieldset></form>
      <details><summary>편성 백업 및 복원 · revision {agenda.revision}</summary>
        <p>본체 v10 백업과 함께 편성 파일을 보관하세요. 같은 봉인 패키지에서 시작 전 편성만 복원할 수 있습니다.</p>
        <a href={control+'?backup=1'} download>편성 JSON 다운로드</a>
        <form onSubmit={e=>{
          e.preventDefault(); const file=new FormData(e.currentTarget).get('backup');
          void submit(async()=>{
            if (!(file instanceof File) || file.size>7000) throw Error('편성 JSON 파일을 확인하세요.');
            await save({action:'restore',backup:JSON.parse(await file.text())});
          });
        }}><fieldset disabled={busy}><label>보관한 편성 JSON <input type="file" accept=".json" name="backup" required/></label> <button>편성 복원</button></fieldset></form>
      </details>
    </>}
  </section>;
}
