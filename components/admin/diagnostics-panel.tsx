'use client';

import {useState} from 'react';
import {ReportExport} from './report-export';
import type {DiagnosticsReport,Severity} from '@/lib/admin/diagnostics/report';

const labels:Record<Severity,string>={info:'정상',warning:'주의',error:'오류',unknown:'확인 불가'};

export default function DiagnosticsPanel(){
  const [report,setReport]=useState<DiagnosticsReport|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function run(){
    setBusy(true);
    setMessage('');
    try{
      const response=await fetch('/api/admin/diagnostics',{method:'POST',cache:'no-store'});
      if(!response.ok)throw Error();
      setReport(await response.json() as DiagnosticsReport);
    }catch{
      setReport(null);
      setMessage('진단 요청에 실패했습니다. 관리자 세션과 연결 상태를 확인하세요.');
    }finally{setBusy(false);}
  }
  return <section className="my-6 space-y-4">
    <p>D1과 서비스 상태를 읽기 전용으로 확인합니다.</p>
    <button className="rounded border border-neutral-600 px-4 py-2 focus-visible:outline-2 disabled:opacity-60" type="button" disabled={busy} onClick={run}>{busy?'진단 중…':'수동 진단 실행'}</button>
    <p role="status">{message}</p>
    {report&&<>
      <p>관측 시각 <time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} KST</time></p>
      <p>요청 ID <code>{report.requestId}</code></p>
      <p>빌드 SHA <code className="break-all">{report.buildSha??'UNKNOWN'}</code></p>
      <ReportExport key={report.requestId} report={report} filename={`holocron-diagnostics-${report.requestId}.json`} />
      <ul className="grid gap-3 md:grid-cols-2">{report.findings.map(item=><li key={item.code} className="min-w-0 space-y-2 rounded border border-neutral-700 p-4">
        <h2 className="font-semibold">{item.module} · {labels[item.severity]}</h2>
        <p><code>{item.code}</code> · {item.observedCause}</p>
        <p>영향 범위 · {item.impact}<br/>권장 조치 · {item.recommendedAction}</p>
      </li>)}</ul>
    </>}
  </section>;
}
