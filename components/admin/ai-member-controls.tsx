'use client';
import {useState} from 'react';
import type {MemberReport} from '@/lib/assistant/member-controls';
import styles from './credit-policy-editor.module.css';
const time=(ms:number)=>new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',hour12:false});
export default function AiMemberControls(){
  const [member,setMember]=useState(''),[report,setReport]=useState<MemberReport|null>(null);
  const [period,setPeriod]=useState('1'),[custom,setCustom]=useState(''),[reason,setReason]=useState('');
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  async function submit(action?:'release'|'suspend'){
    if(busy)return;
    setBusy(true);setNotice('');
    const days=action==='release'?0:Number(period==='custom'?custom:period);
    try{
      const url='/api/admin/ai-access?member='+encodeURIComponent(member.trim());
      const response=await fetch(url,action?{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,days,reason,revision:report?.revision})}:{cache:'no-store'});
      if(!response.ok)throw new Error(response.status===404?'회원을 찾을 수 없습니다.':response.status===409?'다른 변경이 있습니다. 다시 조회해 주세요.':'권한, 회원 ID, 기간 및 사유를 확인한 뒤 다시 조회해 주세요.');
      setReport(await response.json() as MemberReport);setReason('');
    }catch(error){setReport(null);setNotice(error instanceof Error?error.message:'요청 실패');}
    finally{setBusy(false);}
  }
  return <main className={styles.page}><a href="/admin">← CONTROL ROOM</a><h1>회원 AI 이용 관리</h1>
    <form onSubmit={e=>{e.preventDefault();void submit();}}><label>회원 ID <input value={member} required disabled={busy} onChange={e=>{setMember(e.target.value);setReport(null);}}/></label> <button disabled={busy}>조회</button></form>
    {report&&<section><h2>{report.member}</h2><p>요청 수 · 오늘 {report.today}회 (KST) · 최근 30일 {report.last30Days}회</p>
      <p>{report.until?'AI 정지 만료 '+time(report.until)+' KST':'AI 이용 가능'}</p>
      <form onSubmit={e=>{e.preventDefault();void submit('suspend');}}>
        <label>정지 기간 <select value={period} onChange={e=>setPeriod(e.target.value)}>{[1,2,3,7].map(day=><option key={day} value={day}>{day}일</option>)}<option value="custom">직접 지정</option></select></label>
        {period==='custom'&&<label> 일수 <input type="number" min="1" max="3650" required value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
        <label> 사유 <input required maxLength={200} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <button disabled={busy||!reason.trim()}>AI 이용 정지</button> <button type="button" disabled={busy||!report.until||!reason.trim()} onClick={()=>void submit('release')}>정지 해제</button>
      </form><h2>변경 이력 (최근 100건)</h2><ol>{report.history.map(item=><li key={item.revision}>{time(item.at)} KST · {item.action==='release'?'해제':'정지 · 만료 '+time(item.until)+' KST'} · {item.reason}</li>)}</ol>
    </section>}<p role="status">{notice}</p></main>;
}
