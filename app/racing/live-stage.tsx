'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {RacingPerformance,RacingQuality} from './performance';
import type {Angle,liveScene,Snapshot,PlaybackSample} from '../../prototypes/galactic-racing-v2/live-scene';
import {useViewingPreference,angles} from './viewing-preference';
import PresentationCard from "./presentation-card";
import BroadcastHud from "./broadcast-hud";
export default function LiveStage({view,map,timer,controls,metrics,quality,playback,sample}:{view:Snapshot;map:ReactNode;controls:ReactNode;timer:ReactNode;metrics?:RacingPerformance;quality:RacingQuality;playback:string;sample?:PlaybackSample}){
 const host=useRef<HTMLDivElement>(null),scene=useRef<ReturnType<typeof liveScene>|null>(null);
 const previousPlayback=useRef<string|null>(null);
 useEffect(()=>{metrics?.commit('stage');});
 const [mode,setMode]=useState<'loading'|'3D'|'2D'>('loading'),[slot,setSlot]=useState(''),[angle,setAngle]=useViewingPreference('angle','auto',angles);
 useEffect(()=>{let active=true;
 import('../../prototypes/galactic-racing-v2/live-scene').then(({liveScene})=>{
 if(!active||!host.current)return;scene.current=liveScene(host.current,()=>{if(active)setMode('2D');},metrics);setMode('3D');
 }).catch(()=>{if(active)setMode('2D');});return ()=>{active=false;scene.current?.dispose();scene.current=null;};
 },[metrics]);
 useEffect(()=>{
  metrics?.mode(mode);
  if(mode==='3D'){
   scene.current?.timeline(sample);
   scene.current?.update(view,previousPlayback.current!==playback);
   previousPlayback.current=playback;
  }
 },[mode,view,playback,metrics,sample]);
 useEffect(()=>{if(mode==='3D')scene.current?.quality(quality);},[mode,quality]);
 useEffect(()=>{if(mode==='3D')scene.current?.camera(slot,angle);},[mode,slot,angle]);
 return <><div className={'live-stage mode-'+mode} data-mode={mode}><div className="live-gl" ref={host}/><div className="live-map">{map}</div><div className="race-timer">{timer}</div><PresentationCard view={view}/><BroadcastHud view={view} selected={slot} onSelect={setSlot}/><span className="live-mode">{mode==='3D'?'3D · WebGL':mode==='2D'?'2D · 트랙 지도':'중계 연결 중'}</span></div>
 <div className="transport" role="group" aria-label="관람 컨트롤">{mode==='3D'&&<div className="camera-bar"><label>중계 대상 <select value={slot} onChange={e=>setSlot(e.target.value)}><option value="">자동 중계</option>{view.entries?.map(e=><option key={e.slot} value={e.slot}>{e.name}</option>)}</select></label><label>시점 <select value={angle} onChange={e=>setAngle(e.target.value as Angle)}><option value="auto">자동</option><option value="chase">후방</option><option value="front">정면</option><option value="trackside">트랙사이드</option><option value="wide">전체</option></select></label></div>}{controls}</div></>;
}
