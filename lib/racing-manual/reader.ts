import {policy, type SnapshotReader} from '../racing-broadcast/gateway';
import type {Entry, Shot} from '../racing-broadcast/projection';

type Block = {at:number; data:string};
export type Race = {id:string; start:number; end:number; podiumAt:number; blocks:Block[]};
export type Pack = {packId:string; mode:'manual-premiere-v1'; entries:Entry[]; races:Race[]};
declare const __MANUAL_PREMIERE__: Pack | null;
export const manualPack = __MANUAL_PREMIERE__;

function latest<T>(items:T[], key:(item:T)=>number, limit:number) {
  let low=0, high=items.length;
  while (low<high) {
    const mid=Math.floor((low+high)/2);
    if (key(items[mid])<=limit) low=mid+1;
    else high=mid;
  }
  return low===0 ? undefined : items[low-1];
}

let cached: {block:Block; rows:Promise<[number,Shot][]>} | undefined;
async function decode(block:Block):Promise<[number,Shot][]> {
  const bytes=Uint8Array.from(atob(block.data), c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:policy});
export function manualReader(pack:Pack, clock=Date.now):SnapshotReader {
  return {async fetch(request) {
    const now=clock();
    const params=new URL(request.url).searchParams;
    if (params.toString()==='archive=1') return reply({races:pack.races.filter(r=>now>=r.start+r.end)
      .map(r=>({race:r.id,start:r.start})).reverse()});
    const id=params.get('race'), seek=params.get('offset');
    if ([...params.keys()].some(k=>!['race','offset'].includes(k)||params.getAll(k).length!==1) ||
        (id!==null&&!/^manual:\d{4}-\d{2}-\d{2}$/.test(id)) || (seek!==null&&!/^-?\d{1,10}$/.test(seek)))
      return reply({error:'INVALID_REQUEST'},400);
    const race=id ? pack.races.find(r=>r.id===id) : latest(pack.races,r=>r.start-3600000,now) ?? pack.races[0];
    if (!race) return reply({phase:'OFFLINE'});
    const elapsed=now-race.start, final=elapsed>=race.end;
    if (seek!==null&&!final) return reply({error:'LIVE_ONLY'},409);
    if (elapsed < -3600000) return reply({phase:'SCHEDULED'});
    const cursor=seek===null ? Math.min(elapsed,race.end) : Number(seek);
    if (cursor < -3600000 || cursor>race.end) return reply({error:'OUT_OF_RANGE'},400);
    const block=latest(race.blocks,b=>b.at,cursor);
    if (!block) return reply({phase:'WAITING'},503);
    if (cached?.block!==block) cached={block,rows:decode(block)};
    const current=cached;
    try {
      const row=latest(await current.rows,r=>r[0],cursor);
      if (!row) throw Error('MISSING_SHOT');
      return reply({race:race.id,start:race.start,serverMs:now,offset:seek===null?elapsed:cursor,entries:pack.entries,
        ...row[1],...((row[1].phase==='RACE'||row[1].phase.startsWith('QUALIFYING R'))?{sampleAt:row[0]}:{}),...(final?{replayEnd:race.end,replayCursor:cursor}:{})});
    } catch {
      if (cached===current) cached=undefined;
      return reply({phase:'WAITING'},503);
    }
  }};
}
