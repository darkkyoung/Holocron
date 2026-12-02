'use client';
import {useEffect,useState} from 'react';
import {MAIN_SAMPLES} from '@/lib/racing/v5/track-samples';
import {BRANCH_SAMPLES} from '@/lib/racing/v5/track';
import type {Entry,Shot} from '@/lib/racing-broadcast/projection';
import './watch.css';
import {RacingPerformance,type RacingQuality} from './performance';
import PerformancePanel from './performance-panel';
import LiveStage from './live-stage';
type View=Shot&{race?:string;offset?:number;start?:number;replayEnd?:number;replayCursor?:number;previewEnded?:boolean;entries?:Entry[]};
const course=MAIN_SAMPLES.map(p=>p.join(',')).join(' '),branch=BRANCH_SAMPLES.map(p=>p.x+','+p.z).join(' ');
const bounds=MAIN_SAMPLES.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const phases:Record<string,string>={GRID:'예선 최종 그리드',PRESHOW:'본경기 프리쇼',RACE:'본경기',FINAL:'공식 최종 순위',FINISH:'완주 · 잠정 순위',WAITING:'공식 기록을 준비하고 있습니다',OFFLINE:'아직 시작한 경기가 없습니다',SCHEDULED:'방송 예정',UNAVAILABLE:'방송 중지','QUALIFYING INTRO':'퀄리파잉 프리쇼','PODIUM overview':'포디엄 입장','PODIUM third':'3위 입장','PODIUM second':'2위 입장','PODIUM first':'우승자 입장','PODIUM winner':'우승자 소개','PODIUM celebration':'포디엄 축하','PODIUM final':'시상식','PODIUM alert':'포디엄 조사 중','PODIUM evidence':'조사 증거 공개','PODIUM verdict':'실격 및 순위 재분류'};
const format=(ms:number)=>[Math.floor(Math.abs(ms)/60000),String(Math.floor(Math.abs(ms)/1000)%60).padStart(2,'0')].join(':');
export default function Viewer({manual=false,preview=false,diagnostics=false}:{manual?:boolean;preview?:boolean;diagnostics?:boolean}){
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
 const names=new Map(shown.entries?.map(e=>[e.slot,e])),ordered=[...(shown.riders??[])].sort((a,b)=>(a.rank??99)-(b.rank??99));
 if(accessEnded)return <p>COMING SOON · 비공개 Alpha 관람 세션이 종료되었습니다.</p>;
 return <section className="race-watch"><header><b>{replay===null?(preview?'관리자 시험 재생':manual?'시험 방송':'공식 방송'):'다시보기'}</b><strong data-testid="phase">{(manual&&shown.phase==='FINAL'?'시험 경기 최종 순위':phases[shown.phase])??shown.phase}</strong>{displayMs!==undefined&&<time aria-label={replay===null?'방송 경과 시간':'다시보기 위치 시간'}>{displayMs<0?'−':''}{format(displayMs)}</time>}</header>
 {preview&&replay===null&&view.previewEnded&&<p role="status">선택한 시험 재생 구간이 끝났습니다.</p>}
 {lost&&<p role="status">연결을 기다리는 중입니다. 복귀하면 서버 방송 시점에 맞춥니다.</p>}
 <LiveStage view={shown} metrics={metrics} quality={quality} playback={[replay??'live',paused,Boolean(held),lost].join('/')} map={<svg role="img" aria-label="베스퍼 서킷 실시간 위치" viewBox={[bounds[0]-22,bounds[1]-22,bounds[2]-bounds[0]+44,bounds[3]-bounds[1]+44].join(' ')}><polyline points={course}/><polyline points={branch}/>{ordered.filter(r=>r.x!==undefined).map(r=><g key={r.slot}><circle cx={r.x} cy={r.z} r={shown.cue?.slot===r.slot?9:6} fill={names.get(r.slot)?.color??'white'}/><title>{names.get(r.slot)?.name}</title></g>)}</svg>}/>
 {metrics&&<PerformancePanel metrics={metrics} quality={quality} onQuality={setQuality}/>}
 {shown.phase.startsWith('PODIUM')&&<p>{shown.cue?.kind==='DSQ'?'재분류된 순위로 재시상합니다.':'포디엄 중계'}</p>}
 {shown.cue&&<p><b>{shown.cue.kind}</b> · {names.get(shown.cue.slot)?.name}</p>}{shown.notice&&<p>{shown.notice}</p>}
 <ol>{ordered.map(r=><li key={r.slot}><b>{r.rank??'·'}　{names.get(r.slot)?.name}</b> <small>{r.points!==undefined?r.points+'점':r.best!==undefined?(r.best/1000).toFixed(3)+'초':r.lap?'LAP '+r.lap:''} {r.gap} {r.status}</small></li>)}</ol>
 {replay===null&&view.race&&(held||(view.replayEnd===undefined&&!view.previewEnded))&&<button onClick={()=>hold(held?null:view)}>{held?(view.previewEnded?'구간 마지막 장면으로':'실시간으로 복귀'):'화면 일시정지'}</button>}
 {view.replayEnd!==undefined&&<footer><button onClick={()=>{hold(null);pause(false);seek(-3600000);}}>예선 다시보기</button><button onClick={()=>{hold(null);pause(false);seek(0);}}>본경기 다시보기</button>{replay!==null&&<><button onClick={()=>{seek(view.replayCursor??0);pause(!paused);}}>{paused?'재생':'일시정지'}</button><input aria-label="다시보기 위치" type="range" min={-3600000} max={view.replayEnd} value={view.replayCursor??0} onChange={e=>seek(Number(e.target.value))}/><button onClick={()=>seek(null)}>{manual?'시험 결과':'공식 결과'}</button></>}</footer>}
 {archive.length>0&&<details><summary>완료 경기 다시보기</summary><ul>{archive.map(r=><li key={r.race}><a href={'/racing?race='+encodeURIComponent(r.race)}>{r.race}</a></li>)}</ul></details>}
 </section>;
}
