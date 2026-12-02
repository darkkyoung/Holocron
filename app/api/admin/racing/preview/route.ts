import {adminSessionSecret,getAdminSession} from '@/lib/admin/session';
import {manualPack} from '@/lib/racing-manual/reader';
import {preview} from '@/lib/racing-manual/preview';
import {reply} from '@/lib/racing-manual/control';

export const dynamic = 'force-dynamic';
async function handle(req:Request) {
  const admin = await getAdminSession();
  if (!admin) return reply({error:'LOGIN_REQUIRED'},401);
  if (!manualPack) return reply({error:'UNAVAILABLE'},404);
  return preview(req,manualPack,admin.nonce,adminSessionSecret());
}
export {handle as GET, handle as POST};
