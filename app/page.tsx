import {freeAssistantApproved} from '@/lib/assistant/free-release';
import {assistantRetrievalConfig} from '@/lib/assistant/config';
import Newsroom from './newsroom';
import AnnouncementPopup from '@/components/announcement/announcement-popup';
import { loadArchive } from '@/lib/news/archive';
import PageViewTracker from '@/components/analytics/page-view-tracker';
import {loadSiteCopy} from '@/lib/site-copy-repository';
import PublicGeometry from '@/components/background/public-geometry';
export const dynamic='force-dynamic';
export default async function Home({searchParams}:{searchParams:Promise<{work?:string|string[]}>}) {
  const [archive,copy]=await Promise.all([loadArchive(),loadSiteCopy()]);
  const requested=(await searchParams).work;
  const initialWork=typeof requested==='string'&&archive.workOptions.some(work=>work.id===requested)?requested:'';
  return <PublicGeometry variant="news"><PageViewTracker route="news"/><AnnouncementPopup/><Newsroom {...archive} initialWork={initialWork} copy={copy} assistantEnabled={freeAssistantApproved&&assistantRetrievalConfig().enabled}/></PublicGeometry>;
}
