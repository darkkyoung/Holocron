// Only public, already released projections enter the client clock.
import type {Entry, Shot} from '../../lib/racing-broadcast/projection';
import {REPLAY_CHUNK_MS as REPLAY_CHUNK,type SegmentResponse} from '../../lib/racing-manual/segment-contract';
import type {MotionSample} from '../../prototypes/galactic-racing-v2/released-motion';

export const LIVE_DELAY = 3000;
export {REPLAY_CHUNK};
const REPLAY_CACHE_SIZE = 4;
const FIRST = -3600000;
export type PremiereView = Shot & {
  race?:string; start?:number; entries?:Entry[]; offset?:number; replayEnd?:number;
  replayCursor?:number; previewEnded?:boolean;
};
export type ReleasedWindow = SegmentResponse & {previewEnded?:boolean};
type Row = {at:number; view:PremiereView; qualifyingSlot?:string};
type Window = Omit<ReleasedWindow,'frames'> & {rows:Row[]};

function prepare(segment:ReleasedWindow):Window {
  const {frames,...header} = segment;
  if (!Number.isFinite(header.offset) || !Number.isFinite(header.from) || !Number.isFinite(header.through) ||
      header.from > header.through || !frames.length || frames[0][0] !== header.from ||
      (header.kind === 'live' && header.through > header.offset))
    throw Error('Invalid released window');
  const rows:Row[] = [];
  let subject:string|undefined, lastMovement = -Infinity;
  for (const [at,shot] of frames) {
    const prev = rows.at(-1);
    if (!Number.isFinite(at) || at < header.from || at > header.through || (prev && at <= prev.at))
      throw Error('Invalid released frame');
    if (shot.phase.startsWith('QUALIFYING R')) {
      const present = shot.riders.filter(r=>r.x!==undefined && r.z!==undefined);
      const moving = present.filter(r=>{
        const old = prev?.view.riders.find(p=>p.slot===r.slot);
        return old?.x!==undefined && old.z!==undefined && Math.hypot(old.x-r.x!,old.z-r.z!)>.05;
      });
      if (moving.some(r=>r.slot===subject)) lastMovement=at;
      if (!present.some(r=>r.slot===subject) || (moving.length && at-lastMovement>600)) {
        subject=(moving[0]??present[0])?.slot;
        if (moving.length) lastMovement=at;
      }
    } else subject=undefined;
    rows.push({at,view:{...shot, race:header.race, start:header.start, entries:header.entries,offset:at},qualifyingSlot:subject});
  }
  return {...header,rows};
}

function atTime(window:Window, cursor:number, official:number):MotionSample {
  const rows=window.rows;
  let low=0,high=rows.length;
  while (low<high) {
    const mid=(low+high)>>>1;
    if (rows[mid].at<=cursor) low=mid+1; else high=mid;
  }
  const before=rows[low-1], next=rows[low];
  // Ranks, events and camera cuts remain on the preceding row until the display
  // cursor reaches the event, even if the next frame was already authorized.
  const after=next?.view.phase===before.view.phase ? next : before;
  const gap=after.at-before.at;
  return {previous:before.view,current:after.view,mix:gap?(cursor-before.at)/gap:0,
    cursorMs:cursor,lagMs:Math.max(0,official-cursor),sampleGapMs:gap,
    mode:gap?'interpolating':cursor>=window.through?'holding':'direct',qualifyingSlot:before.qualifyingSlot};
}

export class PremiereClock {
  private liveWindow?:Window;
  private cache = new Map<number,Window>();
  private cursor=0;
  private anchor=0;
  private lastOfficialAt=0;
  private replayOrigin=FIRST;
  replaying=false;
  paused=false;
  speed=1;

  get atLiveEnd() {return !this.replaying && this.cursor===this.liveWindow?.through;}
  get race() {return this.liveWindow?.race;}
  get start() {return this.liveWindow?.start;}
  get observedOffset() {return this.liveWindow?.offset;}
  get ended() {return this.liveWindow?.previewEnded===true;}
  get replayEnd() {
    const end=this.liveWindow?.replayEnd;
    return end!==undefined && (this.replaying || this.cursor>=end) ? end : undefined;
  }
  get podiumAt(){return this.replayEnd===undefined?undefined:this.liveWindow?.podiumAt;}
  get position() {return this.cursor;}
  official(now:number) {
    const w=this.liveWindow;
    if (!w) return undefined;
    return w.offset+(w.previewEnded?0:Math.max(0,now-this.lastOfficialAt));
  }

  live(segment:ReleasedWindow,now:number) {
    const window=prepare(segment);
    if (window.kind!=='live') throw Error('Expected live segment');
    const old=this.liveWindow;
    const same=old?.race===window.race && old.start===window.start;
    if (same && (window.through<old.through || window.offset<old.offset)) throw Error('Released clock regressed');
    if (same) this.sample(now);
    else this.clear();
    this.liveWindow=window;
    this.lastOfficialAt=now;
    if (!this.replaying) {
      const target=Math.max(window.from,Math.min(window.through,window.offset-LIVE_DELAY));
      // A reconnect starts at the on-air point. Between requests the monotonic
      // browser clock runs at 1×; latency spikes cannot force a rewind.
      this.cursor=same ? Math.max(this.cursor,target) : target;
      // A trial can begin with only one permitted row. Accumulate the normal
      // delay from that first row rather than advancing and starving every poll.
      const warmup=target===window.from && window.replayEnd===undefined && !window.previewEnded
        ? Math.max(0,LIVE_DELAY-(window.offset-window.from)) : 0;
      this.anchor=now+warmup;
    }
  }

  replay(segment:ReleasedWindow,now:number) {
    if (!this.replaying || segment.kind!=='replay' || segment.race!==this.race || segment.start!==this.start ||
        segment.replayEnd!==this.replayEnd || segment.through>(this.replayEnd??-Infinity))
      throw Error('Replay identity changed');
    const window=prepare(segment);
    this.sample(now); // account for any time spent waiting at a chunk boundary
    this.cache.set(window.from,window);
    while (this.cache.size>REPLAY_CACHE_SIZE) {
      const victim=[...this.cache.keys()].sort((a,b)=>Math.abs(b-this.cursor)-Math.abs(a-this.cursor))[0];
      this.cache.delete(victim);
    }
  }

  private chunk(at:number) {return Math.floor(at/REPLAY_CHUNK)*REPLAY_CHUNK;}
  private currentWindow() {
    if (!this.replaying) return this.liveWindow;
    const chunk=this.chunk(this.cursor);
    const found=this.cache.get(chunk);
    if (found && this.cursor<=found.through) return found;
    const prev=this.cache.get(chunk-REPLAY_CHUNK);
    return prev?.through===this.cursor ? prev : undefined;
  }
  nextChunk() {
    if (!this.replaying) return undefined;
    const at=this.chunk(this.cursor),window=this.currentWindow();
    if (!window || (window.from!==at && this.cursor<(this.replayEnd??Infinity))) return at;
    const next=at+REPLAY_CHUNK;
    if (!this.paused && this.cursor+2500*this.speed>=next && next<(this.replayEnd??-Infinity) &&
        !this.cache.has(next)) return next;
    return undefined;
  }

  sample(now:number):MotionSample|null {
    const elapsed=Math.max(0,now-this.anchor);
    this.anchor=Math.max(now,this.anchor);
    let window=this.currentWindow();
    if (!window) return null;
    if (!this.paused) {
      let through=window.through;
      // Cached adjacent chunks allow uninterrupted playback across boundaries.
      if (this.replaying) {
        for (let key=window.from+REPLAY_CHUNK;this.cache.has(key)&&key===through;key+=REPLAY_CHUNK)
          through=this.cache.get(key)!.through;
      }
      this.cursor=Math.min(through,this.cursor+elapsed*this.speed);
      window=this.currentWindow()??window;
      if (this.replaying && this.cursor===window.replayEnd) this.paused=true;
    }
    const official=this.official(now)??this.cursor;
    const onAir=Math.min(official,window.replayEnd??Infinity);
    return atTime(window,this.cursor,this.replaying?this.cursor:onAir);
  }

  seek(at:number,now:number) {
    const end=this.replayEnd;
    if (end===undefined||!Number.isFinite(at)) return false;
    this.cursor=Math.max(FIRST,Math.min(end,at));
    this.anchor=now;
    this.replaying=true;
    return true;
  }
  play(at:number,now:number) {
    if (this.seek(at,now)) {
      this.replayOrigin=this.cursor;
      this.paused=false;
    }
  }
  resumeAt(now:number) {this.anchor=now;}
  changeSpeed(rate:number,now:number) {
    if (this.replaying && [.5,1,2,4].includes(rate)) {
      this.sample(now);
      this.speed=rate;
    }
  }
  pause(now:number) {
    if (this.replaying) {
      this.sample(now);
      if (this.paused && this.cursor===this.replayEnd) this.seek(this.replayOrigin,now);
      this.paused=!this.paused;
    }
  }
  stop(now:number) {
    if (!this.replaying) return;
    this.replaying=this.paused=false;
    this.speed=1;
    this.cursor=this.liveWindow!.through;
    this.anchor=now;
  }
  clear() {
    this.liveWindow=undefined;
    this.cache.clear();
    this.replaying=this.paused=false;
    this.speed=1;
    this.cursor=this.anchor=this.lastOfficialAt=0;
    this.replayOrigin=FIRST;
  }
}
