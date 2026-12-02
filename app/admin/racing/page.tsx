import {requireAdminSession} from '@/lib/admin/session';
import {manualPack} from '@/lib/racing-manual/reader';
import Viewer from '@/app/racing/viewer';
import ManualConsole from './manual-console';
import Console from './console';

export const dynamic = 'force-dynamic';

export default async function RacingAdmin({searchParams}:{searchParams:Promise<{preview?:string}>}) {
  await requireAdminSession();
  if (manualPack) {
    const preview = (await searchParams).preview === '1';
    return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
      <nav><a href="/admin">관리자 홈</a>{preview && <> · <a href="/admin/racing">편성으로 돌아가기</a></>}</nav>
      <h1>{preview?'봉인 경기 시험 재생':'수동 Premiere 시험 편성'}</h1>
      {preview ? <Viewer diagnostics manual preview/> : <><p>정규 편성 · 예선 20:00 · 프리쇼 20:58 · 본경기 21:00 KST</p><ManualConsole/></>}
    </main>;
  }
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
    <nav className="flex flex-wrap gap-4"><a href="/admin">관리자 홈</a><a href="/racing">Alpha 관람</a></nav>
    <h1 className="text-3xl font-bold">레이싱 시즌 운영</h1>
    <p>격리 저장소의 경기 편성과 준비 상태를 한국 표준시로 표시합니다.</p>
    <Console/>
  </main>;
}
