'use client';

import {useEffect, useState} from 'react';
import type {getRuntimeErrors, RuntimeErrorGroup} from '@/lib/observability/runtime-errors';
import {ReportExport} from './report-export';

type Snapshot = ReturnType<typeof getRuntimeErrors>;
const moduleLabels: Record<RuntimeErrorGroup['module'], string> = {
  api: 'API', db: 'DB', credit: 'Credit', collection: '뉴스 수집',
  auth: '인증', ai: 'AI', racing: 'Racing', worker: 'Worker',
};
const patternLabels = {isolated: '단일 발생', repeated: '반복 발생', persistent: '3분 이상 연속 관측'};
const severityLabels = {warning: '주의', error: '오류'};
const control = 'rounded border border-neutral-600 bg-neutral-900 px-3 py-2 text-white';
const timeKst = (iso: string) => new Date(iso).toLocaleString('ko-KR', {timeZone: 'Asia/Seoul'});

function ErrorDetails({group}: {group: RuntimeErrorGroup}) {
  return <details className="min-w-0 rounded border border-neutral-700 p-4">
    <summary className="cursor-pointer">
      <strong>{moduleLabels[group.module]} · {group.observedCause}</strong>
      <span className="mt-1 block text-sm">
        {severityLabels[group.severity]} · {patternLabels[group.pattern]} · {group.count}회 · 최근 {timeKst(group.lastSeen)} KST
      </span>
    </summary>
    <dl className="mt-4 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
      <dt>오류 코드</dt><dd><code>{group.code}</code></dd>
      <dt>영향 범위</dt><dd>{group.impact}</dd>
      <dt>권장 조치</dt><dd>{group.recommendedAction}</dd>
      <dt>처음 관측</dt><dd>{timeKst(group.firstSeen)} KST</dd>
      <dt>오류가 관측된 분 수</dt><dd>{group.activeMinutes}분</dd>
      <dt>최근 요청 ID</dt><dd className="break-all"><code>{group.requestId}</code></dd>
      <dt>빌드 SHA</dt><dd className="break-all"><code>{group.buildSha ?? 'UNKNOWN'}</code></dd>
    </dl>
  </details>;
}

export default function RuntimeErrorsPanel() {
  const [minutes, setMinutes] = useState('60');
  const [module, setModule] = useState('');
  const [severity, setSeverity] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'unauthorized'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setStatus('loading');
      setSnapshot(null);
      try {
        const res = await fetch('/api/admin/runtime-errors?minutes=' + minutes, {cache: 'no-store', signal: controller.signal});
        if (res.status === 401) {
          if (!controller.signal.aborted) setStatus('unauthorized');
          return;
        }
        if (!res.ok) throw new Error();
        const data: Snapshot = await res.json();
        if (!controller.signal.aborted) {
          setSnapshot(data);
          setStatus('ready');
        }
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }
    void load();
    return () => controller.abort();
  }, [minutes, refresh]);

  const groups = (snapshot?.groups ?? []).filter(group =>
    (!module || group.module === module) && (!severity || group.severity === severity)
  );
  return <section className="my-6 space-y-4">
    <p>이 요청을 처리한 Worker 인스턴스의 최근 오류를 표시합니다. 재시작하면 기록이 사라집니다. 다른 인스턴스의 오류는 Sites Worker 로그에서, Worker 시작 전 장애는 Sites 배포 이벤트에서 확인하세요.</p>
    <div className="flex flex-wrap items-end gap-4">
      <label className="grid gap-1">기간
        <select className={control} value={minutes} onChange={e => setMinutes(e.target.value)}>
          <option value="15">최근 15분</option><option value="60">최근 1시간</option>
          <option value="360">최근 6시간</option><option value="1440">최근 24시간</option>
        </select>
      </label>
      <label className="grid gap-1">모듈
        <select className={control} value={module} onChange={e => setModule(e.target.value)}>
          <option value="">전체 모듈</option>
          {Object.entries(moduleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="grid gap-1">심각도
        <select className={control} value={severity} onChange={e => setSeverity(e.target.value)}>
          <option value="">전체 심각도</option>
          {Object.entries(severityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <button type="button" className={control} disabled={status === 'loading'} onClick={() => setRefresh(n => n + 1)}>새로고침</button>
    </div>
    <p role="status">
      {status === 'loading' && '조회 중…'}
      {status === 'error' && '오류 기록을 가져오지 못했습니다. 새로고침으로 다시 조회하세요.'}
      {status === 'unauthorized' && <a href="/admin/login">관리자 로그인이 필요합니다.</a>}
      {snapshot && <>조회 시각 <time dateTime={snapshot.observedAt}>{timeKst(snapshot.observedAt)} KST</time> · 오류 그룹 {groups.length}개</>}
    </p>
    {snapshot && <>
      {groups.length === 0 && <p>이 인스턴스에서 조건에 맞는 오류가 관측되지 않았습니다.</p>}
      <div className="grid gap-2">
        {groups.map(group => <ErrorDetails key={group.code} group={group} />)}
      </div>
      <ReportExport key={[snapshot.observedAt, module, severity].join('/')}
        report={{...snapshot, filters: {module: module || null, severity: severity || null}, groups}}
        filename={`holocron-runtime-errors-${snapshot.observedAt.replace(/:/g, '-')}.json`} />
    </>}
  </section>;
}
