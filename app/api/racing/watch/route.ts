import {env} from 'cloudflare:workers';
import {getAdminSession} from '@/lib/admin/session';
import {gateway,policy,type SnapshotReader} from '@/lib/racing-broadcast/gateway';
import {manualPack,manualReader} from '@/lib/racing-manual/reader';
import {readSchedule,scheduledPack} from '@/lib/racing-manual/schedule';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(!await getAdminSession())return Response.json({phase:'COMING_SOON'},{status:403,headers:policy});
 if(manualPack){
  try {
   if(!env.DB)throw Error('SCHEDULE_UNAVAILABLE');
   const {schedule}=await readSchedule(env.DB,manualPack);
   return gateway(req,manualReader(scheduledPack(manualPack,schedule)));
  } catch {return Response.json({phase:'WAITING'},{status:503,headers:policy});}
 }
 return gateway(req,(env as unknown as {RACING_BROADCAST_READER?:SnapshotReader}).RACING_BROADCAST_READER);}
