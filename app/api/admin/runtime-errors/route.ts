import {getAdminSession} from '@/lib/admin/session';
import {getRuntimeErrors} from '@/lib/observability/runtime-errors';

export const dynamic = 'force-dynamic';
const headers = {'Cache-Control': 'private, no-store', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff'};

export async function GET(request: Request) {
  if (!await getAdminSession()) return Response.json({error: 'UNAUTHORIZED'}, {status: 401, headers});
  const windows = new URL(request.url).searchParams.getAll('minutes');
  const minutes = windows[0] ?? '60';
  if (windows.length > 1 || !['15', '60', '360', '1440'].includes(minutes)) {
    return Response.json({error: 'INVALID_WINDOW'}, {status: 400, headers});
  }
  return Response.json(getRuntimeErrors(Number(minutes)), {headers});
}
