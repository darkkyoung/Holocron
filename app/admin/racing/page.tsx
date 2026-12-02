import {requireAdminSession} from '@/lib/admin/session';
import Console from './console';

export const dynamic = 'force-dynamic';

export default async function RacingAdmin() {
  await requireAdminSession();
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
    <nav className="flex flex-wrap gap-4"><a href="/admin">관리자 홈</a><a href="/racing">Alpha 관람</a></nav>
    <h1 className="text-3xl font-bold">레이싱 시즌 운영</h1>
    <p>격리 저장소의 경기 편성과 준비 상태를 한국 표준시로 표시합니다.</p>
    <Console/>
  </main>;
}
