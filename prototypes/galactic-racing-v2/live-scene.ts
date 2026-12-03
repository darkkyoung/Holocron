// Presentation adapter: takes only public snapshot fields. Never accepts a Meeting.
import * as T from 'three';
import {buildTrack} from './track';
import {fleetAssets} from './live-fleet';
import {blendPose,createReleasedMotion,type MotionSample,type MotionSnapshot} from './released-motion';
import type {RacingPerformance,RacingQuality} from '../../app/racing/performance';
import {passingLanes,gridBlend} from './visual-lanes';
import {podiumStage} from './podium-stage';
import type {Entry} from '../../lib/racing-broadcast/projection';
import {routePoint} from '../../lib/racing/v5/track';
const tourTarget=(fraction:number,branch:boolean)=>routePoint(fraction,1,branch,{x:0,z:0},{x:0,z:0});
const corner=tourTarget(.42,false),shortcut=tourTarget(.30,true);
import {TV_STATIONS} from '../../lib/racing/v8/camera';
export type Snapshot=MotionSnapshot & {entries?:Entry[]};
export type Angle='auto'|'chase'|'front'|'wide'|'trackside';
function release(root:T.Object3D){
 const mats=new Set<T.Material>(),geos=new Set<T.BufferGeometry>();
 root.traverse(o=>{const m=o as T.Mesh;if(m.geometry)geos.add(m.geometry);if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>mats.add(x));});
 mats.forEach(m=>{(m as T.SpriteMaterial).map?.dispose();m.dispose();});geos.forEach(g=>g.dispose());
}
function withVisualLanes(v:Snapshot, entries:Entry[]|undefined):Snapshot {
  // Eight cars, 28 pairs, once per snapshot. Preserve the actual staggered grid at launch.
  if(v.phase==='RACE'&&v.riders.length===8){
   const xy=new Float64Array(16),dir=new Float64Array(16),active=new Uint8Array(8);
   const order=v.riders.map(r=>entries?.findIndex(e=>e.slot===r.slot)??0);
   v.riders.forEach((r,i)=>{xy[2*i]=r.x??0;xy[2*i+1]=r.z??0;dir[2*i]=Math.sin(r.yaw??0);dir[2*i+1]=Math.cos(r.yaw??0);active[i]=Number(r.status==='RACING');});
   const lanes=passingLanes(xy,dir,active,order,new Float64Array(8)),weight=1-gridBlend(v.offset??0);
   return {...v,riders:v.riders.map((r,i)=>({...r,x:xy[2*i]-dir[2*i+1]*lanes[i]*weight,z:xy[2*i+1]+dir[2*i]*lanes[i]*weight}))};
  }
  return v;
}
export type PlaybackSample = (wall:number)=>MotionSample|null;
export function liveScene(host:HTMLElement,onLoss:()=>void,metrics?:RacingPerformance){
 const gl=new T.WebGLRenderer({antialias:true}),canvas=gl.domElement;
 metrics?.attach(gl);
 const scene=new T.Scene(),world=new T.Group(),fleet=new T.Group(),camera=new T.PerspectiveCamera(48,1,.4,2500);
 scene.add(world,fleet,new T.HemisphereLight(0xbdeaff,0x24303a,2.6));const sun=new T.DirectionalLight(0xffedcd,3);sun.position.set(100,250,100);scene.add(sun);
 buildTrack(world,false,false,true,.08);const podium=podiumStage(scene);
 gl.setClearColor(0x101d2c);gl.setPixelRatio(Math.min(devicePixelRatio,1.5));host.appendChild(canvas);
 canvas.setAttribute('aria-label','실시간 3D 베스퍼 서킷');
 const size=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){gl.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}});size.observe(host);
 let now:Snapshot={phase:'WAITING',riders:[]},key='',id=0,last=-Infinity,slot='',angle:Angle='auto';
 const motion=createReleasedMotion(), assets=fleetAssets(),pose={x:0,z:0,yaw:0};
 let quality:RacingQuality='auto', autoCap=1.5, windowStart=0, drawn=0, fastWindows=0;
 function resizeQuality(){
  const cap=quality==='auto'?autoCap:quality==='low'?.75:quality==='medium'?1:1.5;
  const ratio=Math.min(window.devicePixelRatio||1,cap);
  if(gl.getPixelRatio()!==ratio)gl.setPixelRatio(ratio);
 }
 function observeRate(time:number){
  if(!windowStart)windowStart=time;
  drawn++;
  const duration=time-windowStart;
  if(duration<3000)return;
  const fps=drawn*1000/duration;
  if(quality==='auto'){
   fastWindows=fps>=28?fastWindows+1:0;
   if(fps<20)autoCap=Math.max(.75,Math.min(gl.getPixelRatio(),autoCap)-.25);
   else if(fastWindows>=4){autoCap=Math.min(1.5,autoCap+.25);fastWindows=0;}
   resizeQuality();
  }
  windowStart=time;drawn=0;
 }
 let player:PlaybackSample|undefined;
 let laneCache=new WeakMap<Snapshot,Snapshot>();
 function lanes(v:Snapshot){
  const found=laneCache.get(v);
  if(found)return found;
  const result=withVisualLanes(v,now.entries);
  laneCache.set(v,result);
  return result;
 }
 let measuredSlot='', measuredX=NaN, measuredZ=NaN;
 const previousCamera=new T.Vector3();
 let cameraKey='',drawnAt=0;
 const cars=new Map<string,ReturnType<typeof assets.vehicle>>(),aim=new T.Vector3();let stopped=false;
 function draw(time:number){
  id=requestAnimationFrame(draw);if(time-last<1000/30)return;last=time-(Number.isFinite(last)?(time-last)%(1000/30):0);
  const started=metrics?.beginFrame(), sample=player ? player(time) : motion.sample(time);
  const current=sample && (player?lanes(sample.current):sample.current);
  const prior=sample && (player?lanes(sample.previous):sample.previous);
  // A rank, cue, warp or ceremony cut belongs to its timestamp.
  const frame=(player && sample ? (sample.mix<1?prior:current) : null) ?? now;
  const positions=current?.riders??frame.riders, previous=prior?.riders;
  const cursor=sample && player ? sample.cursorMs : now.offset??0;
  previousCamera.copy(camera.position);
  const ceremony=frame.phase==='FINAL'||frame.phase.startsWith('PODIUM');world.visible=!ceremony;podium.root.visible=ceremony;
  const rows=frame.riders??[],subject=slot||frame.cameraSlot||frame.cue?.slot||sample?.qualifyingSlot||rows.find(r=>r.rank===1&&r.x!==undefined)?.slot||rows.find(r=>r.x!==undefined)?.slot;

  const stage=frame.phase.slice(7), cycle=cursor-(frame.direction?.podiumStart??0);
  if(ceremony)podium.update(stage,cycle,rows.some(r=>r.rank===1&&r.status==='FINISHED'),quality==='low');
  for(const [s,car] of cars){
   const r=rows.find(x=>x.slot===s);
   car.group.visible=false;if(!r)continue;
   if(ceremony){if(!r.rank||r.rank>3||r.status!=='FINISHED')continue;const [x,y,z]=podium.positions[r.rank-1];const entry=frame.direction?.podiumStart===undefined?1:Math.max(0,Math.min(1,(cycle-[14000,9000,4000][r.rank-1])/1800));
    car.group.position.set(x,y,z+7*(1-entry*entry*(3-2*entry)));car.group.rotation.y=0;}
   else{
    const position=blendPose(previous?.find(x=>x.slot===s),positions.find(x=>x.slot===s),sample?.mix??1,sample?.sampleGapMs,pose);
    if(!position)continue;
    car.group.position.set(position.x,0,position.z);car.group.rotation.y=position.yaw;
   }
   car.group.visible=true;
   for(const piece of car.group.children)if(piece!==car.ring)piece.visible=!r.warpHidden;
   const effect=frame.cue?.slot===s?frame.cue.kind:'';
   car.trail.visible=effect==='GOLD'||effect==='HYPER';car.trail.material.color.setHex(effect==='GOLD'?0xffce35:0x87e8ff);
   car.ring.scale.setScalar(r.warpHidden?1.7:1);car.ring.visible=!!r.warpHidden||frame.cue?.slot===s||r.status==='DNF'||r.status==='DSQ';car.ring.material.color.setHex(r.status==='DNF'||r.status==='DSQ'?0xff5947:frame.cue?.kind==='GOLD'?0xffce35:0x66e6ff);
  }
  const car=subject?cars.get(subject):undefined;
  const directed=angle==='auto'&&!slot?frame.direction?.angle??angle:angle;
  const tour=angle==='auto'&&!slot?frame.direction?.tour:undefined;
  let cut=directed as string;
  if(ceremony){
   const rank=stage==='third'?3:stage==='second'?2:stage==='first'||stage==='winner'?1:0;
   if(rank&&rows.some(r=>r.rank===rank&&r.status==='FINISHED')){
    const [x,h]=podium.positions[rank-1];aim.set(x,h+4,0);camera.position.set(x+Math.sin(cycle/8500)*8,h+10,29/Math.min(1,camera.aspect));
   }else{camera.position.set(Math.sin(cycle/22000)*12,25,Math.max(78,90/camera.aspect));aim.set(0,9,0);}
  }
  else if(tour==='CIRCUIT TOUR'){const local=cursor+120000;camera.position.set(Math.cos(local/25000)*460,340,Math.sin(local/25000)*460);aim.set(0,0,0);}
  else if(tour==='SHORTCUT TOUR'||tour==='CORNER TOUR'){
   const target=tour==='SHORTCUT TOUR'?shortcut:corner,local=cursor+120000;
   camera.position.set(target.x+Math.cos(local/9000)*90,85,target.z+Math.sin(local/9000)*90);aim.set(target.x,2,target.z);
  }
  else if(!car?.group.visible||directed==='wide'){camera.position.set(0,Math.max(400,540/camera.aspect),310);aim.set(0,0,0);}
  else{const p=car.group.position,h=car.group.rotation.y;const front=directed==='front'||(directed==='auto'&&(!!frame.cue||Math.floor(cursor/7000)%3===1));const d=front?29:-32;cut=front?'front':'chase';
   camera.position.set(p.x+Math.sin(h)*d+Math.cos(h)*8,14,p.z+Math.cos(h)*d-Math.sin(h)*8);aim.copy(p).y=3;
   if(directed==='side'){cut='side';camera.position.set(p.x+Math.cos(h)*35,12,p.z-Math.sin(h)*35);}}
  if(!ceremony&&car?.group.visible&&(directed==='trackside'||(directed==='auto'&&Math.floor(cursor/7000)%3===2))){
   const p=car.group.position,dist=(s:typeof TV_STATIONS[number])=>(s.position[0]-p.x)**2+(s.position[2]-p.z)**2;
   const station=TV_STATIONS.reduce((a,b)=>dist(a)<dist(b)?a:b);
   if(dist(station)<180**2){cut='station-'+TV_STATIONS.indexOf(station);camera.position.set(...station.position);aim.copy(p).y=3;}
  }
  const nextKey=ceremony?'podium':cut+'-'+(subject??'');
  if(nextKey===cameraKey && car?.group.visible && (cut==='chase'||cut==='front')){
   camera.position.lerp(previousCamera,Math.exp(-Math.max(0,time-drawnAt)/65));
  }
  cameraKey=nextKey;drawnAt=time;
  camera.lookAt(aim);gl.render(scene,camera);
  if(metrics && started!==undefined){
   const position=car?.group.visible?car.group.position:undefined;
   const changed=position && subject===measuredSlot ? position.x!==measuredX||position.z!==measuredZ : undefined;
   metrics.endFrame(started,gl,{interpolation:sample?.mode,bufferMs:sample?.lagMs,sampleGapMs:sample?.sampleGapMs,positionChanged:changed});
   measuredSlot=subject??'';measuredX=position?.x??NaN;measuredZ=position?.z??NaN;
  }
  observeRate(time);host.dataset.frames=String(gl.info.render.frame);host.dataset.subject=subject??'';
 }
 function dispose(){if(stopped)return;stopped=true;cancelAnimationFrame(id);size.disconnect();document.removeEventListener('visibilitychange',visibility);assets.dispose();metrics?.detach();canvas.removeEventListener('webglcontextlost',loss);release(scene);gl.dispose();gl.forceContextLoss();canvas.remove();}
 function loss(e:Event){e.preventDefault();dispose();onLoss();}
 function visibility(){
  cancelAnimationFrame(id);windowStart=drawn=fastWindows=0;last=-Infinity;cameraKey='';
  motion.reset();
  if(!document.hidden&&!stopped){if(!player)motion.push(now,performance.now(),true);id=requestAnimationFrame(draw);}
 }
 document.addEventListener('visibilitychange',visibility);
 canvas.addEventListener('webglcontextlost',loss);visibility();
 return {dispose,timeline(source:PlaybackSample|undefined){player=source;},quality(value:RacingQuality){quality=value;resizeQuality();},update(v:Snapshot,restart=false){
  const next=JSON.stringify([v.race,v.entries]);if(next!==key){key=next;laneCache=new WeakMap();for(const car of cars.values())assets.releaseVehicle(car);cars.clear();if(v.entries?.length)metrics?.rebuild();v.entries?.forEach((e,i)=>{const c=assets.vehicle(e,i);cars.set(e.slot,c);fleet.add(c.group);});}
  now=player?v:withVisualLanes(v,v.entries);
  if(!player)motion.push(now,performance.now(),restart);
  if(restart)cameraKey='';
 },camera(s:string,a:Angle){slot=s;angle=a;}};
}
