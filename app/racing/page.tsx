import type {Metadata} from 'next';
import Link from 'next/link';
import {getAdminSession} from '@/lib/admin/session';
import {manualPack} from '@/lib/racing-manual/reader';
import Viewer from './viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Galactic Racing | HOLOCRON'};

export default async function Racing() {
  if (!await getAdminSession()) {
    return <main className="shell">
      <h1>Galactic Racing</h1>
      <p><strong>COMING SOON</strong></p>
      <p>갤럭틱 레이싱 공개 베타를 준비하고 있습니다.</p>
      <Link href="/">뉴스 아카이브로 돌아가기</Link>
    </main>;
  }

  return <main className="shell">
    <h1>갤럭틱 레이싱</h1>
    <p>{manualPack ? "관리자 시험 방송 · 수동 Premiere" : "비공개 Alpha · 프리미어 방송"}</p>
    <Viewer diagnostics manual={Boolean(manualPack)} />
    <Link href="/admin/racing">시즌 편성과 운영 상태</Link>
  </main>;
}
