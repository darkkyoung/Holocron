'use client';
import {useEffect,useState} from 'react';
import {RacingPerformance,type RacingQuality} from './performance';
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
 const [quality,setQuality]=useState<RacingQuality>('auto');
 const player=usePremiere({preview,metrics});
 useEffect(()=>{metrics?.commit('viewer');});
 if(player.accessEnded)return <p>COMING SOON · 비공개 Alpha 관람 세션이 종료되었습니다.</p>;
 const {view,replaying,replayEnd}=player;
 const clock=!replaying && view.race && player.officialMs!=null && <p className="premiere-clock">
   {preview?'시험 방송':'서버 방송'} 경과 (최근 응답) {player.officialMs<0?'−':''}{format(player.officialMs)}
   {' · '}화면 지연 {((player.bufferLagMs??0)/1000).toFixed(1)}초
 </p>;
 return <WatchScreen manual preview={preview} shown={view} displayMs={player.displayMs??undefined}
   replaying={replaying} ended={player.ended} lost={player.lost} archive={player.archive}
   loading={player.loading && replaying} metrics={metrics} quality={quality} setQuality={setQuality}
   playback={replaying?'replay':'live'} sample={player.sample} clock={clock}>
   {replayEnd!==undefined && <footer>
     <button onClick={()=>player.playReplay(-3600000)}>예선 다시보기</button>
     <button onClick={()=>player.playReplay(0)}>본경기 다시보기</button>
     {replaying && <>
       <button onClick={player.togglePause}>{player.paused?'재생':'일시정지'}</button>
       <label>재생 속도 <select aria-label="재생 속도" value={player.speed} onChange={e=>player.setSpeed(Number(e.target.value))}>
         {[0.5,1,2,4].map(rate=><option key={rate} value={rate}>{rate}×</option>)}
       </select></label>
       <input aria-label="다시보기 위치" type="range" min={-3600000} max={replayEnd} value={Math.floor(player.displayMs??0)} onChange={e=>player.seek(Number(e.target.value))}/>
       <button onClick={player.stopReplay}>시험 결과</button>
     </>}
   </footer>}
 </WatchScreen>;
}
