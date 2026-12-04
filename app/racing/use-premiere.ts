'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {blendPose} from '../../prototypes/galactic-racing-v2/released-motion';
import type {MotionSample} from '../../prototypes/galactic-racing-v2/released-motion';
import type {RacingPerformance} from './performance';
import {PremiereClock,type PremiereView,type ReleasedWindow} from './premiere-clock';

const LIVE_POLL=2000, AUTH_REFRESH=15000, HUD_INTERVAL=250;
const waiting:PremiereView={phase:'WAITING',riders:[]};
type Archive={race:string;start:number}[];
type Actions={playReplay(at:number):void;seek(at:number):void;stopReplay():void;togglePause():void;setSpeed(rate:number):void};
const initial={
  view:waiting,displayMs:undefined as number|undefined,officialMs:undefined as number|undefined,
  bufferLagMs:0,podiumAt:undefined as number|undefined,replayEnd:undefined as number|undefined,replaying:false,paused:false,speed:1,
  accessEnded:false,recovered:false,lost:false,loading:true,ended:false,live:true,
};

function displayView(sample:MotionSample):PremiereView {
  const row=sample.previous;
  if (!sample.sampleGapMs || !sample.mix) return row;
  const riders=row.riders.map(rider=>{
    const next=sample.current.riders.find(r=>r.slot===rider.slot);
    const pose=blendPose(rider,next,sample.mix,sample.sampleGapMs);
    return pose ? {...rider,...pose} : rider;
  });
  return {...row,riders};
}

export function usePremiere({preview,metrics}:{preview:boolean;metrics?:RacingPerformance}) {
  const [state,setState]=useState(initial), [archive,setArchive]=useState<Archive>([]);
  const clockRef=useRef<PremiereClock|null>(null), actions=useRef<Actions|null>(null);
  const visible=useRef(false);
  const sample=useCallback((now:number)=>visible.current?clockRef.current?.sample(now)??null:null,[]);

  useEffect(()=>{
    const clock=new PremiereClock();
    clockRef.current=clock;
    const race=preview?null:new URLSearchParams(location.search).get('race');
    const endpoint=preview?'/api/admin/racing/preview':'/api/racing/watch';
    let closed=false,denied=false,lost=false,rejoin=true;
    let restoredUntil=0;
    let status=waiting, nextCheck=0, retryAt=0, loading=true, generation=0;
    let controller:AbortController|undefined, loadingChunk:number|undefined;
    const archiveAbort=new AbortController();

    function publish() {
      if (closed) return;
      const now=performance.now(), frame=sample(now), displayMs=frame?.cursorMs;
      const officialMs=visible.current?clock.observedOffset:undefined;
      const ended=clock.ended && frame!==null && clock.atLiveEnd;
      const replayEnd=clock.replayEnd, replaying=clock.replaying;
      const view=frame?{...displayView(frame),offset:displayMs,replayEnd,previewEnded:ended,
        ...(replaying?{replayCursor:displayMs}:{})}:status;
      const next={view,displayMs,officialMs,podiumAt:clock.podiumAt,bufferLagMs:frame?.lagMs??0,replayEnd,
        replaying,paused:clock.paused,speed:clock.speed,accessEnded:denied,
        lost,recovered:!denied&&now<restoredUntil,loading:loading||(replaying&&!frame)||(!replaying&&clock.atLiveEnd&&!ended&&replayEnd===undefined&&officialMs!==undefined&&clock.official(now)!-officialMs>3000),ended,live:!replaying};
      // Waiting rooms and paused Replay do not need to render four times per second.
      setState(old=>old.view.phase===view.phase && old.view.race===view.race && old.view.start===view.start && old.displayMs===displayMs &&
        old.replayEnd===replayEnd && old.paused===clock.paused && old.speed===clock.speed && old.ended===ended &&
        old.accessEnded===denied && old.recovered===next.recovered && old.lost===lost && old.loading===next.loading && old.replaying===replaying &&
        Math.floor((old.officialMs??0)/1000)===Math.floor((officialMs??0)/1000) ? old:next);
    }
    function interrupt() {
      generation++;
      controller?.abort();
      controller=undefined; loadingChunk=undefined;
    }
    function deny() {
      denied=true; visible.current=false; clock.clear(); status=waiting;
      archiveAbort.abort(); setArchive([]); loading=false; lost=false;
      interrupt(); publish();
    }
    async function pull(kind:'live'|'replay',from:number|undefined) {
      const query=new URLSearchParams({segment:kind});
      const selected=clock.replaying?clock.race:race;
      if (selected && !preview) query.set('race',selected);
      if (from!==undefined) query.set('from',String(from));
      const myGeneration=++generation, sent=performance.now();
      const abort=new AbortController();
      controller=abort; loadingChunk=from;
      let ok=false, scheduleReadMs:number|undefined;
      const timeout=setTimeout(()=>abort.abort(),8000);
      try {
        const response=await fetch(endpoint+'?'+query,{credentials:'same-origin',cache:'no-store',signal:abort.signal});
        if (closed||myGeneration!==generation) return;
        if ([401,403,410].includes(response.status)) {deny();return;}
        if (kind==='replay' && response.status===409) {
          // The server no longer considers this programme replayable.
          clock.clear(); status=waiting; visible.current=false; nextCheck=0;
          rejoin=true; loading=true; ok=true; return;
        }
        if (!response.ok) throw Error('Premiere unavailable');
        const body=await response.json() as ReleasedWindow|{phase:string;start?:number};
        if (closed||myGeneration!==generation||document.hidden) return;
        const timing=/^schedule;dur=(\d+(?:\.\d+)?)$/.exec(response.headers.get('Server-Timing')??'');
        if (timing) scheduleReadMs=Number(timing[1]);
        const now=performance.now();
        if ('kind' in body && body.kind===kind) {
          if (kind==='live') {
            if (rejoin && clock.replaying) clock.resumeAt(now);
            clock.live(body,now);
          } else {
            if (body.from!==from) throw Error('Replay chunk mismatch');
            clock.replay(body,now);
          }
          status=waiting;
        } else if (kind==='live' && 'phase' in body && ['WAITING','OFFLINE','SCHEDULED'].includes(body.phase)) {
          clock.clear();status={phase:body.phase,start:body.start,riders:[]};
        } else throw Error('Invalid Premiere response');
        if (kind==='live') nextCheck=sent+(clock.replaying||clock.ended||clock.replayEnd!==undefined?AUTH_REFRESH:LIVE_POLL);
        if(lost)restoredUntil=now+3000;
        visible.current=true; ok=true; rejoin=false; lost=false; loading=false; retryAt=0;
      } catch {
        if (!closed && myGeneration===generation) {
          lost=true; retryAt=performance.now()+LIVE_POLL; rejoin=true;
          // On failed Replay authorization refresh, require a fresh access check before using the cache.
          if (kind==='live' && clock.replaying) visible.current=false;
        }
      } finally {
        clearTimeout(timeout);
        if (!closed && myGeneration===generation) {
          controller=undefined; loadingChunk=undefined; metrics?.request(sent,performance.now(),ok,scheduleReadMs);
          publish();
          if (ok) pump();
        }
      }
    }
    function pump() {
      if (closed||denied||document.hidden||controller) return;
      const now=performance.now();
      if (now<retryAt) return;
      if (now>=nextCheck || !visible.current) {void pull('live',undefined);return;}
      const need=clock.nextChunk();
      if (need!==undefined) void pull('replay',need);
    }
    function refresh() {
      interrupt(); retryAt=0; nextCheck=0; rejoin=true;
      visible.current=false;
      if (!document.hidden && !denied) {publish();pump();}
    }
    function change(action:(now:number)=>void,interruptChunk=false) {
      if (!visible.current || denied || clock.replayEnd===undefined) return;
      action(performance.now());
      // Dragging within a chunk reuses the active request; authorization checks
      // always finish even when the observer repeatedly seeks.
      if (interruptChunk && loadingChunk!==undefined && loadingChunk!==clock.nextChunk()) interrupt();
      publish();pump();
    }
    actions.current={
      playReplay:at=>change(now=>clock.play(at,now),true),
      seek:at=>change(now=>{clock.seek(at,now);},true),
      stopReplay:()=>change(now=>clock.stop(now),true),
      togglePause:()=>change(now=>clock.pause(now)),
      setSpeed:rate=>change(now=>clock.changeSpeed(rate,now)),
    };
    if (!preview) void fetch(endpoint+'?archive=1',{credentials:'same-origin',cache:'no-store',signal:archiveAbort.signal})
      .then(async response=>{
        if (response.status===401||response.status===403) {if(!closed&&!denied) deny();return;}
        if (response.ok) {
          const {races}=await response.json() as {races:Archive};
          if (!closed&&!denied) setArchive(races??[]);
        }
      }).catch(()=>{});
    const timer=setInterval(()=>{if (!document.hidden&&!denied) {publish();pump();}},HUD_INTERVAL);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('online',refresh);
    refresh();
    return ()=>{
      closed=true; visible.current=false; interrupt(); archiveAbort.abort(); clock.clear(); actions.current=null;
      clearInterval(timer); document.removeEventListener('visibilitychange',refresh);window.removeEventListener('online',refresh);
    };
  },[preview,metrics,sample]);

  return {...state,archive:preview?[]:archive,sample,playReplay:(at:number)=>actions.current?.playReplay(at),
    seek:(at:number)=>actions.current?.seek(at),stopReplay:()=>actions.current?.stopReplay(),
    togglePause:()=>actions.current?.togglePause(),setSpeed:(n:number)=>actions.current?.setSpeed(n)};
}
