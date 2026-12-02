import {getAdminSession} from '@/lib/admin/session';
import {handleDiagnostics} from '@/lib/admin/diagnostics/http';
import {diagnose} from '@/lib/admin/diagnostics/service';
export const dynamic='force-dynamic';
const handle=(request:Request)=>handleDiagnostics(request,async()=>!!await getAdminSession(),diagnose);
export {handle as GET,handle as POST};
