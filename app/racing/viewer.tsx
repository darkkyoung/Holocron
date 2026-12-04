'use client';
import {useEffect,useRef,useState} from 'react';
import {useViewingPreference,qualities} from './viewing-preference';
import {RacingPerformance} from './performance';
import SnapshotViewer from './snapshot-viewer';
import {usePremiere} from './use-premiere';
import WatchScreen,{format} from './watch-screen';
import './watch.css';

type Props={manual?:boolean;preview?:boolean;diagnostics?:boolean};

export default function Viewer({manual=false,preview=false,diagnostics=false}:Props){
 return manual ? <PremiereViewer preview={preview} diagnostics={diagnostics}/> : <SnapshotViewer diagnostics={diagnostics}/>;
}

function PremiereViewer({preview,diagnostics}:{preview:boolean;diagnostics:boolean}){
 const [metrics]=useState(()=>diagnostics?new RacingPerformance():undefined);
 const [quality,setQuality]=useViewingPreference('quality','auto',qualities);
 const player=usePremiere({preview,metrics});
 useEffect(()=>{metrics?.commit('viewer');});
 const {view,replaying,replayEnd}=player;
 const openedArchive=useRef(false);
 useEffect(()=>{
  if(preview||openedArchive.current||replayEnd===undefined)return;
  const params=new URLSearchParams(location.search);
  if(params.get('race')===view.race&&params.get('replay')==='main'){
   openedArchive.current=true;player.playReplay(0);
  }
 },[player,preview,replayEnd,view.race]);
 if(player.accessEnded)return <p>COMING SOON · 비공개 Alpha 관람 세션이 종료되었습니다.</p>;
 const archive=!preview&&replayEnd!==undefined&&view.race&&view.start&&!player.archive.some(r=>r.race===view.race)
  ?[{race:view.race,start:view.start},...player.archive]:player.archive;
 const clock=!replaying && view.race && player.officialMs!=null && <p className="premiere-clock">
   {preview?'시험 방송':'서버 방송'} 경과 (최근 응답) {player.officialMs<0?'−':''}{format(player.officialMs)}
   {' · '}화면 지연 {((player.bufferLagMs??0)/1000).toFixed(1)}초
 </p>;
 return <WatchScreen manual preview={preview} shown={view} displayMs={player.displayMs??undefined}
   replaying={replaying} ended={player.ended} lost={player.lost} recovered={player.recovered} archive={archive}
   loading={player.loading} onReplayKey={replaying?(key)=>{if(key==='k')player.togglePause();else player.seek((player.displayMs??0)+(key==='ArrowLeft'?-5000:5000));}:undefined} metrics={metrics} quality={quality} setQuality={setQuality}
   playback={replaying?'replay':'live'} sample={player.sample} clock={clock}>
   {replayEnd!==undefined && <footer>
     <button onClick={()=>player.playReplay(-3600000)}>예선 다시보기</button>
     <button onClick={()=>player.playReplay(0)}>본경기 다시보기</button>
     {player.podiumAt!==undefined&&<button onClick={()=>player.playReplay(player.podiumAt!)}>시상식 다시보기</button>}
     {replaying && <>
       <button onClick={player.togglePause}>{player.paused?'재생':'일시정지'}</button>
       <label>재생 속도 <select aria-label="재생 속도" value={player.speed} onChange={e=>player.setSpeed(Number(e.target.value))}>
         {[0.5,1,2,4].map(rate=><option key={rate} value={rate}>{rate}×</option>)}
       </select></label>
       <input aria-label="다시보기 위치" aria-valuetext={view.phase+' · '+format(player.displayMs??0)} type="range" min={-3600000} max={replayEnd} value={Math.floor(player.displayMs??0)} onChange={e=>player.seek(Number(e.target.value))}/>
       <button onClick={player.stopReplay}>시험 결과</button>
     </>}
   </footer>}
 </WatchScreen>;
}
