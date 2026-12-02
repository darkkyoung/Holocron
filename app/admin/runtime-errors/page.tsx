import RuntimeErrorsPanel from '@/components/admin/runtime-errors-panel';
import {requireAdminSession} from '@/lib/admin/session';

export const dynamic = 'force-dynamic';

export default async function RuntimeErrorsPage() {
  await requireAdminSession();
  return <main className="shell py-8">
    <a href="/admin">← 관리자 홈</a>
    <h1 className="my-4 text-3xl font-bold">최근 런타임 오류</h1>
    <RuntimeErrorsPanel />
  </main>;
}
