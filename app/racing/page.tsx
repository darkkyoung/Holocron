import Link from 'next/link';
import type {Metadata} from 'next';

export const metadata:Metadata = {title:'Galactic Racing | HOLOCRON'};

export default function Racing() {
  return <main className="shell">
    <h1>Galactic Racing</h1>
    <p><strong>COMING SOON</strong></p>
    <p>갤럭틱 레이싱 공개 베타를 준비하고 있습니다.</p>
    <Link href="/">뉴스 아카이브로 돌아가기</Link>
  </main>;
}
