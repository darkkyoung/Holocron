import type {ReactNode} from 'react';
import type {MotionSample} from '../../prototypes/galactic-racing-v2/released-motion';
import type {RacingPerformance,RacingQuality} from './performance';
import type {Entry,Shot} from '@/lib/racing-broadcast/projection';
import {MAIN_SAMPLES} from '@/lib/racing/v5/track-samples';
import {BRANCH_SAMPLES} from '@/lib/racing/v5/track';
import PerformancePanel from './performance-panel';
import LiveStage from './live-stage';

export type View=Shot&{race?:string;offset?:number;start?:number;replayEnd?:number;replayCursor?:number;previewEnded?:boolean;entries?:Entry[]};
const course=MAIN_SAMPLES.map(p=>p.join(',')).join(' '),branch=BRANCH_SAMPLES.map(p=>p.x+','+p.z).join(' ');
const bounds=MAIN_SAMPLES.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const phases:Record<string,string>={GRID:'예선 최종 그리드',PRESHOW:'본경기 프리쇼',RACE:'본경기',FINAL:'공식 최종 순위',FINISH:'완주 · 잠정 순위',WAITING:'공식 기록을 준비하고 있습니다',OFFLINE:'아직 시작한 경기가 없습니다',SCHEDULED:'방송 예정',UNAVAILABLE:'방송 중지','QUALIFYING INTRO':'퀄리파잉 프리쇼','PODIUM overview':'포디엄 입장','PODIUM third':'3위 입장','PODIUM second':'2위 입장','PODIUM first':'우승자 입장','PODIUM winner':'우승자 소개','PODIUM celebration':'포디엄 축하','PODIUM final':'시상식','PODIUM alert':'포디엄 조사 중','PODIUM evidence':'조사 증거 공개','PODIUM verdict':'실격 및 순위 재분류'};
export const format=(ms:number)=>[Math.floor(Math.abs(ms)/60000),String(Math.floor(Math.abs(ms)/1000)%60).padStart(2,'0')].join(':');

type Props={
 shown:View; displayMs?:number; replaying:boolean; preview?:boolean; manual?:boolean;
 quality:RacingQuality; setQuality:(quality:RacingQuality)=>void; metrics?:RacingPerformance;
 lost:boolean; playback:string; archive:{race:string;start:number}[]; children?:ReactNode;
 sample?:(now:number)=>MotionSample|null; clock?:ReactNode; ended?:boolean; loading?:boolean;
};
export default function WatchScreen({shown,displayMs,replaying,preview,manual,quality,setQuality,metrics,
 lost,playback,archive,children,sample,clock,ended,loading}:Props){
 const names=new Map(shown.entries?.map(e=>[e.slot,e])),ordered=[...(shown.riders??[])].sort((a,b)=>(a.rank??99)-(b.rank??99));
 return <section className="race-watch"><header><b>{!replaying?(preview?'관리자 시험 재생':manual?'시험 방송':'공식 방송'):'다시보기'}</b><strong data-testid="phase">{(manual&&shown.phase==='FINAL'?'시험 경기 최종 순위':phases[shown.phase])??shown.phase}</strong>{displayMs!==undefined&&<time aria-label={!replaying?'방송 경과 시간':'다시보기 위치 시간'}>{displayMs<0?'−':''}{format(displayMs)}</time>}</header>
 {clock}
 {loading&&<p role="status">다시보기 구간을 불러오는 중입니다.</p>}
 {preview&&!replaying&&ended&&<p role="status">선택한 시험 재생 구간이 끝났습니다.</p>}
 {lost&&<p role="status">연결을 기다리는 중입니다. 복귀하면 서버 방송 시점에 맞춥니다.</p>}
 <LiveStage view={shown} metrics={metrics} quality={quality} playback={playback} sample={sample} map={<svg role="img" aria-label="베스퍼 서킷 실시간 위치" viewBox={[bounds[0]-22,bounds[1]-22,bounds[2]-bounds[0]+44,bounds[3]-bounds[1]+44].join(' ')}><polyline points={course}/><polyline points={branch}/>{ordered.filter(r=>r.x!==undefined).map(r=><g key={r.slot}><circle cx={r.x} cy={r.z} r={shown.cue?.slot===r.slot?9:6} fill={names.get(r.slot)?.color??'white'}/><title>{names.get(r.slot)?.name}</title></g>)}</svg>}/>
 {metrics&&<PerformancePanel metrics={metrics} quality={quality} onQuality={setQuality}/>}
 {shown.phase.startsWith('PODIUM')&&<p>{shown.cue?.kind==='DSQ'?'재분류된 순위로 재시상합니다.':'포디엄 중계'}</p>}
 {shown.cue&&<p><b>{shown.cue.kind}</b> · {names.get(shown.cue.slot)?.name}</p>}{shown.notice&&<p>{shown.notice}</p>}
 <ol>{ordered.map(r=><li key={r.slot}><b>{r.rank??'·'}　{names.get(r.slot)?.name}</b> <small>{r.points!==undefined?r.points+'점':r.best!==undefined?(r.best/1000).toFixed(3)+'초':r.lap?'LAP '+r.lap:''} {r.gap} {r.status}</small></li>)}</ol>
 {children}
 {archive.length>0&&<details><summary>완료 경기 다시보기</summary><ul>{archive.map(r=><li key={r.race}><a href={'/racing?race='+encodeURIComponent(r.race)}>{r.race}</a></li>)}</ul></details>}
 </section>;
}
