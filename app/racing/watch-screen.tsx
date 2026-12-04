import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {MotionSample} from '../../prototypes/galactic-racing-v2/released-motion';
import type {RacingPerformance,RacingQuality} from './performance';
import type {Entry,Shot} from '@/lib/racing-broadcast/projection';
import {MAIN_SAMPLES} from '@/lib/racing/v5/track-samples';
import {BRANCH_SAMPLES} from '@/lib/racing/v5/track';
import {useViewingPreference,sizes,switches,qualities} from './viewing-preference';
import PerformancePanel from './performance-panel';
import LiveStage from './live-stage';

export type View=Shot&{race?:string;offset?:number;start?:number;replayEnd?:number;replayCursor?:number;previewEnded?:boolean;entries?:Entry[]};
const course=MAIN_SAMPLES.map(p=>p.join(',')).join(' '),branch=BRANCH_SAMPLES.map(p=>p.x+','+p.z).join(' ');
const bounds=MAIN_SAMPLES.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const phases:Record<string,string>={GRID:'예선 최종 그리드',PRESHOW:'본경기 프리쇼',RACE:'본경기',FINAL:'공식 최종 순위',FINISH:'완주 · 잠정 순위',WAITING:'공식 기록을 준비하고 있습니다',OFFLINE:'아직 시작한 경기가 없습니다',SCHEDULED:'방송 예정',UNAVAILABLE:'방송 중지','QUALIFYING INTRO':'퀄리파잉 프리쇼','PODIUM overview':'포디엄 입장','PODIUM third':'3위 입장','PODIUM second':'2위 입장','PODIUM first':'우승자 입장','PODIUM winner':'우승자 소개','PODIUM celebration':'포디엄 축하','PODIUM final':'시상식','PODIUM alert':'포디엄 조사 중','PODIUM evidence':'조사 증거 공개','PODIUM verdict':'실격 및 순위 재분류'};
export const format=(ms:number)=>[Math.floor(Math.abs(ms)/60000),String(Math.floor(Math.abs(ms)/1000)%60).padStart(2,'0')].join(':');

const dateFormat=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const kst=(time:number)=>dateFormat.format(time);
type Props={
 onReplayKey?:(key:string)=>void; shown:View; displayMs?:number; replaying:boolean; preview?:boolean; manual?:boolean;
 quality:RacingQuality; setQuality:(quality:RacingQuality)=>void; metrics?:RacingPerformance;
 recovered?:boolean; lost:boolean; playback:string; archive:{race:string;start:number}[]; children?:ReactNode;
 sample?:(now:number)=>MotionSample|null; clock?:ReactNode; ended?:boolean; loading?:boolean;
};
export default function WatchScreen({shown,displayMs,replaying,preview,manual,quality,setQuality,metrics,
 recovered,lost,playback,archive,children,sample,clock,ended,loading,onReplayKey}:Props){
 const names=new Map(shown.entries?.map(e=>[e.slot,e])),ordered=[...(shown.riders??[])].sort((a,b)=>(a.rank??99)-(b.rank??99));
 const shell=useRef<HTMLElement>(null);
 const [full,setFull]=useState(false),[expanded,setExpanded]=useState(false);
 const [scale,setScale]=useViewingPreference('hud-size','normal',sizes),[hud,setHud]=useViewingPreference('hud','on',switches);
 const [ranks,setRanks]=useState(true),[idle,setIdle]=useState(false);
 const idleTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 function wake(){setIdle(false);clearTimeout(idleTimer.current);idleTimer.current=setTimeout(()=>setIdle(true),3000);}
 useEffect(()=>{idleTimer.current=setTimeout(()=>setIdle(true),3000);return ()=>clearTimeout(idleTimer.current);},[]);
 useEffect(()=>{
  const change=()=>setFull(document.fullscreenElement===shell.current);
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setExpanded(false);};
  document.addEventListener('fullscreenchange',change);document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('fullscreenchange',change);document.removeEventListener('keydown',escape);};
 },[]);
 async function toggleFull(){
  if(full){await document.exitFullscreen();return;}
  if(expanded){setExpanded(false);return;}
  try{if(!shell.current?.requestFullscreen){setExpanded(true);return;}await shell.current.requestFullscreen();}
  catch{setExpanded(true);}
 }
 const onAir=!!shown.race&&!replaying&&!ended&&shown.phase!=='FINAL'&&!lost&&!loading;
 const controls=<><div className="player-options">
  <label>그래픽 품질 <select value={quality} onChange={e=>setQuality(e.target.value as RacingQuality)}>{qualities.map(q=><option key={q} value={q}>{q==='auto'?'Auto':q[0].toUpperCase()+q.slice(1)}</option>)}</select></label>
  <label>HUD 크기 <select value={scale} onChange={e=>setScale(e.target.value as typeof scale)}><option value="small">작게</option><option value="normal">기본</option><option value="large">크게</option></select></label>
  <button aria-pressed={hud==='on'} onClick={()=>setHud(hud==='on'?'off':'on')}>HUD</button>
  <button className="rank-switch" aria-expanded={ranks} onClick={()=>setRanks(!ranks)}>순위표</button>
  <button onClick={toggleFull} aria-pressed={full||expanded}>{full||expanded?'전체화면 종료':'전체화면'}</button></div>{children}</>;
 return <section ref={shell} tabIndex={0} aria-label="경기 플레이어" aria-keyshortcuts={onReplayKey?"F H K Space ArrowLeft ArrowRight":"F H"} data-idle={idle} data-hud={hud} data-ranks={ranks}
 onPointerMove={wake} onPointerDown={wake} onFocus={wake} onKeyDown={event=>{
  wake();if(event.altKey||event.ctrlKey||event.metaKey||event.repeat||event.target!==shell.current)return;
  const k=event.key.toLowerCase();
  if(k==='f')void toggleFull();else if(k==='h')setHud(hud==='on'?'off':'on');else if(onReplayKey&&['k',' ','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();onReplayKey(k===' '?'k':event.key);}
 }} data-hud-size={scale} className={'race-watch'+(expanded?' expanded-player':'')}><header>{onAir&&<span className="on-air">LIVE</span>}<b>{!replaying?(preview?'관리자 시험 재생':manual?'시험 방송':'공식 방송'):'다시보기'}</b><strong data-testid="phase">{(manual&&shown.phase==='FINAL'?'시험 경기 최종 순위':phases[shown.phase])??shown.phase}</strong></header>
 {loading&&!lost&&<p role="status">{replaying?'다시보기 구간을 불러오는 중입니다.':shown.race?'다음 방송 구간을 불러오는 중입니다.':'방송 화면을 준비하고 있습니다.'}</p>}
 {shown.phase==='SCHEDULED'&&shown.start!==undefined&&<p>예선 {kst(shown.start-3600000)} · 본경기 {kst(shown.start)} (KST)</p>}
 {preview&&!replaying&&ended&&<p role="status">선택한 시험 재생 구간이 끝났습니다.</p>}
 {lost&&<p role="status">연결을 기다리는 중입니다. 복귀하면 서버 방송 시점에 맞춥니다.</p>}
 {recovered&&!lost&&<p role="status">방송 연결이 복구되었습니다.</p>}
 <div className="player-frame">{['SCHEDULED','OFFLINE','WAITING','UNAVAILABLE'].includes(shown.phase)&&!replaying?<><div className="standby-screen"><span aria-hidden="true">◷</span>{shown.phase==='SCHEDULED'?'예선 시작을 기다리고 있습니다.':shown.phase==='OFFLINE'?'다음 편성을 기다리고 있습니다.':'방송 연결 대기 중'}</div><div className="transport" role="group" aria-label="관람 컨트롤">{controls}</div></>:<LiveStage controls={controls} timer={displayMs!==undefined&&<time aria-label={!replaying?'방송 경과 시간':'다시보기 위치 시간'}>{displayMs<0?'−':''}{format(displayMs)}</time>} view={shown} metrics={metrics} quality={quality} playback={playback} sample={sample} map={<svg role="img" aria-label="베스퍼 서킷 실시간 위치" viewBox={[bounds[0]-22,bounds[1]-22,bounds[2]-bounds[0]+44,bounds[3]-bounds[1]+44].join(' ')}><polyline points={course}/><polyline points={branch}/>{ordered.filter(r=>r.x!==undefined&&!r.warpHidden).map(r=><g key={r.slot}><circle cx={r.x} cy={r.z} r={shown.cue?.slot===r.slot?9:6} fill={names.get(r.slot)?.color??'white'}/><title>{names.get(r.slot)?.name}</title></g>)}</svg>}/>}</div>
 {metrics&&<PerformancePanel clock={clock} metrics={metrics} quality={quality}/>}
 {shown.phase.startsWith('PODIUM')&&<p>{shown.cue?.kind==='DSQ'?'재분류된 순위로 재시상합니다.':'포디엄 중계'}</p>}
 {shown.notice&&!['PODIUM evidence','PODIUM verdict'].includes(shown.phase)&&<p>{shown.notice}</p>}
 {archive.length>0&&<details className="replay-library"><summary>완료 경기 다시보기</summary><ul>{archive.map(r=><li key={r.race}><a href={'/racing?race='+encodeURIComponent(r.race)+(manual?'&replay=main':'')}>{kst(r.start)} KST · 경기 다시보기</a></li>)}</ul></details>}
 </section>;
}
