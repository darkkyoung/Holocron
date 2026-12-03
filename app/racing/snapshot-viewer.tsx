'use client';
import {useEffect,useState} from 'react';
import {RacingPerformance,type RacingQuality} from './performance';
import WatchScreen,{type View} from './watch-screen';

export default function SnapshotViewer({manual=false,preview=false,diagnostics=false}:{manual?:boolean;preview?:boolean;diagnostics?:boolean}){
 const [metrics]=useState(()=>diagnostics?new RacingPerformance():undefined);
 const [quality,setQuality]=useState<RacingQuality>('auto');
 useEffect(()=>{metrics?.commit('viewer');});
 const [accessEnded,endAccess]=useState(false);
 const [archive,setArchive]=useState<{race:string;start:number}[]>([]);
 useEffect(()=>{if(preview)return;const abort=new AbortController();fetch('/api/racing/watch?archive=1',{cache:'no-store',credentials:'same-origin',signal:abort.signal}).then(async r=>{if(r.ok){const v=await r.json() as {races?:{race:string;start:number}[]};setArchive(v.races??[]);}}).catch(()=>{});return ()=>abort.abort();},[preview]);
 const [view,set]=useState<View>({phase:'WAITING',riders:[]}),[replay,seek]=useState<number|null>(null),[paused,pause]=useState(false),[lost,offline]=useState(false);
 useEffect(()=>{
  const q=new URLSearchParams(location.search),race=q.get('race');let timer:ReturnType<typeof setTimeout>,closed=false;const abort=new AbortController(),anchor=performance.now();let inFlight=false;
  async function update(){
   if(closed||document.hidden||inFlight)return;
   inFlight=true;
   const sent=performance.now();
   let ok=false,scheduleReadMs:number|undefined;
   try{const params=new URLSearchParams();if(race&&!preview)params.set('race',race);
    if(replay!==null)params.set('offset',String(Math.min(view.replayEnd??replay,replay+(paused?0:Math.floor(performance.now()-anchor)))));
    const response=await fetch((preview?'/api/admin/racing/preview?':'/api/racing/watch?')+params,{cache:'no-store',credentials:'same-origin',signal:abort.signal});
    if(response.status===403||response.status===401||response.status===410){if(!closed)endAccess(true);return;}
    if(!response.ok)throw Error('unavailable');
    const timing=/^schedule;dur=(\d+(?:\.\d+)?)$/.exec(response.headers.get('Server-Timing')??'');
    scheduleReadMs=timing?Number(timing[1]):undefined;
    const v=await response.json() as View;ok=true;
    if(!closed){
     // A waiting room can return identical empty snapshots for hours.
     set(old=>!v.race&&!old.race&&v.phase===old.phase?old:v);
     offline(false);
    }
   }catch{if(!closed)offline(true);}finally{
    inFlight=false;
    if(!closed)metrics?.request(sent,performance.now(),ok,scheduleReadMs);
   }
   if(!closed&&!document.hidden)timer=setTimeout(update,500);
  }
  function onVisibility(){
   clearTimeout(timer);
   if(!document.hidden)void update();
  }
  document.addEventListener('visibilitychange',onVisibility);
  void update();return ()=>{closed=true;abort.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',onVisibility);};
 },[replay,paused,view.replayEnd,preview,metrics]);
 const [held,hold]=useState<View|null>(null);
 const shown=replay===null&&held&&held.race===view.race?held:view;
 const displayMs=replay===null?shown.offset:shown.replayCursor;
 if(accessEnded)return <p>COMING SOON · 비공개 Alpha 관람 세션이 종료되었습니다.</p>;
 return <WatchScreen {...{shown,displayMs,preview,manual,quality,setQuality,metrics,lost,archive}} ended={view.previewEnded}
   replaying={replay!==null} playback={[replay??'live',paused,Boolean(held),lost].join('/')}>
 {replay===null&&view.race&&(held||(view.replayEnd===undefined&&!view.previewEnded))&&<button onClick={()=>hold(held?null:view)}>{held?(view.previewEnded?'구간 마지막 장면으로':'실시간으로 복귀'):'화면 일시정지'}</button>}
 {view.replayEnd!==undefined&&<footer><button onClick={()=>{hold(null);pause(false);seek(-3600000);}}>예선 다시보기</button><button onClick={()=>{hold(null);pause(false);seek(0);}}>본경기 다시보기</button>{replay!==null&&<><button onClick={()=>{seek(view.replayCursor??0);pause(!paused);}}>{paused?'재생':'일시정지'}</button><input aria-label="다시보기 위치" type="range" min={-3600000} max={view.replayEnd} value={view.replayCursor??0} onChange={e=>seek(Number(e.target.value))}/><button onClick={()=>seek(null)}>{manual?'시험 결과':'공식 결과'}</button></>}</footer>}
 </WatchScreen>;
}
