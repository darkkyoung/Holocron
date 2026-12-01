import {getAdminSession} from '@/lib/admin/session';
import {db} from '@/lib/news';
import {handleMemberControls} from '@/lib/assistant/member-controls';
const handle=(request:Request)=>handleMemberControls(request,{authorized:async()=>!!await getAdminSession(),database:db});
export {handle as GET,handle as POST};
