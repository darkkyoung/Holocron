import {policy} from '../racing-broadcast/gateway';
import {sameOriginMutation} from '../racing-admin/commands';
import {backupSchedule,changeSchedule,readSchedule,ScheduleError} from './schedule';
import type {Pack} from './reader';

export const reply = (body:unknown, status=200) => Response.json(body,{status,headers:policy});

export async function command(req:Request) {
  if (!sameOriginMutation(req,new URL(req.url).origin)) throw new ScheduleError(403,'FORBIDDEN');
  const raw = await req.text();
  if (raw.length > 8192) throw new ScheduleError(413,'TOO_LARGE');
  let cmd;
  try { cmd = JSON.parse(raw); } catch { throw new ScheduleError(400,'INVALID_COMMAND'); }
  if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd)) throw new ScheduleError(400,'INVALID_COMMAND');
  return cmd as Record<string,unknown>;
}
export function controlError(e:unknown) {
  return e instanceof ScheduleError ? reply({error:e.message},e.status) : reply({error:'CONTROL_UNAVAILABLE'},503);
}
export async function manualControl(req:Request, db:D1Database, pack:Pack) {
  try {
    if (req.method === 'POST') return reply(await changeSchedule(db,pack,await command(req)));
    const {schedule} = await readSchedule(db,pack);
    if (new URL(req.url).search === '?backup=1') {
      const response = reply(backupSchedule(pack,schedule));
      response.headers.set('Content-Disposition','attachment; filename="racing-schedule-r'+schedule.revision+'.json"');
      return response;
    }
    return reply({mode:pack.mode,...schedule,observedAt:Date.now()});
  } catch (e) { return controlError(e); }
}
