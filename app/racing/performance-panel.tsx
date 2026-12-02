'use client';

import { useEffect, useState } from 'react';
import type { RacingPerformance, RacingQuality } from './performance';

type Report = ReturnType<RacingPerformance['read']>;
type Props = { metrics: RacingPerformance; quality: RacingQuality; onQuality: (value:RacingQuality)=>void };
const value = (n: number | null, unit = '') => n === null ? '미측정' : n + unit;
const timing = (s: Report['frameMs'] | null) => s?.n
  ? value(s.p50, ' / ') + value(s.p95, ' ms') + ' (' + s.n + '회)' : '미측정';

function Readings({metrics,quality,onQuality}: Props) {
  const [report,setReport] = useState(()=>metrics.read());
  const [copyMessage,setCopyMessage] = useState('');
  const [manualCopy,setManualCopy] = useState('');
  useEffect(()=>{
    metrics.inspect(true);
    const timer = window.setInterval(()=>setReport(metrics.read()),1000);
    return ()=>{ window.clearInterval(timer); metrics.inspect(false); };
  },[metrics]);

  async function copy() {
    const json = JSON.stringify({format:'holocron-racing-performance-v1', quality, ...metrics.read()},null,2);
    try {
      await navigator.clipboard.writeText(json);
      setManualCopy('');
      setCopyMessage('성능 진단을 복사했습니다.');
    } catch {
      setManualCopy(json);
      setCopyMessage('아래 진단 텍스트를 직접 복사하세요.');
    }
  }

  const rows = [
    ['렌더링 FPS',value(report.fps,' fps')],
    ['추적 차량이 움직인 프레임',value(report.motionFramesPerSecond,' fps')+' ('+report.observedMotionFrames+'회 관측)'],
    ['렌더 프레임 간격',timing(report.frameMs)],
    ['CPU 프레임 제출 시간',timing(report.cpuSubmitMs)],
    ['GPU 실행 시간',report.gpuTimerAvailable === false ? '브라우저에서 제공하지 않음' : timing(report.gpuMs)],
    ['그래픽 모드',report.mode+' · '+(report.rendererClass === 'software' ? '소프트웨어 렌더러' : report.rendererClass === 'reported-gpu' ? 'GPU 모델 보고됨' : '가속 여부 미확인')],
    ['WebGL 렌더러',report.renderer ?? '미측정'],
    ['그리기 버퍼 크기',report.canvas?.join(' × ') ?? '미측정'],
    ['렌더링 DPR / 기기 DPR',value(report.dpr)+' / '+value(report.deviceDpr)],
    ['그리기 호출 / 삼각형',value(report.calls)+' / '+value(report.triangles)],
    ['Geometry / Texture',value(report.geometries)+' / '+value(report.textures)],
    ['JS 힙',value(report.jsHeapMiB,' MiB')],
    ['그림자',report.shadows === null ? '미측정' : report.shadows ? '사용' : '꺼짐'],
    ['React 커밋 (관람 / 장면)',report.reactCommits.viewer+' / '+report.reactCommits.stage],
    ['WebGL 초기화 / 차량 구성',report.sceneAttachments+' / '+report.rosterRebuilds],
    ['요청 시작 간격',timing(report.requestIntervalMs)],
    ['요청부터 응답 처리까지',timing(report.requestRoundTripMs)],
    ['서버 편성 조회 (D1 왕복 포함)',timing(report.scheduleReadMs)],
    ['누적 요청 / 오류',report.requests+' / '+report.errors],
    ['위치 보간',report.interpolation ?? '미측정'],
    ['버퍼 지연 / 좌표 표본 간격',value(report.bufferMs,' ms')+' / '+value(report.sampleGapMs,' ms')],
  ];
  return <div>
    <label>그래픽 품질{' '}
      <select value={quality} onChange={event=>onQuality(event.target.value as RacingQuality)}>
        <option value="auto">자동</option><option value="low">Low</option>
        <option value="medium">Medium</option><option value="high">High</option>
      </select>
    </label>
    <p>최근 5초 동안의 중앙값 / p95와 표본 수를 표시합니다. CPU 시간에는 브라우저의 렌더 명령 제출이 포함됩니다.</p>
    <dl style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1.5fr)',gap:'.3rem .75rem',overflowWrap:'anywhere'}}>
      {rows.map(([label,reading])=><div key={label} style={{display:'contents'}}>
        <dt>{label}</dt><dd style={{margin:0,fontVariantNumeric:'tabular-nums'}}>{reading}</dd>
      </div>)}
    </dl>
    <button type="button" onClick={copy}>성능 진단 복사</button>
    {copyMessage && <p role="status">{copyMessage}</p>}
    {manualCopy && <textarea aria-label="복사할 성능 진단" readOnly value={manualCopy} onFocus={e=>e.currentTarget.select()} />}
  </div>;
}

export default function PerformancePanel(props: Props) {
  const [open,setOpen] = useState(false);
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>관리자 성능 진단</summary>
    {open && <Readings {...props}/>}
  </details>;
}
export { PerformancePanel };
