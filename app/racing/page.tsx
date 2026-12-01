import Link from 'next/link';
import {getAdminSession} from '@/lib/admin/session';
import Viewer from './viewer';

export const dynamic = 'force-dynamic';

export default async function Racing() {
  const admin = await getAdminSession();
  return (
    <main>
      <h1>갤럭틱 레이싱</h1>
      {admin ? (
        <>
          <p>비공개 Alpha · 프리미어 방송</p>
          <Viewer />
        </>
      ) : (
        <>
          <p>COMING SOON</p>
          <p>공개 베타를 준비하고 있습니다.</p>
          <Link href="/">뉴스 아카이브로</Link>
        </>
      )}
    </main>
  );
}
