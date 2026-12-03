// Offline projection. Camera plans, qualifying runs and cinematic plans stay private.
import type {Meeting,QualifyingRecord,CameraCue} from '../racing/v2/types';
import {cinematicCamera,cinematicState,retirementAt} from '../racing/v13/presentation';
import {ceremonyState} from '../racing/v9/ceremony';
import {directRace} from '../racing/v2/camera';
import {preshowCamera,raceStage} from '../racing/v6/broadcast';
import {mainShot,qualifying,type Shot} from '../racing-broadcast/projection';

export type Direction={
 angle?:CameraCue['shot']; tour?:string; lights?:number;
 attempts?:{slot:string;ms:number|null}[]; roundOver?:true;
 hyper?:string; retirement?:string; spotlight?:string; podiumStart?:number;
};

export function qualifyingShot(q:QualifyingRecord,t:number):Shot {
 const shot=qualifying(q,t,false);
 if(!shot.phase.startsWith('QUALIFYING R'))return shot;
 const round=q.rounds?.find(r=>t>=r.startMs&&t<r.resultEndMs);
 if(!round)return shot;
 const runs=q.runs.filter(r=>r.round===round.round);
 const active=runs.find(r=>r.startMs<=t&&r.finishMs>t);
 const attempts=runs.filter(r=>r.finishMs<=t).map(r=>({slot:r.id,ms:r.valid?r.lapMs:null}));
 return {...shot,cameraSlot:active?.id,direction:{attempts,...(t>=round.finishMs?{roundOver:true}:{} )}};
}

export function preshowShot(m:Meeting,offset:number):Shot {
 const shot=qualifying(m.qualifying,m.qualifying.durationMs,true);
 const local=m.raceStartMs+offset;
 const cue=preshowCamera(m,local);
 const stage=raceStage(m,local);
 return {...shot,cameraSlot:cue.racerId,direction:{angle:cue.shot,tour:cue.reason,
  ...(stage.kind==='countdown'?{lights:stage.remaining}:{})}};
}

// The local finish camera list selects future finishers. Use the causal director for LIVE.
const directors=new WeakMap<Meeting,CameraCue[]>();
export function raceShot(m:Meeting,ms:number,official:boolean):Shot {
 const shot=mainShot(m,ms,official),local=m.raceStartMs+ms;
 if(local>=m.ceremonyStartMs)return {...shot,direction:{podiumStart:ms-ceremonyState(m,local).cycle}};
 let cuts=directors.get(m);
 if(!cuts){cuts=directRace(m.race);directors.set(m,cuts);}
 const camera=cinematicCamera(m,local,null)??cuts.findLast(c=>c.atMs<=ms);
 const hyper=cinematicState(m,local), retirement=retirementAt(m,local);
 const stage=raceStage(m,local);
 return {...shot,cameraSlot:retirement?.leader?retirement.id:hyper?.id??shot.cue?.slot??camera?.racerId??shot.cameraSlot,
  direction:{angle:camera?.shot,hyper:hyper?.phase,retirement:retirement?.id,
   spotlight:stage.kind==='spotlight'&&shot.riders.some(r=>r.slot===stage.id&&r.status==='FINISHED')?stage.id??undefined:undefined}};
}
