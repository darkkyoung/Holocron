import {env} from 'cloudflare:workers';
import {getAdminSession} from '@/lib/admin/session';
import {gateway,policy,type SnapshotReader} from '@/lib/racing-broadcast/gateway';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(!await getAdminSession())return Response.json({phase:'COMING_SOON'},{status:403,headers:policy});
 return gateway(req,(env as unknown as {RACING_BROADCAST_READER?:SnapshotReader}).RACING_BROADCAST_READER);}
