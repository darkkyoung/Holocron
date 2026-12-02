import type {Pack} from './reader';

export const HOUR = 3600000;
export const SCHEDULE_FORMAT = 'holocron-manual-schedule-v1';
export type Slot = {id:string; start:number; cancelled:boolean};
export type Schedule = {revision:number; races:Slot[]};
type Stored = {raw:string|null; schedule:Schedule};

export class ScheduleError extends Error {
  constructor(readonly status:number, code:string) { super(code); }
}
const invalid = () => new ScheduleError(400, 'INVALID_SCHEDULE');
const settingKey = (pack:Pack) => 'racing.manual.schedule.v1.' + pack.packId;
const defaults = (pack:Pack) => pack.races.map(({id,start}) => ({id,start,cancelled:false}));

function validate(pack:Pack, value:unknown): Schedule {
  const state = value as Partial<Schedule> | null;
  if (!state || !Number.isSafeInteger(state.revision) || state.revision! < 0 ||
      !Array.isArray(state.races) || state.races.length !== pack.races.length) throw invalid();
  const races = pack.races.map(({id}) => {
    const row = state.races!.find(r => r?.id === id);
    if (!row || typeof row.cancelled !== 'boolean' || !Number.isSafeInteger(row.start) ||
        row.start % 60000 !== 0 || row.start < Date.UTC(2000,0) || row.start >= Date.UTC(2100,0)) throw invalid();
    return {id,start:row.start,cancelled:row.cancelled};
  });
  const active = races.filter(r => !r.cancelled).sort((a,b) => a.start-b.start);
  for (let i=1; i<active.length; i++) {
    const previous = active[i-1];
    const end = pack.races.find(r => r.id === previous.id)!.end;
    if (previous.start + end >= active[i].start-HOUR) throw new ScheduleError(409,'OVERLAP');
  }
  return {revision:state.revision!, races};
}

export async function readSchedule(db:D1Database, pack:Pack):Promise<Stored> {
  const raw = await db.prepare('SELECT value FROM settings WHERE key=?').bind(settingKey(pack)).first<string>('value');
  if (raw === null) return {raw, schedule:{revision:0,races:defaults(pack)}};
  try { return {raw, schedule:validate(pack, JSON.parse(raw))}; }
  catch { throw new ScheduleError(503,'SCHEDULE_UNAVAILABLE'); }
}

export function scheduledPack(pack:Pack, schedule:Schedule):Pack {
  const races = schedule.races.filter(r => !r.cancelled).map(slot => ({
    ...pack.races.find(r => r.id === slot.id)!, start:slot.start,
  })).sort((a,b) => a.start-b.start);
  return {...pack,races};
}

export function backupSchedule(pack:Pack, schedule:Schedule) {
  return {format:SCHEDULE_FORMAT,packId:pack.packId,...schedule};
}

export async function changeSchedule(db:D1Database, pack:Pack, cmd:Record<string,unknown>, now=Date.now()) {
  const {raw,schedule} = await readSchedule(db,pack);
  if (schedule.revision !== cmd.revision) throw new ScheduleError(409,'STALE_REVISION');
  let races = schedule.races.map(r => ({...r}));
  if (cmd.action === 'restore') {
    const backup = cmd.backup as ReturnType<typeof backupSchedule> | null;
    if (backup?.format !== SCHEDULE_FORMAT || backup.packId !== pack.packId) throw invalid();
    races = validate(pack,backup).races;
  } else if (cmd.action === 'week') {
    const first = cmd.start;
    if (races.length !== 7 || typeof first !== 'number' || !Number.isSafeInteger(first) ||
        new Date(first+9*HOUR).getUTCDay() !== 1 || (first+9*HOUR) % (24*HOUR) !== 21*HOUR) throw invalid();
    races = races.map((r,i) => ({...r,start:first+i*24*HOUR,cancelled:false}));
  } else {
    const row = races.find(r => r.id === cmd.id);
    if (!row) throw invalid();
    if (cmd.action === 'cancel') row.cancelled = true;
    else if (cmd.action === 'reserve' && typeof cmd.start === 'number') {
      row.start = cmd.start;
      row.cancelled = false;
    } else throw invalid();
  }
  const next = validate(pack,{revision:schedule.revision+1,races});
  const changed = next.races.filter((r,i) => r.start !== schedule.races[i].start || r.cancelled !== schedule.races[i].cancelled);
  if (!changed.length) return schedule;
  const deadline = Math.min(...changed.map(r => {
    const old = schedule.races.find(s => s.id === r.id)!;
    // A cancelled booking never went on air; a new reservation must still be in the future.
    return Math.min(old.cancelled ? Infinity : old.start-HOUR, r.cancelled && !old.cancelled ? Infinity : r.start-HOUR);
  }));
  if (now >= deadline) throw new ScheduleError(409,'BROADCAST_LOCKED');
  const key = settingKey(pack), value = JSON.stringify(next);
  // Check the deadline again inside the atomic write, including two writers creating revision one.
  const result = raw === null
    ? await db.prepare("INSERT INTO settings(key,value) SELECT ?,? WHERE unixepoch('now')*1000 < ? ON CONFLICT(key) DO NOTHING")
        .bind(key,value,deadline).run()
    : await db.prepare("UPDATE settings SET value=? WHERE key=? AND value=? AND unixepoch('now')*1000 < ?")
        .bind(value,key,raw,deadline).run();
  if (result.meta.changes !== 1) throw new ScheduleError(409,'STALE_OR_LOCKED');
  return next;
}
