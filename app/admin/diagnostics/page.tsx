import {requireAdminSession} from '@/lib/admin/session';
import DiagnosticsPanel from '@/components/admin/diagnostics-panel';
export const dynamic='force-dynamic';
export default async function DiagnosticsPage(){
  await requireAdminSession();
  return <main className="shell py-8"><a href="/admin">← 관리자 홈</a><h1 className="my-4 text-3xl font-bold">System Diagnostics</h1><DiagnosticsPanel/></main>;
}
