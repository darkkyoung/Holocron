import {useState,type CSSProperties} from 'react';
import type {View} from './watch-screen';

export default function BroadcastHud({view,selected,onSelect}:{view:View;selected:string;onSelect:(id:string)=>void}){
 const [profile,setProfile]=useState('');
 const entries=new Map(view.entries?.map(e=>[e.slot,e]));
 const rows=[...(view.riders??[])].sort((a,b)=>(a.rank??99)-(b.rank??99));
 if(!rows.length)return null;
 const round=view.phase.match(/^QUALIFYING R(\d+)$/)?.[1];
 const race=view.phase==='RACE'||view.phase==='FINISH';
 const result=view.phase==='FINAL'||view.phase.startsWith('PODIUM');
 const grid=view.phase==='GRID'||view.phase==='PRESHOW';
 const valid=rows.filter(r=>r.best!==undefined);
 const portrait=rows.some(r=>r.slot===profile)?entries.get(profile):undefined;
 const cue=view.cue;
 return <>
  {round&&<div className="qualifying-chip"><small>QUALIFYING</small><strong>ROUND {round}</strong><span>유효 기록 {valid.length} / {rows.length}명</span>{valid.length>0&&<span>BEST {(Math.min(...valid.map(r=>r.best!))/1000).toFixed(3)}초</span>}</div>}
  {race&&rows.some(r=>r.lap)&&<div className="lap-hud"><small>LAP</small><strong>{(rows.find(r=>r.slot===selected)??rows.find(r=>r.rank===1))?.lap??'—'} / 10</strong></div>}
  <aside className={'broadcast-tower'+(result?' result-tower':'')} aria-label="중계 순위표">
   <div className="tower-head">{result?'CLASSIFICATION':grid?'STARTING GRID':'POSITION'} <span>{race?'GAP':round?'BEST':''}</span></div>
   <ol>{rows.map((r,i)=>{
    const entry=entries.get(r.slot);
    const attempt=view.direction?.attempts?.find(a=>a.slot===r.slot);
    const rank=r.warpHidden?'—':r.rank??(round&&r.best!==undefined?i+1:'·');
    const name=entry?.name??r.slot;
    return <li key={r.slot} style={{'--racer-color':entry?.color??'#aaa'} as CSSProperties}>
     <button type="button" aria-label={name+' 카메라로 전환'} aria-pressed={selected===r.slot} onClick={()=>onSelect(r.slot)}>
      <b>{rank}　{name}</b><small>{r.warpHidden?'WARP':r.points!==undefined?r.points+'점':r.best!==undefined?(r.best/1000).toFixed(3)+'초':r.lap?'LAP '+r.lap:''} {r.warpHidden?'':r.gap} {r.status}{attempt&&<span> · 이번 시도 {attempt.ms===null?'무효':(attempt.ms/1000).toFixed(3)+'초'}</span>}</small>
     </button>{entry&&<button type="button" className="profile-info" aria-label={name+' 선수 정보'} aria-expanded={profile===r.slot} onClick={()=>setProfile(profile===r.slot?'':r.slot)}>ⓘ</button>}
    </li>;
   })}</ol>
  </aside>
  {portrait&&<aside className="racer-profile" aria-label="선수 프로필"><i aria-hidden="true" style={{color:portrait.color}}>◇</i><strong>{portrait.name}</strong><small>{portrait.id}</small><button onClick={()=>setProfile('')}>닫기</button></aside>}
  {cue&&<div className="broadcast-cue"><b data-testid="released-cue">{cue.kind}</b><strong>{entries.get(cue.slot)?.name}</strong></div>}
 </>;
}
