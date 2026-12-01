import {requireAdminSession} from '@/lib/admin/session';
import AiMemberControls from '@/components/admin/ai-member-controls';
export const dynamic='force-dynamic';
export default async function Page(){await requireAdminSession();return <AiMemberControls/>;}
