import {encode,readCookie,signCookie,verifyCookie} from '../identity/signed-cookie';
import {gateway} from '../racing-broadcast/gateway';
import {command,controlError,reply} from './control';
import {manualReader,type Pack,type Race} from './reader';
import {HOUR} from './schedule';

const NAME = 'holocron_racing_preview';
const DOMAIN = 'racing-private-preview-v1';
export const PREVIEW_PATH = '/api/admin/racing/preview';
const lifetime = 3*3600;
function windowFor(stage:unknown,race:Race):[number,number] | null {
  switch (stage) {
    case 'full': return [-HOUR,race.end];
    case 'qualifying': return [-HOUR,-120001];
    case 'preshow': return [-120000,-1];
    case 'main': return [0,race.podiumAt-1];
    case 'podium': return [race.podiumAt,race.end];
    default: return null;
  }
}

export async function preview(req:Request, pack:Pack, nonce:string, secret:string|undefined) {
  try {
    if (!secret) return reply({error:'CONTROL_UNAVAILABLE'},503);
    // Use the existing admin credential format and isolate its signing domain from the session token.
    const signingKey = encode(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(DOMAIN+'\0'+secret))));
    if (req.method === 'POST') {
      const {id,stage} = await command(req);
      const race = pack.races.find(r => r.id===id);
      if (!race || !windowFor(stage,race)) return reply({error:'INVALID_STAGE'},400);
      const ticket = await signCookie({id,stage,packId:pack.packId,nonce,anchor:Date.now()},DOMAIN,signingKey,lifetime);
      const response = reply({started:true});
      response.headers.set('Set-Cookie',NAME+'='+ticket+'; Path='+PREVIEW_PATH+'; Max-Age='+lifetime+'; HttpOnly; Secure; SameSite=Strict');
      return response;
    }
    let ticket;
    try { ticket = await verifyCookie(readCookie(req,NAME),DOMAIN,signingKey,lifetime); }
    catch { return reply({error:'PREVIEW_EXPIRED'},410); }
    const race = pack.races.find(r => r.id===ticket.id);
    if (!race || ticket.nonce!==nonce || ticket.packId!==pack.packId) return reply({error:'PREVIEW_EXPIRED'},410);
    const window = windowFor(ticket.stage,race);
    if (!window || typeof ticket.anchor!=='number') return reply({error:'INVALID_STAGE'},400);
    const params = new URL(req.url).searchParams;
    if ([...params.keys()].some(k => !['offset','segment','from'].includes(k) || params.getAll(k).length!==1)) return reply({error:'INVALID_REQUEST'},400);
    if (params.has('offset') && ticket.stage!=='full') return reply({error:'LIVE_ONLY'},409);
    const now = Date.now();
    const start = ticket.anchor-window[0];
    const clock = ticket.stage==='full' ? now : Math.min(now,start+window[1]);
    const response = await gateway(req,manualReader({...pack,races:[{...race,start}]},()=>clock,{
      segmentFloor:window[0],segmentCeiling:window[1],allowReplay:ticket.stage==='full',
    }));
    if (!response.ok) return response;
    const snapshot = await response.json() as Record<string,unknown>;
    if (ticket.stage!=='full') { delete snapshot.replayEnd; delete snapshot.replayCursor; }
    return reply({...snapshot,serverMs:now,previewEnded:now>=start+window[1]});
  } catch (e) { return controlError(e); }
}
