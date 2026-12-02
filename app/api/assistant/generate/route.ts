import {markExpectedUnavailable} from '@/lib/observability/runtime-signals';
// Provider approval is pending. No runtime flag enables a public AI route.
import {assistantErrorResponse} from '@/lib/assistant/http';
import {AssistantError} from '@/lib/assistant/types';
const unavailable=()=>{
  markExpectedUnavailable();
  return assistantErrorResponse(new AssistantError('ASSISTANT_UNAVAILABLE',503));
};
export {unavailable as POST,unavailable as GET,unavailable as PUT,unavailable as PATCH,
  unavailable as DELETE,unavailable as OPTIONS,unavailable as HEAD};
