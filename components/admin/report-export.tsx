'use client';

import {useEffect, useId, useRef, useState} from 'react';

export function ReportExport({report, filename}: {report: unknown; filename: string}) {
  const [message, setMessage] = useState('');
  const [manualAttempts, setManualAttempts] = useState(0);
  const manualField = useRef<HTMLTextAreaElement>(null);
  const hintId = useId();
  useEffect(() => {
    if (manualAttempts > 0) {
      manualField.current?.focus();
      manualField.current?.select();
    }
  }, [manualAttempts]);
  const json = () => JSON.stringify(report, null, 2);

  async function copy() {
    try {
      await navigator.clipboard.writeText(json());
      setManualAttempts(0);
      setMessage('결과를 복사했습니다.');
    } catch {
      setManualAttempts(count => count + 1);
      setMessage('선택된 JSON을 Ctrl+C 또는 ⌘C로 복사하세요. 터치 화면에서는 선택 영역의 복사를 누르세요.');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([json()], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const button = 'rounded border border-neutral-600 px-4 py-2 focus-visible:outline-2';
  return <div className="flex flex-wrap items-center gap-2">
    <button className={button} type="button" onClick={copy}>결과 복사</button>
    <button className={button} type="button" onClick={download}>JSON 내려받기</button>
    <span id={hintId} role="status">{message}</span>
    {manualAttempts > 0 && <label className="grid w-full gap-1">수동 복사용 JSON
      <textarea ref={manualField} readOnly rows={5} aria-describedby={hintId}
        spellCheck={false} className="rounded border border-neutral-600 p-2 font-mono text-sm" value={json()} />
    </label>}
  </div>;
}
