import {requireAdminSession} from '@/lib/admin/session';
import {manualPack} from '@/lib/racing-manual/reader';
import Console from './console';

export const dynamic = 'force-dynamic';

export default async function RacingAdmin() {
  await requireAdminSession();
  if (manualPack) return <main className="shell"><nav><a href="/admin">관리자 홈</a></nav>
    <h1>수동 Premiere 시험 편성</h1><p>예선 20:00 · 프리쇼 20:58 · 본경기 21:00 KST</p>
    <ul>{manualPack.races.map(r=><li key={r.id}><a href={'/racing?race='+encodeURIComponent(r.id)}>{r.id.slice(7)} 시험 경기 관람</a></li>)}</ul>
  </main>;
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
    <nav className="flex flex-wrap gap-4"><a href="/admin">관리자 홈</a><a href="/racing">Alpha 관람</a></nav>
    <h1 className="text-3xl font-bold">레이싱 시즌 운영</h1>
    <p>격리 저장소의 경기 편성과 준비 상태를 한국 표준시로 표시합니다.</p>
    <Console/>
  </main>;
}
