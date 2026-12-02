import {db} from '@/lib/news';
import {assistantGenerationConfig} from '@/lib/assistant/generation-config';
import {freeAssistantApproved} from '@/lib/assistant/free-release';
import {handleFreeMvp} from '@/lib/assistant/free-mvp';

export function POST(request:Request){
  const config=assistantGenerationConfig();
  return handleFreeMvp(request,{
    database:db,enabled:freeAssistantApproved&&config.enabled,accountSecret:config.identitySecrets.account,
    abuseSecret:config.abuseSecret,profileId:config.profileId,apiKey:config.apiKey,
    // No provider transport is installed in this release.
    fetcher:null,
  });
}
