import {policy, type SnapshotReader} from '../racing-broadcast/gateway';
import type {Entry} from '../racing-broadcast/projection';
import {HOUR} from './schedule';
import {currentFrame, latestIndex, LIVE_WINDOW_MS, publishedFrames, REPLAY_CHUNK_MS, type SegmentResponse} from './segments';

type Block = {at:number; data:string};
export type Race = {id:string; start:number; end:number; podiumAt:number; blocks:Block[]};
export type Pack = {packId:string; mode:'manual-premiere-v1'|'manual-premiere-v2'; entries:Entry[]; races:Race[]};
declare const __MANUAL_PREMIERE__: Pack | null;
export const manualPack = __MANUAL_PREMIERE__;

type ReaderOptions = {segmentFloor?:number; segmentCeiling?:number; allowReplay?:boolean};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:policy});
const invalid=()=>reply({error:'INVALID_REQUEST'},400);
const outOfRange=()=>reply({error:'OUT_OF_RANGE'},400);
const liveOnly=()=>reply({error:'LIVE_ONLY'},409);
const offsetPattern=/^-?\d{1,10}$/;

export function manualReader(pack:Pack, clock=Date.now, options:ReaderOptions={}):SnapshotReader {
  return {async fetch(request) {
    const now=clock();
    const params=new URL(request.url).searchParams;
    if (params.toString()==='archive=1') {
      if (options.allowReplay===false) return liveOnly();
      return reply({races:pack.races.filter(r=>now>=r.start+r.end)
        .map(r=>({race:r.id,start:r.start})).reverse()});
    }
    const id=params.get('race'), seek=params.get('offset');
    const kind=params.get('segment'), fromParam=params.get('from');
    const fields=kind===null ? ['race','offset'] : ['race','segment','from'];
    if ([...params.keys()].some(k=>!fields.includes(k)||params.getAll(k).length!==1) ||
        (id!==null&&!/^manual:\d{4}-\d{2}-\d{2}$/.test(id)) ||
        (seek!==null&&!offsetPattern.test(seek)) ||
        (kind!==null&&kind!=='live'&&kind!=='replay') ||
        (kind==='replay' ? fromParam===null||!offsetPattern.test(fromParam) : fromParam!==null)) return invalid();

    const race=id!==null ? pack.races.find(r=>r.id===id) :
      pack.races[latestIndex(pack.races,r=>r.start-HOUR,now)] ?? pack.races[0];
    if (!race) return reply({phase:'OFFLINE'});
    const floor=Math.max(-HOUR,options.segmentFloor??-HOUR);
    const ceiling=Math.min(race.end,options.segmentCeiling??race.end);
    const elapsed=now-race.start, edge=Math.min(elapsed,ceiling);
    const canReplay=elapsed>=race.end && floor===-HOUR && ceiling===race.end && options.allowReplay!==false;
    if ((seek!==null||kind==='replay')&&!canReplay) return liveOnly();
    if (edge<floor) return reply({phase:'SCHEDULED',...(kind==='live'?{start:race.start}:{})});

    try {
      if (kind!==null) {
        const from=kind==='live' ? Math.max(floor,edge-LIVE_WINDOW_MS) : Number(fromParam);
        if (from<floor || from>edge) return outOfRange();
        const through=kind==='live' ? edge : Math.min(from+REPLAY_CHUNK_MS,edge);
        const frames=await publishedFrames(race,from,through);
        const segment:SegmentResponse={kind,race:race.id,start:race.start,serverMs:now,offset:elapsed,
          from,through,entries:pack.entries,frames,...(canReplay?{replayEnd:race.end,podiumAt:race.podiumAt}:{})};
        return reply(segment);
      }
      const cursor=seek===null ? edge : Number(seek);
      if (cursor<floor || cursor>edge) return outOfRange();
      const row=await currentFrame(race,cursor);
      return reply({race:race.id,start:race.start,serverMs:now,offset:seek===null?elapsed:cursor,entries:pack.entries,
        ...row[1],...((row[1].phase==='RACE'||row[1].phase.startsWith('QUALIFYING R'))?{sampleAt:row[0]}:{}),...(canReplay?{replayEnd:race.end,replayCursor:cursor}:{})});
    } catch {
      return reply({phase:'WAITING'},503);
    }
  }};
}
