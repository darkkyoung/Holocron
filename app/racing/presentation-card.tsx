import type {View} from './watch-screen';

const podium:Record<string,string>={overview:'포디엄 입장',third:'3위 등장',second:'2위 등장',first:'1위 등장',winner:'우승자 소개',celebration:'포디엄을 축하합니다',alert:'경기 조사',evidence:'조사 증거 공개',verdict:'DSQ · 공식 순위 수정',final:'최종 시상식'};
const tours:Record<string,string>={'CIRCUIT TOUR':'베스퍼 서킷','CORNER TOUR':'연속 코너 구간','SHORTCUT TOUR':'실제 분기 지름길','START LIGHTS':'최종 스타팅 그리드'};
const hyper:Record<string,string>={charge:'3초 에너지 충전',stabilizing:'경로 안정화',burst:'폭발적 가속',fade:'투명화',departure:'공간 도약',travel:'WARP · 추적 중',arrival:'도착 대기',return:'재출현',follow:'추격 재개',failed:'WARP FAILED'};
export default function PresentationCard({view}:{view:View}){
 const d=view.direction,phase=view.phase;
 const name=(slot?:string)=>view.entries?.find(e=>e.slot===slot)?.name;
 let title='',tag='',detail='';
 let lights=0;
 if(phase==='QUALIFYING INTRO'){tag='QUALIFYING';title='베스퍼 서킷 · 예선 개막';detail='8명 · 3라운드 타임어택';}
 else if(d?.attempts){tag=phase;title=d.roundOver?'라운드 결과':name(view.cameraSlot)??'타임어택';detail='완료 '+d.attempts.length+' / 8';}
 else if(phase==='GRID'){tag='STARTING GRID';title='최종 예선 순위';}
 else if(phase==='PRESHOW'){
  lights=d?.lights??(view.offset!==undefined&&view.offset>=-5000?Math.ceil(-view.offset/1000):0);
  tag=lights?'START LIGHTS':d?.tour??'RACE PRESHOW';
  title=lights?String(lights):tours[tag]??name(view.cameraSlot)??'베스퍼 서킷';
  detail='10 LAPS · 8 RACERS';
 }else if(phase.startsWith('PODIUM ')){
  const stage=phase.slice(7), rank=stage==='third'?3:stage==='second'?2:1;
  tag=['alert','evidence','verdict'].includes(stage)?'RACE CONTROL':view.cue?.kind==='DSQ'?'RECLASSIFIED PODIUM':'PROVISIONAL PODIUM';
  title=podium[stage]??'시상식';
  detail=['third','second','first','winner'].includes(stage)?name(view.riders.find(r=>r.rank===rank)?.slot)??'':['evidence','verdict'].includes(stage)?view.notice??'':'';
 }else if(phase==='FINAL'){tag='FINAL';title='공식 결과 확정';}
 else if(d?.retirement){tag='DNF';title=name(d.retirement)??'리타이어';}
 else if(d?.hyper){tag='HYPER';title=hyper[d.hyper];}
 else if(d?.spotlight||phase==='FINISH'){tag='PROVISIONAL';title=d?.spotlight?name(d.spotlight)??'완주':'완주 · 잠정 순위';}
 if(!title)return null;
 return <div className="presentation-card" data-testid="broadcast-presentation"><small>{tag}</small><strong>{title}</strong>
 {lights>0&&<div className="start-lights" aria-label={lights+'초 후 출발'}>{[1,2,3,4,5].map(n=><i key={n} data-lit={n<=6-lights}/>)}</div>}
 {detail&&<span>{detail}</span>}
 {d?.roundOver&&<div className="round-results">{[...(d.attempts??[])].sort((a,b)=>(a.ms??Infinity)-(b.ms??Infinity)).map(a=><span key={a.slot}>{name(a.slot)} · {a.ms===null?'무효':(a.ms/1000).toFixed(3)+'초'}</span>)}</div>}</div>;
}
