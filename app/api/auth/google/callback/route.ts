import {recordRuntimeError} from '@/lib/observability/runtime-signals';
import {IdentityError} from '@/lib/identity/guest-crypto';
import {db} from '@/lib/news';
import {googleCredentials,guestSigningSecret} from '@/lib/identity/config';
import {completeGoogleLogin} from '@/lib/identity/google/service';
import {clearOAuthCookie,GoogleCallbackError} from '@/lib/identity/google/flow';
import {GoogleProtocolError} from '@/lib/identity/google/protocol';
import {loginRedirect} from '@/lib/identity/google/http';
export async function GET(request:Request){
  try{const result=await completeGoogleLogin(request,db(),googleCredentials(),guestSigningSecret());return loginRedirect(result.location,[...result.cookies,clearOAuthCookie()]);}
  catch(error){
    const failedSystem = error instanceof GoogleProtocolError ? error.stage !== 'token_invalid_grant'
      : error instanceof GoogleCallbackError ? error.stage === 'provider_exchange'
      : error instanceof IdentityError ? ['UNAVAILABLE','CONFIGURATION','PROVIDER_CONFLICT'].includes(error.code)
      : true;
    if (failedSystem) recordRuntimeError('AUTH_SYSTEM_FAILED');
    // Fixed stage only: never log errors, requests, cookies, provider responses or identity values.
    console.warn('google_callback_failed',error instanceof GoogleCallbackError||error instanceof GoogleProtocolError?error.stage:'account_completion');
    return loginRedirect('/?login=failed',[clearOAuthCookie()]);}
}
